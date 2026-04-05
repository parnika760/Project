# 🚀 QUICKSTART: Train U-Net in 30 Minutes

## The Fastest Path from Idea to Working Model

### Step 1: Copy Your Images (2 minutes)
```bash
# Navigate to backend folder
cd backend

# Create data folder
mkdir -p data/images

# Copy ALL your fruit images (preserving folder structure is fine!)
# Your structure:
# FRUITS_DISEASES_CLASS/
# ├── APPLE/Blotch_Apple/*.jpg
# ├── GUAVA/Anthracnose_Guava/*.jpg
# └── MANGO/Alternaria_Mango/*.jpg
#
# Windows PowerShell:
Copy-Item -Recurse "C:\path\to\FRUITS_DISEASES_CLASS\*" "data\images\"
#
# Or drag-drop the FRUITS_DISEASES_CLASS folder contents into data/images/
```

### Step 2: Auto-Generate Masks (5 minutes)
```bash
# From backend folder
python auto_mask_generator.py --images-dir data/images --masks-dir data/masks
```

**You'll see:**
```
✓ Successfully processed: 5837 images

📊 TOP 20 BEST CANDIDATES
1. apple_001.jpg | Disease: 45.23% | ✓ Mask created
2. mango_045.jpg | Disease: 42.15% | ✓ Mask created
...

🎯 RECOMMENDATION FOR TRAINING
Excellent candidates (>30% disease): 847 images
```

### Step 3: Select Top Candidates (5 minutes)
```bash
# Review a sample of generated masks
python auto_mask_generator.py --images-dir data/images --masks-dir data/masks --review
```
- Press any key to move between images
- Press 'q' to quit
- Looking for: Clear disease areas in white, healthy areas in black ✓

### Step 4: Keep Only Best 50-100 (5 minutes - AUTOMATED!)

**Option A: Use the SMART selection script (RECOMMENDED!)**
```bash
# Auto-selects images, BALANCING across disease types
python select_balanced_images.py --total 100
```

**Why "balanced"?** 
Your data has multiple diseases (Blotch_Apple, Scab_Apple, Anthracnose_Mango, etc.).
This script automatically selects:
- ✓ Apple Blotch: ~14 images
- ✓ Apple Rot: ~14 images  
- ✓ Guava Anthracnose: ~14 images
- ✓ Mango Alternaria: ~14 images
- ✓ etc... (balanced across all diseases!)

This gives U-Net better training data - it learns all disease types equally!

**Output example:**
```
🎯 Selecting Images:
   ✓ ANTHRACNOSE_GUAVA      : 14/14
   ✓ ALTERNARIA_MANGO       : 14/14
   ✓ BLOTCH_APPLE           : 13/13
   ✓ ROT_APPLE              : 13/13
   ✓ SCAB_APPLE             : 14/14
   ...
✓ Selected 100 total images
📂 Selected data saved to: backend/data/images_selected
```

**Option B: Use the basic selection script**
```bash
python select_best_masks.py --top 100
```
(Selects by disease percentage only, doesn't balance)

**Option C: Manual selection**
1. Open `mask_report.json` in editor
2. Look for `"disease_percentage": 30-70`
3. Copy those images to training folder
4. Keep 50-100 total

### Step 5: Train the Model (1-2 hours)
```bash
# From backend folder, run:
python train_unet.py
```

**Expected output:**
```
🚀 U-Net Segmentation Model Training
📂 Found 100 images for training
Train samples: 80
Val samples: 20

📚 Creating U-Net model...
📚 Starting training for 50 epochs...

Epoch 1/50
  Train Loss: 0.4521
  Val Loss: 0.3890
  Val IoU: 0.6234  ← Getting better!
  ✓ Saved best model

Epoch 50/50
  Train Loss: 0.0812
  Val Loss: 0.0945
  Val IoU: 0.8756  ← Excellent! ✓
  ✓ Saved best model

✅ Training complete!
Final Val IoU: 0.8756
```

### Step 6: Run Your App!
```bash
# The model auto-loads! Just start your backend:
python main.py
```

Check the logs:
```
✓ U-Net segmentation model loaded successfully
```

Done! 🎉

---

## Troubleshooting

### "No images found"
```bash
# Make sure your images are in:
# ./data/images/
ls data/images/
# Should show: apple_001.jpg, mango_045.jpg, etc.
```

### "Low validation IoU (0.4)"
- Annotate 50 MORE images (total 150-200)
- Change EPOCHS to 100 in train_unet.py
- Check that masks are correct (white=disease, black=healthy)

### "CUDA out of memory"
- In train_unet.py, change:
  - BATCH_SIZE = 2 (instead of 4)
  - INPUT_SIZE = 384 (instead of 512)
- Re-run: python train_unet.py

### "Model training very slow"
- Using CPU? This is normal (5-10 hours)
- To use GPU, ensure:
  1. NVIDIA GPU installed
  2. CUDA 11.8+ installed
  3. cuDNN installed
  4. Run: pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118

---

## Key Files

| File | Purpose |
|------|---------|
| `auto_mask_generator.py` | **Creates masks from all images (handles nested folders!)** |
| `select_balanced_images.py` | **Smart selection - balances across disease types** ⭐ |
| `select_best_masks.py` | Basic selection - by confidence only |
| `train_unet.py` | Trains the U-Net model |
| `data/images/` | Your fruit images (nested structure OK!) |
| `data/masks/` | Auto-generated or corrected masks |
| `unet_segment_model.pth` | **Trained model (auto-loads in your app)** |
| `mask_report.json` | Scoring of all images |

---

## Expected Timeline

| Step | Time | What Happens |
|------|------|--------------|
| 1. Copy images | 2 min | Organize data |
| 2. Auto-masks | 5 min | 5,837 masks created |
| 3. Review | 5 min | Check quality |
| 4. Select 100 | 10 min | Choose best ones |
| 5. Train | 60-120 min | Model learns |
| **TOTAL** | **~2 hours** | **Ready to use!** |

---

## Next Steps After Training

1. ✅ Model is saved as `unet_segment_model.pth`
2. ✅ App automatically detects and uses it
3. ✅ Test on new disease photos
4. ✅ Get accurate improvement percentages!

**Want better results?**
- Add 50 more images (total 150-200) → IoU jumps to 0.90+
- Takes another 2 hours to retrain

**Questions?**
Check `UNET_SETUP.md` for detailed documentation.
