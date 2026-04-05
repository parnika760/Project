import torch
import cv2
import numpy as np
import base64
import io
from PIL import Image
from pytorch_grad_cam import EigenCAM
from pytorch_grad_cam.utils.image import show_cam_on_image
from typing import Tuple, Dict

def encode_image_to_base64(image_array: np.ndarray) -> str:
    """Convert numpy array to base64 string"""
    if len(image_array.shape) == 2:  # Grayscale
        image_array = cv2.cvtColor(image_array, cv2.COLOR_GRAY2RGB)
    elif image_array.shape[2] == 4:  # RGBA
        image_array = cv2.cvtColor(image_array, cv2.COLOR_RGBA2RGB)
    
    pil_image = Image.fromarray((image_array * 255).astype(np.uint8))
    buffered = io.BytesIO()
    pil_image.save(buffered, format="PNG")
    img_base64 = base64.b64encode(buffered.getvalue()).decode()
    return f"data:image/png;base64,{img_base64}"

def decode_base64_to_image(base64_str: str) -> Image.Image:
    """Decode base64 string to PIL Image"""
    if base64_str.startswith('data:image'):
        base64_str = base64_str.split(',')[1]
    
    img_data = base64.b64decode(base64_str)
    return Image.open(io.BytesIO(img_data))

def calculate_image_difference(img1: Image.Image, img2: Image.Image, model=None) -> float:
    """
    Calculate improvement between two images using U-Net segmentation masks.
    
    If U-Net is available: Uses disease area reduction
    If U-Net is unavailable: Falls back to brightness/color analysis
    
    Higher values = more improvement (less diseased area)
    
    Args:
        img1: PIL Image at time 1 (more diseased)
        img2: PIL Image at time 2 (hopefully less diseased)
        model: FruitDiseaseModel instance with U-Net capability
        
    Returns:
        Float 0-100 representing improvement percentage
    """
    try:
        # Try U-Net based segmentation if model is provided
        if model is not None and hasattr(model, 'generate_heatmap'):
            try:
                print("[Segmentation Method] Calculating improvement using U-Net masks...")
                
                # Generate segmentation masks
                mask1 = model.generate_heatmap(img1)  # 0-1 range, 1=diseased
                mask2 = model.generate_heatmap(img2)
                
                # Calculate diseased area percentages
                disease_area_1 = float(np.mean(mask1) * 100)
                disease_area_2 = float(np.mean(mask2) * 100)
                
                print(f"  Stage 1 diseased area: {disease_area_1:.2f}%")
                print(f"  Stage 2 diseased area: {disease_area_2:.2f}%")
                
                # Calculate improvement as reduction in diseased area
                if disease_area_1 <= 1.0:  # Already mostly healthy
                    improvement_score = 0.0
                elif disease_area_2 <= 1.0:  # Completely healed
                    improvement_score = 100.0
                else:
                    improvement_score = ((disease_area_1 - disease_area_2) / disease_area_1) * 100
                
                improvement_score = float(min(100.0, max(0.0, improvement_score)))
                print(f"  Improvement score: {improvement_score:.2f}%")
                return improvement_score
                
            except Exception as segmentation_err:
                print(f"  ⚠ Segmentation method failed: {segmentation_err}")
                print(f"  Falling back to brightness method...")
        
        # Fallback: Brightness-based method
        print("[Brightness Method] Calculating improvement using color analysis...")
        
        # Resize images to same size if needed
        if img1.size != img2.size:
            img2 = img2.resize(img1.size, Image.Resampling.LANCZOS)
        
        # Convert to arrays (0-1 range)
        arr1 = np.array(img1.convert('RGB')).astype(np.float32) / 255.0
        arr2 = np.array(img2.convert('RGB')).astype(np.float32) / 255.0
        
        # Brightness increase (dark diseased areas become brighter)
        bright1 = float(np.mean(arr1))
        bright2 = float(np.mean(arr2))
        brightness_improvement = max(0.0, float(bright2 - bright1)) * 100.0
        
        # Green channel increase (healthy fruit has more green)
        green1 = float(np.mean(arr1[:, :, 1]))
        green2 = float(np.mean(arr2[:, :, 1]))
        green_improvement = max(0.0, float(green2 - green1)) * 100.0
        
        # Red channel decrease (disease colors fade)
        red1 = float(np.mean(arr1[:, :, 0]))
        red2 = float(np.mean(arr2[:, :, 0]))
        red_decrease = max(0.0, float(red1 - red2)) * 100.0
        
        # Combine methods
        improvement_score = (brightness_improvement * 0.5 + green_improvement * 0.3 + red_decrease * 0.2)
        improvement_score = float(min(100.0, improvement_score))
        
        print(f"  Brightness improvement: {brightness_improvement:.2f}%")
        print(f"  Green increase: {green_improvement:.2f}%")
        print(f"  Red decrease: {red_decrease:.2f}%")
        print(f"  Final improvement: {improvement_score:.2f}%")
        
        return improvement_score
    
    except Exception as e:
        print(f"❌ Error in calculate_image_difference: {e}")
        import traceback
        traceback.print_exc()
        return 0.0

def get_heatmap_with_overlay(image: Image.Image, heatmap: np.ndarray, device='cpu') -> np.ndarray:
    """
    Create heatmap overlay on the original image
    """
    try:
        # Convert image to RGB numpy array (0-1 range)
        img_array = np.array(image.convert('RGB')).astype(np.float32) / 255.0
        
        # Ensure heatmap is normalized (0-1)
        if heatmap.size == 0:
            print("⚠ Empty heatmap detected")
            return (img_array * 255).astype(np.uint8)
        
        heatmap_float = heatmap.astype(np.float32)
        if heatmap_float.max() > 0:
            heatmap_float = heatmap_float / heatmap_float.max()
        
        # Create colored overlay (red for affected areas)
        overlay = show_cam_on_image(img_array, heatmap_float, use_rgb=True)
        
        return overlay
    
    except Exception as e:
        print(f"⚠ Error in get_heatmap_with_overlay: {e}")
        import traceback
        traceback.print_exc()
        # Return original image if overlay fails
        return np.array(image) / 255.0

def compare_images(
    image1_base64: str,
    image2_base64: str,
    model,
    device='cpu'
) -> Dict:
    """
    Compare two fruit images for treatment progress using visual analysis.
    
    Args:
        image1_base64: Base64 string of stage 1 image
        image2_base64: Base64 string of stage 2 image
        model: FruitDiseaseModel instance
        device: 'cpu' or 'cuda'
    
    Returns:
        Dictionary with improvement analysis
    """
    try:
        print("\n" + "="*60)
        print("COMPARISON REQUEST RECEIVED")
        print("="*60)
        
        # Decode images
        print("[1/5] Decoding images...")
        image1 = decode_base64_to_image(image1_base64)
        image2 = decode_base64_to_image(image2_base64)
        print(f"✓ Images decoded: Stage1={image1.size}, Stage2={image2.size}")
        
        # Calculate improvement using visual analysis
        print("[2/5] Calculating improvement score using visual analysis...")
        improvement_score = calculate_image_difference(image1, image2, model)
        # Ensure it's a Python float, not numpy type
        improvement_score = float(improvement_score)
        print(f"✓ Improvement score calculated: {improvement_score}%")
        
        # Determine verdict based on improvement
        print("[3/5] Determining verdict...")
        if improvement_score >= 40:
            verdict = "Significant Improvement ✅"
        elif improvement_score >= 25:
            verdict = "Moderate Improvement ⚠️"
        elif improvement_score >= 10:
            verdict = "Slight Improvement 🟢"
        elif improvement_score >= 0:
            verdict = "No Change 🟡"
        else:
            verdict = "Condition Worsened 🔴"
        
        print(f"✓ Verdict: {verdict}")
        
        # Generate heatmaps for visualization
        print("[4/5] Generating heatmaps for visualization...")
        try:
            heatmap1 = model.generate_heatmap(image1)
            heatmap2 = model.generate_heatmap(image2)
            print(f"✓ Heatmaps generated successfully")
            
            overlay1 = get_heatmap_with_overlay(image1, heatmap1, device)
            overlay2 = get_heatmap_with_overlay(image2, heatmap2, device)
            
            heatmap1_base64 = encode_image_to_base64(overlay1)
            heatmap2_base64 = encode_image_to_base64(overlay2)
            print(f"✓ Heatmaps encoded to base64")
        except Exception as hm_err:
            print(f"⚠ Heatmap generation failed (non-critical): {hm_err}")
            # Use simple fallback heatmaps
            heatmap1_base64 = image1_base64
            heatmap2_base64 = image2_base64
        
        print("[5/5] Formatting response...")
        result = {
            "improvement_score": float(improvement_score),
            "verdict": verdict,
            "heatmap_stage1_base64": heatmap1_base64,
            "heatmap_stage2_base64": heatmap2_base64,
            "message": f"Visual analysis shows {float(improvement_score):.1f}% improvement in fruit condition",
            "status": "success"
        }
        
        print("✓ COMPARISON COMPLETE")
        print("="*60 + "\n")
        return result
    
    except Exception as e:
        print(f"\n❌ COMPARISON ERROR: {e}")
        import traceback
        traceback.print_exc()
        print("="*60 + "\n")
        return {
            "improvement_score": 0.0,
            "verdict": "Error in comparison",
            "message": f"Error: {str(e)}",
            "status": "error",
            "heatmap_stage1_base64": "",
            "heatmap_stage2_base64": ""
        }
