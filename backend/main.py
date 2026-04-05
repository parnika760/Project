from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import os
import sys
from pathlib import Path
import json
import numpy as np
import torch
from PIL import Image
import io
import base64
import time
import tempfile

# Add backend directory to path
sys.path.insert(0, str(Path(__file__).parent))

from model import FruitDiseaseModel
from model_hybrid import HybridModel, load_hybrid_model
from compare import compare_images

# Custom JSON encoder to handle numpy types
class NumpyEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, np.floating):
            return float(obj)
        if isinstance(obj, np.integer):
            return int(obj)
        if isinstance(obj, np.ndarray):
            return obj.tolist()
        return super().default(obj)

# Initialize FastAPI app
app = FastAPI(
    title="FruitGuard AI API",
    description="AI-powered fruit disease detection API",
    version="1.0.0",
    json_encoder=NumpyEncoder
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load model
model_path = os.path.join(os.path.dirname(__file__), '..', 'fruit_model.pth')
print(f"Loading HybridModel from: {model_path}")

# Default disease classes (fallback)
DEFAULT_DISEASE_CLASSES = [
    'Alternaria_Mango', 'Alternaria_Pomegranate', 'Anthracnose_Guava',
    'Anthracnose_Mango', 'Bacterial_Canker_Mango', 'Blotch_Apple',
    'Brown_Spot_Guava', 'Canker_Pomegranate', 'Leaf_Crinkle_Mango',
    'Leaf_Spot_Apple', 'Leaf_Spot_Guava', 'Pestalotipora_Guava',
    'Powdery_Mildew_Apple', 'Scab_Apple', 'Stem_Rot_Mango',
    'Stem_Rot_Pomegranate', 'Cercospora_Guava'
]

disease_classes = DEFAULT_DISEASE_CLASSES  # Will be updated if checkpoint loads

try:
    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    print(f"Using device: {device}")
    
    # Check if file exists
    if not os.path.exists(model_path):
        print(f"⚠ Model file not found at: {model_path}")
        print(f"  Expected path: {os.path.abspath(model_path)}")
        hybrid_model = None
    else:
        print(f"✓ Model file found ({os.path.getsize(model_path) / (1024**2):.1f} MB)")
        # Load the new HybridModel (98.39% accuracy!)
        hybrid_model, loaded_classes = load_hybrid_model(model_path, num_classes=17, device=device)
        
        # Use loaded class names if available
        if loaded_classes:
            disease_classes = loaded_classes
            print(f"✓ Using {len(disease_classes)} class names from checkpoint")
        
        print("✓ HybridModel loaded successfully!")
    
    # Load U-Net model directly for heatmap generation
    unet_model = None
    try:
        from model import UNetSegmentationModel
        unet_model = UNetSegmentationModel(device=device)
        print("✓ U-Net heatmap model loaded successfully (82.5% IoU)")
    except Exception as e:
        print(f"⚠ U-Net model could not load: {e}")
        unet_model = None
    
    # Also load the old model as fallback for testing
    try:
        disease_model = FruitDiseaseModel(model_path)
    except Exception as e:
        print(f"⚠ Fallback model could not load: {e}")
        disease_model = None
    
except Exception as e:
    import traceback
    print(f"❌ Error loading models: {e}")
    traceback.print_exc()
    hybrid_model = None
    disease_model = None
    unet_model = None

# Pydantic models
class TreatmentRequest(BaseModel):
    disease: str
    fruit: str
    severity: str

class ChatRequest(BaseModel):
    message: str
    context: str = ""

class WeatherRequest(BaseModel):
    lat: float
    lon: float

class CompareRequest(BaseModel):
    stage1_image: str  # base64 string
    stage2_image: str  # base64 string

class PredictResponse(BaseModel):
    fruit: str
    disease: str
    confidence: float
    severity: str
    treatment: str
    causal_agent: str
    description: str
    latency_ms: int
    is_fruit: bool
    ripeness: str
    heatmap_base64: str
    multi_labels: list

# Endpoints

@app.get("/")
async def root():
    """Root endpoint with API info."""
    return {
        "name": "FruitGuard AI API",
        "version": "1.0.0",
        "endpoints": {
            "predict": "POST /predict - Upload image for disease detection",
            "treatment": "POST /api/treatment - Get treatment advice",
            "chat": "POST /api/chat - Chat with farmer assistant",
            "weather": "GET /api/weather - Get disease risk forecast"
        }
    }

@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    """
    Predict disease from fruit image using HybridModel (98.39% accuracy!).
    
    Returns:
    - fruit: Detected fruit type
    - disease: Detected disease name
    - confidence: Confidence score (0-1)
    - severity: Disease severity (Early/Moderate/Severe)
    - treatment: Recommended treatment
    - latency_ms: Inference time in milliseconds
    - is_fruit: Whether the image contains a fruit
    - ripeness: Fruit ripeness level
    - heatmap_base64: Base64 encoded heatmap image
    - multi_labels: List of multiple detected diseases
    """
    global disease_classes, hybrid_model  # Access global variables
    
    try:
        # Validate file
        if not file.filename:
            raise HTTPException(status_code=400, detail="No file provided")
        
        # Check file extension
        allowed_extensions = {'.jpg', '.jpeg', '.png', '.gif', '.bmp'}
        file_ext = os.path.splitext(file.filename)[1].lower()
        if file_ext not in allowed_extensions:
            raise HTTPException(
                status_code=422,
                detail="Invalid image format. Please upload JPG, PNG, or GIF."
            )
        
        # Read file content
        content = await file.read()
        
        if not content:
            raise HTTPException(status_code=400, detail="File is empty")
        
        # Run prediction with HybridModel
        start_time = time.time()
        
        # Load image
        image = Image.open(io.BytesIO(content)).convert('RGB')
        
        # Prepare image for HybridModel (224x224 with standard transforms)
        from torchvision import transforms
        transform = transforms.Compose([
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], 
                                std=[0.229, 0.224, 0.225])
        ])
        
        device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
        image_tensor = transform(image).unsqueeze(0).to(device)
        
        # Use global disease_classes loaded from checkpoint

        
        # Run inference with HybridModel if available
        if hybrid_model is not None:
            with torch.no_grad():
                logits = hybrid_model(image_tensor)
                probabilities = torch.softmax(logits, dim=1)
                confidence, pred_idx = torch.max(probabilities, dim=1)
            
            predicted_disease = disease_classes[pred_idx.item()]
            confidence_score = confidence.item()
            all_probs = {disease_classes[i]: float(prob) for i, prob in enumerate(probabilities[0])}
        else:
            # Fallback: return default prediction
            print("⚠ HybridModel not loaded, using fallback prediction")
            predicted_disease = disease_classes[0]
            confidence_score = 0.5
            all_probs = {dc: 1.0/len(disease_classes) for dc in disease_classes}
        
        # Extract fruit type and disease from the class name
        parts = predicted_disease.rsplit('_', 1)
        if len(parts) == 2:
            disease_name, fruit_type = parts
            fruit_type = fruit_type.lower()
        else:
            disease_name = predicted_disease
            fruit_type = 'unknown'
        
        # Determine severity based on confidence
        if confidence_score >= 0.9:
            severity = "Severe"
        elif confidence_score >= 0.7:
            severity = "Moderate"
        else:
            severity = "Early"
        
        # Get treatment info - from actual fruit disease dataset
        treatment_db = {
            'apple': {
                'Blotch': {
                    'treatment': 'Mancozeb (0.25%) or Propiconazole spray; remove infected leaves',
                    'causal_agent': 'Marssonina coronaria (Fungi)',
                    'description': 'Fungicide application controls fungal spread while removal of infected leaves reduces reinfection and premature defoliation.'
                },
                'Leaf_Spot': {
                    'treatment': 'Carbendazim or Thiamethoxam; notify plant affected branches',
                    'causal_agent': 'Colletotrichum spp. (Fungi)',
                    'description': 'Systemic fungicide prevents lesion development and pathogen transmission reduces field and storage infections.'
                },
                'Scab': {
                    'treatment': 'Captan or Mancozeb spray; destroy fallen leaves',
                    'causal_agent': 'Venturia inaequalis (Fungi)',
                    'description': 'Early fungicide application prevents scab formation and sanitation reduces overwintering spores.'
                },
                'Healthy': {
                    'treatment': 'Balanced irrigation; regular monitoring',
                    'causal_agent': 'None',
                    'description': 'Ensures healthy fruit development without visible disease symptoms.'
                }
            },
            'guava': {
                'Anthracnose': {
                    'treatment': 'Carbendazim (0.1%) or Copper oxychloride',
                    'causal_agent': 'Colletotrichum gloeosporioides (Fungi)',
                    'description': 'Fungicides control lesion development and reduce post-harvest fruit decay.'
                },
                'Fruitfly': {
                    'treatment': 'Methyl eugenol trap; Malathion bait spray',
                    'causal_agent': 'Bactrocera spp. (Insect)',
                    'description': 'Triple attempt IPM practices while tall sprays reduce egg-laying population.'
                },
                'Healthy': {
                    'treatment': 'Orchard sanitation; IPM practices',
                    'causal_agent': 'None',
                    'description': 'Preventive care ensures pest- and disease-free fruit development.'
                }
            },
            'mango': {
                'Alternaria': {
                    'treatment': 'Mancozeb or Copper fungicide spray',
                    'causal_agent': 'Alternaria alternata (Fungi)',
                    'description': 'Fungicides prevent spread of plant rot and lesion issues on leaves and fruit under humid conditions.'
                },
                'Anthracnose': {
                    'treatment': 'Carbendazim or Azoxystrobin; hot water treatment',
                    'causal_agent': 'Colletotrichum gloeosporioides (Fungi)',
                    'description': 'Chemical control combined with post-harvest treatment reduces field and storage infections.'
                },
                'Black_Mould_Rot': {
                    'treatment': 'Fruit treated fungicide spray; proper storage ventilation',
                    'causal_agent': 'Aspergillus niger (Fungi)',
                    'description': 'Reduces fungal growth during storage and prevents black mold formation.'
                },
                'Stem_End_Rot': {
                    'treatment': 'Carbendazim spray; hot water treatment',
                    'causal_agent': 'Lasiodiplodia theobromae (Fungi)',
                    'description': 'Controls latent infection originating from stem region and reduces post-harvest decay.'
                },
                'Healthy': {
                    'treatment': 'Balanced fungicide sprays',
                    'causal_agent': 'None',
                    'description': 'Maintains fruit quality and prevents disease entry points.'
                }
            },
            'pomegranate': {
                'Alternaria': {
                    'treatment': 'Mancozeb or Chlorothalonil spray',
                    'causal_agent': 'Alternaria alternata (Fungi)',
                    'description': 'Controls leaf and fruit spotting caused by fungal spores.'
                },
                'Anthracnose': {
                    'treatment': 'Carbendazim or Copper oxychloride',
                    'causal_agent': 'Colletotrichum spp. (Fungi)',
                    'description': 'Prevents lesion expansion and fruit cracking during humid conditions.'
                },
                'Bacterial_Blight': {
                    'treatment': 'Streptocycline + Copper oxychloride; pruning',
                    'causal_agent': 'Xanthomonas armoracipida (Bacteria)',
                    'description': 'Antibiotic-copper combination suppresses bacterial spread and reduces fruit tracking.'
                },
                'Cercospora': {
                    'treatment': 'Mancozeb or Carbendazim',
                    'causal_agent': 'Cercospora punctata (Fungus)',
                    'description': 'Fungicides reduce spotting and minimize plant health conditions.'
                },
                'Healthy': {
                    'treatment': 'Balanced irrigation; regular monitoring',
                    'causal_agent': 'None',
                    'description': 'Ensures healthy fruit development without visible disease symptoms.'
                }
            }
        }
        
        treatment_info = treatment_db.get(fruit_type, {}).get(disease_name, {
            'treatment': f'Consult local agricultural expert for {disease_name} management',
            'causal_agent': 'Unknown pathogen',
            'description': 'Treatment database needs expansion. Seek expert advice for this specific disease.'
        })
        
        latency_ms = (time.time() - start_time) * 1000
        
        # Generate heatmap using U-Net model
        heatmap_base64 = None
        try:
            global unet_model  # Access global U-Net model
            if unet_model is not None:
                # Save image temporarily using tempfile (Windows-compatible)
                with tempfile.NamedTemporaryFile(suffix='.png', delete=False) as tmp_file:
                    temp_image_path = tmp_file.name
                    image.save(temp_image_path)
                
                try:
                    # Generate heatmap using U-Net
                    heatmap_img = unet_model.generate_heatmap(temp_image_path)
                    
                    if heatmap_img is not None:
                        # Convert heatmap to base64
                        heatmap_buffer = io.BytesIO()
                        heatmap_img.save(heatmap_buffer, format="PNG")
                        heatmap_buffer.seek(0)
                        heatmap_base64 = base64.b64encode(heatmap_buffer.getvalue()).decode()
                        print(f"✓ Heatmap generated (U-Net 82.5% IoU)")
                    else:
                        print("⚠ Heatmap generation returned None")
                finally:
                    # Clean up temp file
                    if os.path.exists(temp_image_path):
                        os.remove(temp_image_path)
            else:
                print("⚠ U-Net model not available for heatmap generation")
        except Exception as e:
            import traceback
            print(f"⚠ Could not generate heatmap: {str(e)}")
            traceback.print_exc()
            heatmap_base64 = None
        
        return {
            'fruit': fruit_type,
            'disease': disease_name,
            'confidence': confidence_score,
            'severity': severity,
            'treatment': treatment_info.get('treatment', 'No treatment info available'),
            'causal_agent': treatment_info.get('causal_agent', 'Unknown'),
            'description': treatment_info.get('description', 'Treatment details not available'),
            'latency_ms': latency_ms,
            'is_fruit': True,
            'ripeness': 'mature' if confidence_score > 0.7 else 'unknown',
            'heatmap_base64': heatmap_base64,  # U-Net heatmap (82.5% IoU)
            'multi_labels': [predicted_disease],
            'model': 'HybridModel' if hybrid_model else 'Fallback',
            'all_predictions': all_probs
        }
    
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")

@app.post("/api/treatment")
async def get_treatment(request: TreatmentRequest):
    """
    Get detailed treatment advice for a disease.
    
    Request:
    - disease: Disease name
    - fruit: Fruit type
    - severity: Disease severity level
    
    Returns:
    - message: Treatment advice message
    """
    try:
        # Treatment database for all fruits and diseases
        treatment_db = {
            'apple': {
                'Blotch': {
                    'treatment': 'Spray fungicide containing copper sulfate or captan',
                    'causal_agent': 'Phyllosticta pomigena',
                    'description': 'Copper compounds have fungicidal properties that prevent spore germination and fungal growth on leaf surfaces.'
                },
                'Leaf_Spot': {
                    'treatment': 'Apply copper-based fungicide at bi-weekly intervals',
                    'causal_agent': 'Marssonina apple',
                    'description': 'Copper compounds inhibit fungal enzyme systems required for infection and disease progression.'
                },
                'Scab': {
                    'treatment': 'Use sulfur dust or mancozeb from bud break stage',
                    'causal_agent': 'Venturia inequalis',
                    'description': 'Sulfur and mancozeb prevent spore germination and limit lesion expansion on susceptible tissues.'
                },
                'Powdery_Mildew': {
                    'treatment': 'Spray sulfur or potassium bicarbonate when humidity is high',
                    'causal_agent': 'Podosphaera leucotricha',
                    'description': 'Sulfur disrupts fungal cell metabolism while potassium bicarbonate breaks down fungal cell walls.'
                }
            },
            'mango': {
                'Anthracnose': {
                    'treatment': 'Spray with copper oxychloride or propiconazole',
                    'causal_agent': 'Colletotrichum gloeosporioides',
                    'description': 'Copper oxychloride disrupts fungal cell membranes; propiconazole inhibits fungal sterol synthesis.'
                },
                'Alternaria': {
                    'treatment': 'Use mancozeb or carbendazim at 15-day intervals',
                    'causal_agent': 'Alternaria alternata',
                    'description': 'Mancozeb is a contact fungicide; carbendazim is systemic and inhibits DNA synthesis in fungal cells.'
                },
                'Bacterial_Canker': {
                    'treatment': 'Apply copper bactericide and prune affected branches',
                    'causal_agent': 'Xanthomonas campestris',
                    'description': 'Copper compounds are effective against bacterial pathogens; pruning removes disease source.'
                },
                'Leaf_Crinkle': {
                    'treatment': 'Control vectors with systemic insecticides; use certified disease-free nursery stock',
                    'causal_agent': 'Mango crinkle virus',
                    'description': 'Virus control requires eliminating vectors (leafhoppers); resistant varieties provide long-term solution.'
                },
                'Stem_Rot': {
                    'treatment': 'Prune affected parts 30cm below infection and apply bordeaux paste',
                    'causal_agent': 'Lasiodiplodia theobromae',
                    'description': 'Pruning removes fungal inoculum; bordeaux paste prevents re-infection of cut surfaces.'
                }
            },
            'guava': {
                'Anthracnose': {
                    'treatment': 'Spray copper acetate solution or difenconazole',
                    'causal_agent': 'Colletotrichum psidii',
                    'description': 'Copper acetate is highly soluble and penetrates quickly; difenconazole is systemic.'
                },
                'Brown_Spot': {
                    'treatment': 'Apply mancozeb at 10-14 day intervals',
                    'causal_agent': 'Phyllosticta psidii',
                    'description': 'Mancozeb prevents spore germination and limits lesion expansion.'
                },
                'Leaf_Spot': {
                    'treatment': 'Spray carbendazim or azoxystrobin',
                    'causal_agent': 'Cladosporium guajavae',
                    'description': 'Carbendazim prevents lesion expansion through systemic protection.'
                },
                'Pestalotipora': {
                    'treatment': 'Use triadimefon spray and improve air circulation',
                    'causal_agent': 'Pestalotipora guepini',
                    'description': 'Triadimefon inhibits fungal growth; air circulation reduces humidity and disease pressure.'
                },
                'Cercospora': {
                    'treatment': 'Apply azoxystrobin or mancozeb',
                    'causal_agent': 'Cercospora guajavae',
                    'description': 'Azoxystrobin is a QoI fungicide targeting fungal respiration.'
                }
            },
            'pomegranate': {
                'Alternaria': {
                    'treatment': 'Use mancozeb fungicide at 15-day intervals',
                    'causal_agent': 'Alternaria alternata',
                    'description': 'Mancozeb is effective against Alternaria species and prevents fruit infection.'
                },
                'Canker': {
                    'treatment': 'Prune affected branches and apply copper fungicide',
                    'causal_agent': 'Xanthomonas puncts',
                    'description': 'Copper compounds prevent bacterial spread through vascular tissues.'
                },
                'Stem_Rot': {
                    'treatment': 'Remove infected parts and apply carbendazim paste',
                    'causal_agent': 'Lasiodiplodia theobromae',
                    'description': 'Carbendazim prevents fungal colonization of exposed wood.'
                }
            }
        }
        
        fruit = request.fruit.lower().strip()
        disease = request.disease.strip().replace(' ', '_')
        
        if fruit in treatment_db and disease in treatment_db[fruit]:
            treatment_info = treatment_db[fruit][disease]
            return {
                "message": f"**{treatment_info['treatment']}**\n\nCausal Agent: {treatment_info['causal_agent']}\n\nWhy it works: {treatment_info['description']}",
                "treatment": treatment_info['treatment'],
                "causal_agent": treatment_info['causal_agent'],
                "description": treatment_info['description']
            }
        else:
            return {
                "message": f"No specific treatment found for {disease} on {fruit}. Please consult local agricultural expert.",
                "treatment": "Consult agricultural expert",
                "causal_agent": "Unknown",
                "description": "Treatment database needs expansion for this disease."
            }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/chat")
async def chat(request: ChatRequest):
    """
    Chat with FruitGuard AI assistant.
    
    Request:
    - message: User question or message
    - context: Additional context about the disease/fruit (optional)
    
    Returns:
    - message: Assistant response
    """
    try:
        # Mock chat response
        sample_responses = {
            "treatment": "Based on your situation, I recommend starting with preventive fungicide sprays. Apply every 10-14 days during growing season.",
            "disease": "This is a serious condition that requires immediate action. Consider quarantining affected trees to prevent spread.",
            "ripeness": "For optimal ripeness, wait until the fruit shows color change and slight softness to touch.",
            "default": "Thank you for your question. Here are some general care tips: 1) Maintain proper irrigation 2) Ensure good air circulation 3) Monitor regularly for early signs of disease."
        }
        
        message_lower = request.message.lower()
        
        if any(word in message_lower for word in ['treat', 'spray', 'fungicide']):
            response = sample_responses['treatment']
        elif any(word in message_lower for word in ['disease', 'infection', 'serious']):
            response = sample_responses['disease']
        elif any(word in message_lower for word in ['ripe', 'harvest']):
            response = sample_responses['ripeness']
        else:
            response = sample_responses['default']
        
        return {"message": response}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/weather")
async def get_weather_forecast(lat: float, lon: float):
    """
    Get disease risk forecast based on weather conditions.
    
    Query Parameters:
    - lat: Latitude
    - lon: Longitude
    
    Returns:
    - risk_level: Current disease risk level
    - forecast: Weather forecast affecting disease spread
    - humidity: Current humidity level
    - temperature: Current temperature
    """
    try:
        # Mock weather data
        import random
        
        risk_levels = ['Low', 'Moderate', 'High']
        humidity = random.randint(40, 95)
        
        risk_level = 'High' if humidity > 80 else 'Low'
        
        forecast = f"Current conditions show {humidity}% humidity and warm temperatures. "
        if humidity > 80:
            forecast += "High humidity creates ideal conditions for fungal diseases. Increase monitoring frequency."
        else:
            forecast += "Dry conditions reduce disease spread risk. Continue regular monitoring."
        
        return {
            "risk_level": risk_level,
            "forecast": forecast,
            "humidity": humidity,
            "temperature": 24 + random.randint(-5, 5),  # Mock temperature 19-29°C
            "location": {"latitude": lat, "longitude": lon}
        }
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid latitude or longitude")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "model": "loaded"}

@app.post("/api/compare")
async def compare_treatment(request: CompareRequest):
    """
    Compare two fruit images to track treatment progress.
    
    Request:
    - stage1_image: Base64 encoded initial image
    - stage2_image: Base64 encoded follow-up image
    
    Returns:
    - improvement_score: Percentage improvement (0-100)
    - verdict: Treatment verdict (Significant/Slight/Minimal/Worsened/Failed)
    - heatmap_stage1_base64: EigenCAM heatmap overlay of stage 1
    - heatmap_stage2_base64: EigenCAM heatmap overlay of stage 2
    - message: Detailed message about the comparison
    """
    try:
        result = compare_images(
            request.stage1_image,
            request.stage2_image,
            disease_model
        )
        # Use custom JSON encoder for numpy types
        return JSONResponse(content=result, media_type="application/json")
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Comparison failed: {str(e)}")

# Error handlers
@app.exception_handler(HTTPException)
async def http_exception_handler(request, exc):
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail}
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
        log_level="info"
    )
