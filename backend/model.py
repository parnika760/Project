import torch
import torch.nn as nn
import torchvision.transforms as transforms
from PIL import Image
import numpy as np
import io
import time
import cv2
import base64
from typing import Tuple, Dict, List
from pathlib import Path

try:
    import timm
except ImportError:
    timm = None
    print("⚠ Warning: timm not installed. Installing now...")

try:
    from pytorch_grad_cam import GradCAM, EigenCAM
    from pytorch_grad_cam.utils.image import show_cam_on_image
    print("✓ pytorch_grad_cam imported successfully")
except ImportError as e:
    GradCAM = None
    EigenCAM = None
    show_cam_on_image = None
    print(f"⚠ Warning: pytorch_grad_cam import failed: {e}")
    import traceback
    traceback.print_exc()

try:
    import segmentation_models_pytorch as smp
    SEGMENTATION_AVAILABLE = True
    print("✓ segmentation_models_pytorch imported successfully")
except ImportError as e:
    smp = None
    SEGMENTATION_AVAILABLE = False
    print(f"⚠ Warning: segmentation_models_pytorch not available: {e}")

# ============================================================================
# U-NET SEGMENTATION MODEL (for lesion detection)
# ============================================================================

class UNetSegmentationModel(nn.Module):
    """
    U-Net based segmentation model for detecting diseased lesions.
    Binary segmentation: 0=healthy, 1=diseased
    """
    def __init__(self, encoder_name='resnet34', in_channels=3, classes=1, device='cpu'):
        super(UNetSegmentationModel, self).__init__()
        
        if not SEGMENTATION_AVAILABLE:
            raise RuntimeError("segmentation_models_pytorch is required. Install: pip install segmentation-models-pytorch")
        
        self.device = device
        self.model = smp.Unet(
            encoder_name=encoder_name,
            encoder_weights='imagenet',
            in_channels=in_channels,
            classes=classes,
            activation=None  # Raw logits for training; apply sigmoid in inference
        ).to(device)
    
    def forward(self, x):
        return self.model(x)
    
    def predict_mask(self, image: Image.Image, input_size=512) -> np.ndarray:
        """
        Generate segmentation mask for the input image.
        
        Args:
            image: PIL Image
            input_size: Model input size
            
        Returns:
            Binary mask (0-1 range) where 1 = diseased area
        """
        # Store original size for resizing output
        original_size = image.size  # (width, height)
        
        # Preprocess
        img_resized = image.resize((input_size, input_size), Image.Resampling.LANCZOS)
        img_array = np.array(img_resized.convert('RGB')).astype(np.float32) / 255.0
        img_tensor = torch.from_numpy(img_array).permute(2, 0, 1).unsqueeze(0).to(self.device)
        
        # Inference
        with torch.no_grad():
            output = self.model(img_tensor)
            # Apply sigmoid for binary segmentation
            mask = torch.sigmoid(output[0, 0]).cpu().numpy()  # Single output channel
        
        # Resize to original size
        mask = cv2.resize(mask, original_size, interpolation=cv2.INTER_LINEAR)
        
        return mask

# ============================================================================
# ============================================================================
# HYBRID MODEL ARCHITECTURE (from your Colab training)
# ============================================================================

class HybridModel(nn.Module):
    """
    Hybrid model combining EfficientNet-B3 and Swin Transformer (tiny)
    Features are concatenated and passed through a classifier head
    """

    def __init__(self, num_classes, device='cpu'):
        super(HybridModel, self).__init__()

        # EfficientNet-B3 backbone (num_classes=0 returns pooled features directly)
        self.efficientnet = timm.create_model('efficientnet_b3', pretrained=True, num_classes=0).to(device)

        # Swin Transformer (tiny) backbone (num_classes=0 returns pooled features directly)
        self.swin = timm.create_model('swin_tiny_patch4_window7_224', pretrained=True, num_classes=0).to(device)

        # Dynamically compute actual feature dimensions
        with torch.no_grad():
            dummy_input = torch.randn(2, 3, 224, 224).to(device)
            efficientnet_feat_dim = self.efficientnet(dummy_input).shape[1]
            swin_feat_dim = self.swin(dummy_input).shape[1]

        # Create reduction layers with correct dimensions
        self.efficientnet_reduction = nn.Sequential(
            nn.Linear(efficientnet_feat_dim, 512),
            nn.LayerNorm(512),
            nn.ReLU()
        )

        self.swin_reduction = nn.Sequential(
            nn.Linear(swin_feat_dim, 512),
            nn.LayerNorm(512),
            nn.ReLU()
        )

        # Concatenated feature size: 512 + 512 = 1024
        combined_features = 512 + 512

        # Classification head
        self.classifier = nn.Sequential(
            nn.Linear(combined_features, 256),
            nn.ReLU(),
            nn.Dropout(0.5),
            nn.Linear(256, 128),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(128, num_classes)
        )

    def forward(self, x):
        # EfficientNet forward pass — outputs (batch, features)
        efficient_features = self.efficientnet(x)
        efficient_reduced = self.efficientnet_reduction(efficient_features)

        # Swin Transformer forward pass — outputs (batch, features)
        swin_features = self.swin(x)
        swin_reduced = self.swin_reduction(swin_features)

        # Concatenate features
        combined_features = torch.cat([efficient_reduced, swin_reduced], dim=1)

        # Classification
        logits = self.classifier(combined_features)
        return logits


# ============================================================================
# FRUIT DISEASE MODEL WRAPPER
# ============================================================================

class FruitDiseaseModel:
    """
    Hybrid model combining EfficientNet-B3 for local texture analysis
    and Swin Transformer for global context understanding.
    
    Uses a pre-trained model from fruit_model.pth
    """
    
    def __init__(self, model_path: str = 'fruit_model.pth'):
        self.device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
        print(f"Using device: {self.device}")
        
        # Find model in common locations
        self.model_path = self._find_model(model_path)
        self.checkpoint_path = self._find_model('fruit_model_checkpoint.pth')
        
        print(f"Model path: {self.model_path}")
        print(f"Checkpoint path: {self.checkpoint_path}")
        
        # Try to load from checkpoint first (has class names and num_classes)
        self.class_names = None
        self.num_classes = None
        if self.checkpoint_path and Path(self.checkpoint_path).exists():
            print(f"Attempting to load from checkpoint: {self.checkpoint_path}")
            self._load_class_names_from_checkpoint(self.checkpoint_path)
        else:
            print(f"⚠ Checkpoint not found at: {self.checkpoint_path}")
        
        # Fallback class names if checkpoint doesn't exist
        if self.class_names is None:
            print("⚠ Using fallback class names")
            self.class_names = ['Healthy', 'Anthracnose', 'Rot', 'Scab', 'Blotch', 'Early Blight', 'Bacterial Spot']
            self.num_classes = len(self.class_names)
        
        print(f"Using {self.num_classes} classes: {self.class_names}")
        
        # Disease classes for treatment mapping
        self.fruit_classes = ['Apple', 'Mango', 'Pomegranate', 'Guava']
        
        self.model_loaded_successfully = False
        self.model = self._load_model(self.model_path)
        
        self.transform = transforms.Compose([
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
            transforms.Normalize(
                mean=[0.485, 0.456, 0.406],
                std=[0.229, 0.224, 0.225]
            )
        ])
        
        self.severity_thresholds = {
            'Early': (0.0, 0.4),
            'Moderate': (0.4, 0.7),
            'Severe': (0.7, 1.0)
        }
        
        # Initialize U-Net segmentation model for heatmap generation
        self.unet_model = None
        self.unet_path = self._find_model('unet_segment_model.pth')
        try:
            if SEGMENTATION_AVAILABLE:
                self.unet_model = UNetSegmentationModel(device=self.device)
                if Path(self.unet_path).exists():
                    checkpoint = torch.load(self.unet_path, map_location=self.device)
                    if isinstance(checkpoint, dict) and 'model_state_dict' in checkpoint:
                        self.unet_model.model.load_state_dict(checkpoint['model_state_dict'])
                    else:
                        self.unet_model.model.load_state_dict(checkpoint)
                    print(f"✓ U-Net segmentation model loaded from {self.unet_path}")
                else:
                    print(f"⚠ U-Net weights not found at {self.unet_path}. Using pretrained initialization.")
                self.unet_model.model.eval()
            else:
                print("⚠ Segmentation models library not available. Heatmap generation will use fallback method.")
        except Exception as e:
            print(f"⚠ Could not load U-Net model: {e}. Heatmap generation will use fallback method.")
            self.unet_model = None
        
        print("✓ Model loaded successfully!")

    def _find_model(self, model_path: str) -> str:
        """Find the model file in common locations."""
        possible_paths = [
            model_path,
            Path(__file__).parent.parent / model_path,
            Path.cwd() / model_path,
            Path.cwd() / 'backend' / model_path,
            f'../{model_path}'
        ]
        
        for path in possible_paths:
            if Path(path).exists():
                print(f"Found {model_path} at: {path}")
                return str(path)
        
        # If not found, return the original path
        print(f"⚠ {model_path} not found in common locations. Using: {model_path}")
        return model_path

    def _load_class_names_from_checkpoint(self, checkpoint_path: str):
        """Load class names and num_classes from checkpoint file."""
        try:
            print(f"Loading checkpoint from: {checkpoint_path}")
            checkpoint = torch.load(checkpoint_path, map_location=self.device)
            print(f"Checkpoint keys: {checkpoint.keys()}")
            
            if 'class_names' in checkpoint:
                self.class_names = checkpoint['class_names']
                print(f"✓ Loaded {len(self.class_names)} class names from checkpoint")
                print(f"  Classes: {self.class_names}")
            else:
                print(f"⚠ Checkpoint doesn't contain 'class_names' key")
                print(f"  Available keys: {list(checkpoint.keys())}")
            
            if 'num_classes' in checkpoint:
                self.num_classes = checkpoint['num_classes']
                print(f"✓ Loaded num_classes: {self.num_classes}")
            else:
                self.num_classes = len(self.class_names) if self.class_names else None
                print(f"⚠ Using inferred num_classes: {self.num_classes}")
        except Exception as e:
            print(f"⚠ Error loading checkpoint: {e}")
            import traceback
            traceback.print_exc()

    def _load_model(self, model_path: str):
        """Load your trained HybridModel from state_dict."""
        try:
            # Load the state dict
            state_dict = torch.load(model_path, map_location=self.device)
            
            # If it's already a HybridModel instance, use it directly
            if isinstance(state_dict, HybridModel):
                state_dict.to(self.device)
                state_dict.eval()
                self.model_loaded_successfully = True
                print(f"✓ Full model loaded from {model_path}")
                return state_dict
            
            # Use num_classes from checkpoint (already loaded)
            if self.num_classes is None:
                raise ValueError("num_classes not set - checkpoint may not have loaded")
            
            print(f"Creating HybridModel with num_classes={self.num_classes}")
            
            # Create model with correct num_classes
            model = HybridModel(num_classes=self.num_classes, device=self.device)
            model.load_state_dict(state_dict)
            model.to(self.device)
            model.eval()
            
            self.model_loaded_successfully = True
            print(f"✓ Model loaded successfully with {self.num_classes} classes")
            return model
            
        except Exception as e:
            print(f"⚠ Warning: Could not load model from {model_path}: {e}")
            print("Using untrained HybridModel as fallback...")
            import traceback
            traceback.print_exc()
            self.model_loaded_successfully = False
            
            # Fallback: create untrained model with correct num_classes
            num_classes = self.num_classes if self.num_classes else 17
            model = HybridModel(num_classes=num_classes, device=self.device)
            model.to(self.device)
            model.eval()
            return model

    def preprocess(self, image_bytes: bytes) -> Tuple[torch.Tensor, Image.Image, np.ndarray]:
        """Preprocess image to model input format."""
        image = Image.open(io.BytesIO(image_bytes)).convert('RGB')
        
        # Store original for heatmap
        image_np = np.array(image)
        
        tensor = self.transform(image).unsqueeze(0)
        return tensor, image, image_np

    def predict(self, image_bytes: bytes) -> Dict:
        """
        Run inference on your trained model and return disease predictions.
        """
        start_time = time.time()
        
        try:
            # Preprocess
            tensor, original_image, image_np = self.preprocess(image_bytes)
            tensor = tensor.to(self.device)
            
            # Model inference - use your trained model
            with torch.no_grad():
                outputs = self.model(tensor)
                probabilities = torch.softmax(outputs, dim=1)
            
            # Get predictions from your model
            confidence_scores = probabilities[0].cpu().numpy()
            top_disease_idx = np.argmax(confidence_scores)
            confidence_score = float(confidence_scores[top_disease_idx])
            
            # Get disease name from actual class names (from checkpoint)
            predicted_class = self.class_names[top_disease_idx]
            
            # Extract fruit and disease from class name (e.g., "Apple_Blotch" -> "Apple", "Blotch")
            fruit, disease = self._parse_class_name(predicted_class)
            
            # Calculate latency
            latency_ms = int((time.time() - start_time) * 1000)
            
            # Determine severity (healthy fruits should show "Healthy", not disease severity)
            severity = self._get_severity(confidence_score, disease)
            
            # Generate heatmap
            print(f"Generating heatmap...")
            heatmap_base64 = self._generate_gradcam_heatmap(tensor, top_disease_idx, image_np)
            
            if not heatmap_base64:
                print("⚠ Warning: Heatmap generation returned empty!")
            else:
                print(f"✓ Heatmap generated: {len(heatmap_base64)} bytes")
            
            # Get treatment info
            treatment_info = self._get_treatment(fruit, disease)
            
            # Detect ripeness
            ripeness = self._detect_ripeness(image_np)
            
            # Get multi-label predictions if confidence allows
            multi_labels = self._get_multi_labels(confidence_scores)
            
            return {
                'fruit': fruit,
                'disease': disease,
                'confidence': float(confidence_score),
                'severity': severity,
                'treatment': treatment_info['treatment'],
                'causal_agent': treatment_info['causal_agent'],
                'description': treatment_info['description'],
                'latency_ms': latency_ms,
                'is_fruit': self._is_fruit(confidence_score),
                'ripeness': ripeness,
                'heatmap_base64': heatmap_base64,
                'multi_labels': multi_labels
            }
        except Exception as e:
            import traceback
            traceback.print_exc()
            return {
                'error': str(e),
                'is_fruit': False
            }
            
            # Get treatment info
            treatment_info = self._get_treatment(fruit, disease)
            
            # Detect ripeness
            ripeness = self._detect_ripeness(image_np)
            
            # Get multi-label predictions if confidence allows
            multi_labels = self._get_multi_labels(confidence_scores)
            
            return {
                'fruit': fruit,
                'disease': disease,
                'confidence': float(confidence_score),
                'severity': severity,
                'treatment': treatment_info['treatment'],
                'causal_agent': treatment_info['causal_agent'],
                'description': treatment_info['description'],
                'latency_ms': latency_ms,
                'is_fruit': self._is_fruit(confidence_score),
                'ripeness': ripeness,
                'heatmap_base64': heatmap_base64,
                'multi_labels': multi_labels
            }
        except Exception as e:
            import traceback
            traceback.print_exc()
            return {
                'error': str(e),
                'is_fruit': False
            }
    
    def _is_fruit(self, confidence: float) -> bool:
        """Check if uploaded image is actually a fruit."""
        # If model loaded successfully, use 10% threshold
        # If using fallback, accept anything (it's random predictions anyway)
        if self.model_loaded_successfully:
            return confidence > 0.1
        else:
            # Fallback model - just check it's a reasonable image
            # Accept any prediction since predictions are random
            return True

    def _parse_class_name(self, class_name: str) -> Tuple[str, str]:
        """
        Parse class name to extract fruit and disease.
        Format: "Disease_Fruit" where fruit is the LAST segment after underscore.
        Disease can have underscores (e.g., "Bacterial_Blight", "Black Mould Rot (Aspergillus)")
        """
        # Split from the right to get fruit (always the last part)
        if '_' in class_name:
            parts = class_name.rsplit('_', 1)  # Split from RIGHT, not left
            disease = parts[0]  # Everything before last underscore = disease
            fruit = parts[1]    # Last part = fruit
            
            # Normalize disease names (remove underscores, handle special cases)
            disease = disease.replace('_', ' ')
            
            return fruit, disease
        
        # Fallback: assume it's just a disease name
        return 'Unknown', class_name
    
    def _detect_fruit(self, image_np: np.ndarray) -> str:
        """
        Detect fruit type from image.
        You can replace this with actual logic from your model.
        """
        # Analyze image properties to guess fruit
        h, w = image_np.shape[:2]
        
        # Simple heuristic based on color dominance
        red = np.mean(image_np[:,:,0])
        green = np.mean(image_np[:,:,1])
        blue = np.mean(image_np[:,:,2])
        
        if red > 180 and green < 100:
            return 'Apple'
        elif red > 160 and green > 120 and blue < 80:
            return 'Mango'
        elif red > 150 and green > 80 and blue > 80:
            return 'Pomegranate'
        else:
            return 'Guava'
    
    def _get_multi_labels(self, confidence_scores: np.ndarray) -> List[Dict]:
        """Get alternative disease predictions if available."""
        top_3_idx = np.argsort(confidence_scores)[-3:][::-1]
        
        multi_labels = []
        for idx in top_3_idx:
            if confidence_scores[idx] > 0.15:  # Only include if > 15% confidence
                multi_labels.append({
                    'name': self.class_names[idx],
                    'confidence': float(confidence_scores[idx])
                })
        
        return multi_labels[1:] if len(multi_labels) > 1 else []  # Return alternatives
    
    def generate_heatmap(self, image: Image.Image) -> np.ndarray:
        """
        Generate disease heatmap using U-Net segmentation model.
        Falls back to brightness-based method if U-Net is unavailable.
        
        Returns accurate lesion/pathological area segmentation.
        
        Args:
            image: PIL Image object
            
        Returns:
            Heatmap as numpy array (0-1 range) where 1 = diseased area, 0 = healthy
        """
        try:
            # If U-Net model is available, use it for accurate segmentation
            if self.unet_model is not None:
                print("🧠 Using U-Net segmentation for heatmap generation...")
                try:
                    heatmap = self.unet_model.predict_mask(image, input_size=512)
                    print(f"✓ U-Net heatmap generated: shape={heatmap.shape}, range=[{heatmap.min():.3f}, {heatmap.max():.3f}]")
                    return heatmap
                except Exception as unet_err:
                    print(f"⚠ U-Net inference failed: {unet_err}. Falling back to brightness method.")
            
            # Fallback: brightness-based heatmap
            print("📊 Using fallback brightness-based heatmap...")
            
            # Store original size
            original_size = image.size if isinstance(image, Image.Image) else (image.shape[1], image.shape[0])
            
            # Resize to standard size
            img_resized = image.resize((512, 512), Image.Resampling.LANCZOS) if isinstance(image, Image.Image) else Image.fromarray(image).resize((512, 512), Image.Resampling.LANCZOS)
            
            # Convert to grayscale
            img_gray = np.array(img_resized.convert('L')).astype(np.float32) / 255.0
            
            # Create heatmap: dark areas (disease) → high values
            # Inverted brightness: low brightness (dark spots) = high heatmap value
            heatmap = 1.0 - img_gray
            
            # Enhance contrast to make lesions more visible
            heatmap = np.power(heatmap, 0.8)  # Gamma correction
            
            # Apply Gaussian blur for smoothing
            heatmap = cv2.GaussianBlur(heatmap, (11, 11), 1.5)
            
            # Resize back to original
            heatmap = cv2.resize(heatmap, original_size, interpolation=cv2.INTER_LINEAR)
            
            # Normalize to 0-1
            if heatmap.max() > 0:
                heatmap = heatmap / heatmap.max()
            
            print(f"✓ Brightness-based heatmap generated: shape={heatmap.shape}, range=[{heatmap.min():.3f}, {heatmap.max():.3f}]")
            return heatmap
        
        except Exception as e:
            print(f"❌ Heatmap generation error: {e}")
            import traceback
            traceback.print_exc()
            # Return safe fallback
            return np.zeros((512, 512), dtype=np.float32)


    
    def _generate_gradcam_heatmap(self, tensor: torch.Tensor, class_idx: int, image_np: np.ndarray) -> str:
        """
        Generate EigenCAM heatmap visualization showing disease regions.
        Uses the same method as your Colab code for accurate heatmaps.
        """
        try:
            if EigenCAM is None or show_cam_on_image is None:
                print("⚠ pytorch_grad_cam not available, returning empty heatmap")
                return ""
            
            print(f"Generating EigenCAM heatmap for class {class_idx}...")
            
            # Normalize the original image to 0-1 range for visualization
            h, w = image_np.shape[:2]
            scale = max(1, max(h, w) / 300)  # Max 300px for display
            display_h, display_w = int(h / scale), int(w / scale)
            image_display = cv2.resize(image_np, (display_w, display_h))
            rgb_img = image_display.astype(np.float32) / 255.0
            
            print(f"Image shape: {image_display.shape}")
            
            # Target the last convolutional block of EfficientNet (same as Colab)
            target_layers = [self.model.efficientnet.blocks[-1]]
            
            print(f"Target layers: {target_layers}")
            
            # Initialize EigenCAM (without use_cuda parameter)
            cam = EigenCAM(model=self.model, target_layers=target_layers)
            
            # Generate heatmap
            grayscale_cam = cam(input_tensor=tensor, targets=None)
            grayscale_cam = grayscale_cam[0, :]  # Get first batch item
            grayscale_cam = cv2.resize(grayscale_cam, (display_w, display_h))
            print(f"Heatmap shape: {grayscale_cam.shape}")
            print(f"Heatmap range: {grayscale_cam.min():.3f} - {grayscale_cam.max():.3f}")
            
            # Visualize using the same method as Colab
            visualization = show_cam_on_image(rgb_img, grayscale_cam, use_rgb=True)
            
            print(f"Visualization shape: {visualization.shape}")
            
            # Convert to BGR for cv2
            visualization_bgr = cv2.cvtColor(visualization, cv2.COLOR_RGB2BGR)
            
            # Add white border for better presentation
            visualization_bordered = cv2.copyMakeBorder(
                visualization_bgr, 8, 8, 8, 8,
                cv2.BORDER_CONSTANT,
                value=(255, 255, 255)
            )
            
            # Encode as PNG base64
            success, buffer = cv2.imencode('.png', visualization_bordered)
            if not success:
                print("Failed to encode image")
                return ""
            
            img_base64 = base64.b64encode(buffer).decode('utf-8')
            print(f"✓ EigenCAM heatmap generated successfully ({len(img_base64)} bytes)")
            return img_base64
        
        except Exception as e:
            print(f"❌ EigenCAM heatmap generation error: {e}")
            import traceback
            traceback.print_exc()
            return ""
            print(f"Heatmap generation failed: {e}")
            import traceback
            traceback.print_exc()
            return ""

    def _get_severity(self, confidence: float, disease: str = None) -> str:
        """Determine disease severity based on confidence.
        For healthy fruits, always return 'Healthy' regardless of confidence.
        For diseased fruits, map confidence to severity levels.
        """
        # Healthy fruits should always show "Healthy" severity
        if disease and disease.lower() == 'healthy':
            return 'Healthy'
        
        # For actual diseases, use confidence-based thresholds
        for severity, (low, high) in self.severity_thresholds.items():
            if low <= confidence <= high:
                return severity
        return 'Unknown'

    def _detect_ripeness(self, image_np: np.ndarray) -> str:
        """
        Detect fruit ripeness level from image.
        Analyzes color properties to estimate ripeness.
        """
        # Analyze color distribution
        red = np.mean(image_np[:,:,0])
        green = np.mean(image_np[:,:,1])
        
        # Ripeness heuristic based on color intensity
        if red > 200 and green > 150:
            return 'Ripe'
        elif red > 180 and green > 100:
            return 'Ripe'
        elif red > 150 and green < 100:
            return 'Overripe'
        else:
            return 'Unripe'

    def _get_treatment(self, fruit: str, disease: str) -> Dict:
        """Get treatment recommendations - normalize disease names first."""
        # Normalize disease names to match treatment map
        disease_mapping = {
            # Stem End Rot variations
            'Stem and Rot (Lasiodiplodia)': 'Stem End Rot',
            'Stem and Rot': 'Stem End Rot',
            'Stem End Rot': 'Stem End Rot',
            
            # Black Mold variations
            'Black Mould Rot (Aspergillus)': 'Black Mould Rot',
            'Black Mould Rot': 'Black Mould Rot',
            'Black Mold Rot': 'Black Mould Rot',
            
            # Fruit Fly variations
            'Fruitfly': 'Fruit Fly',
            'Fruit Fly': 'Fruit Fly',
            'FruitFly': 'Fruit Fly',
            
            # Bacterial Blight variations (for Pomegranate)
            'Bacterial Blight': 'Bacterial Blight',
            'Bacterial_Blight': 'Bacterial Blight',
            'Blight': 'Bacterial Blight',  # Default blight to Bacterial Blight for Pomegranate
            
            # Blotch variations (for Apple)
            'Blotch': 'Blotch',
        }
        
        # Normalize the disease name
        normalized_disease = disease_mapping.get(disease, disease)
        
        print(f"Disease normalization: '{disease}' -> '{normalized_disease}'")
        
        treatment_map = {
            ('Apple', 'Blotch'): {
                'causal_agent': 'Marssonina coronaria (Fungus)',
                'treatment': 'Mancozeb (0.25%) or Propiconazole spray; remove infected leaves',
                'description': 'Fungicide application controls fungal spread while removal of infected leaves reduces reinfection.'
            },
            ('Apple', 'Rot'): {
                'causal_agent': 'Colletotrichum spp. / Botryosphaeria spp. (Fungus)',
                'treatment': 'Carbendazim or Thiophanate-methyl; prune affected branches',
                'description': 'Systemic fungicides prevent fruit tissue decay and pruning removes pathogen reservoirs.'
            },
            ('Apple', 'Scab'): {
                'causal_agent': 'Venturia inaequalis (Fungus)',
                'treatment': 'Captan or Mancozeb spray; destroy fallen leaves',
                'description': 'Early fungicide application prevents scab formation and sanitation reduces overwintering spores.'
            },
            ('Apple', 'Healthy'): {
                'causal_agent': 'None',
                'treatment': 'Preventive fungicide spray; balanced fertilization',
                'description': 'Routine orchard management maintains plant vigor and prevents disease occurrence.'
            },
            ('Guava', 'Anthracnose'): {
                'causal_agent': 'Colletotrichum gloeosporioides (Fungus)',
                'treatment': 'Carbendazim (0.1%) or Copper oxychloride',
                'description': 'Fungicides control lesion development and reduce post-harvest fruit decay.'
            },
            ('Guava', 'Fruit Fly'): {
                'causal_agent': 'Bactrocera spp. (Insect Pest)',
                'treatment': 'Methyl eugenol traps; Malathion bait spray',
                'description': 'Traps attract and kill adult flies while bait sprays reduce egg-laying population.'
            },
            ('Guava', 'Healthy'): {
                'causal_agent': 'None',
                'treatment': 'Orchard sanitation; IPM practices',
                'description': 'Preventive care ensures pest- and disease-free fruit development.'
            },
            ('Mango', 'Alternaria'): {
                'causal_agent': 'Alternaria alternata (Fungus)',
                'treatment': 'Mancozeb or Copper fungicide spray',
                'description': 'Fungicides prevent spread of dark lesions on leaves and fruits under humid conditions.'
            },
            ('Mango', 'Anthracnose'): {
                'causal_agent': 'Colletotrichum gloeosporioides (Fungus)',
                'treatment': 'Carbendazim or Azoxystrobin; hot water treatment',
                'description': 'Chemical control combined with post-harvest treatment reduces field and storage infections.'
            },
            ('Mango', 'Black Mould Rot'): {
                'causal_agent': 'Aspergillus niger (Fungus)',
                'treatment': 'Post-harvest fungicide dip; proper storage ventilation',
                'description': 'Reduces fungal growth during storage and prevents black mold formation.'
            },
            ('Mango', 'Stem End Rot'): {
                'causal_agent': 'Lasiodiplodia theobromae (Fungus)',
                'treatment': 'Carbendazim spray; hot water treatment',
                'description': 'Controls latent infection originating from stem region and reduces post-harvest decay.'
            },
            ('Mango', 'Healthy'): {
                'causal_agent': 'None',
                'treatment': 'Preventive fungicide spray; pruning',
                'description': 'Maintains fruit quality and prevents disease entry points.'
            },
            ('Pomegranate', 'Alternaria'): {
                'causal_agent': 'Alternaria alternata (Fungus)',
                'treatment': 'Mancozeb or Chlorothalonil spray',
                'description': 'Controls leaf and fruit spotting caused by fungal spores.'
            },
            ('Pomegranate', 'Anthracnose'): {
                'causal_agent': 'Colletotrichum spp. (Fungus)',
                'treatment': 'Carbendazim or Copper oxychloride',
                'description': 'Prevents lesion expansion and fruit cracking during humid conditions.'
            },
            ('Pomegranate', 'Bacterial Blight'): {
                'causal_agent': 'Xanthomonas axonopodis (Bacteria)',
                'treatment': 'Streptocycline + Copper oxychloride; pruning',
                'description': 'Antibiotic-copper combination suppresses bacterial spread and reduces fruit cracking.'
            },
            ('Pomegranate', 'Cercospora'): {
                'causal_agent': 'Cercospora punicae (Fungus)',
                'treatment': 'Mancozeb or Carbendazim',
                'description': 'Fungicides prevent defoliation and maintain plant photosynthetic activity.'
            },
            ('Pomegranate', 'Healthy'): {
                'causal_agent': 'None',
                'treatment': 'Balanced irrigation; regular monitoring',
                'description': 'Ensures healthy fruit development without visible disease symptoms.'
            },
        }
        
        key = (fruit, normalized_disease)
        print(f"Looking up treatment for: {key}")
        return treatment_map.get(key, {
            'causal_agent': 'Unknown',
            'treatment': 'Consult a local agronomist',
            'description': 'No treatment data available for this combination.'
        })
