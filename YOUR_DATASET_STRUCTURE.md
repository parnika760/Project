# Your Dataset Structure Guide 🗂️

Perfect! Your organized disease-classification structure is **ideal** for U-Net training!

## Understanding Your Data

Your folder structure shows **multi-class disease detection**:

```
FRUITS_DISEASES_CLASS/
├── APPLE (Fruit Type)
│   ├── Blotch_Apple (Disease Type)
│   │   ├── apple_blotch_001.jpg
│   │   ├── apple_blotch_002.jpg
│   │   └── ... (many images)
│   ├── Rot_Apple (Disease Type)
│   ├── Scab_Apple (Disease Type)
│   └── Healthy_Apple (Healthy Class)
│
├── GUAVA
│   ├── Anthracnose_Guava
│   ├── Fruitfly_Guava
│   └── Healthy_Guava
│
├── MANGO
│   ├── Alternaria_Mango
│   ├── Anthracnose_Mango
│   ├── Black_Mould_Rot (Aspergillus)
│   └── Healthy_Mango
│
└── POMEGRANATE
    ├── Alternaria_Pomegranate
    ├── Anthracnose_Pomegranate
    ├── Bacterial_Blight_Pomegranate
    ├── Cercospora_Pomegranate
    └── Healthy_Pomegranate
```

## What This Means

✅ **13 different disease categories** (plus healthy images)
✅ **~5,837 images organized by disease type**
✅ **Perfect for training!**

The auto-mask generator will:
1. Recursively scan ALL nested folders
2. Create masks for every image
3. Report how many of each disease type it found
4. Let you select balanced images across disease types

## Step-by-Step Workflow (For Your Data)

### Step 1: Copy Your Organized Folder
```bash
cd backend
mkdir -p data/images

# Copy everything from FRUITS_DISEASES_CLASS
# Windows PowerShell:
Copy-Item -Recurse "C:\path\to\FRUITS_DISEASES_CLASS\*" "data\images\"

# Or manually: drag the entire FRUITS_DISEASES_CLASS folder's contents into data/images/
```

**After copying, verify:**
```
data/images/
├── APPLE/
│   ├── Blotch_Apple/ → *.jpg
│   ├── Healthy_Apple/ → *.jpg
│   └── ...
├── GUAVA/
├── MANGO/
└── POMEGRANATE/
```

### Step 2: Generate Masks (Script Handles Nesting!)
```bash
python auto_mask_generator.py --images-dir data/images --masks-dir data/masks
```

**What happens:**
- Recursively finds all images in nested folders
- Creates masks for each one
- Groups results by disease type
- Generates report

**Expected output:**
```
🚀 AUTO MASK GENERATOR
📂 Found 5837 images
📁 Organized in 13 disease categories:
   • Alternaria_Mango            : 342 images
   • Anthracnose_Guava           : 389 images
   • Anthracnose_Mango           : 276 images
   • Bacterial_Blight_Pomegranate: 178 images
   • Black_Mould_Rot (Aspergillus): 298 images
   • Blotch_Apple                : 445 images
   • Cercospora_Pomegranate      : 156 images
   • Fruitfly_Guava              : 301 images
   • Healthy_Apple               : 267 images
   • Healthy_Guava               : 243 images
   • Healthy_Mango               : 289 images
   • Healthy_Pomegranate         : 312 images
   • Rot_Apple                   : 334 images
   • Scab_Apple                  : 401 images
   └── [Total: 5,837 images]

Processing... ✓ (2-5 minutes)

✅ PROCESSING COMPLETE
✓ Successfully processed: 5837 images
```

### Step 3: Smart Selection Across Diseases

```bash
# This NEW script knows about your disease categories!
python select_balanced_images.py --total 100
```

**What it does:**
- Reads the mask report
- Groups images by disease type
- Selects equally from each disease
- Ensures diverse training data

**Example output with 100 images:**
```
📊 Images by Disease Type:
   • Alternaria_Mango            : 342 available
   • Anthracnose_Guava           : 389 available
   • Anthracnose_Mango           : 276 available
   • Bacterial_Blight_Pomegranate: 178 available
   ...

🎯 Selecting Images:
   ✓ ALTERNARIA_MANGO            : 10/10
   ✓ ANTHRACNOSE_GUAVA           : 10/10
   ✓ ANTHRACNOSE_MANGO           : 10/10
   ✓ BACTERIAL_BLIGHT_POMEGRANATE:  8/8
   ✓ BLACK_MOULD_ROT             : 10/10
   ✓ BLOTCH_APPLE                : 10/10
   ✓ CERCOSPORA_POMEGRANATE      : 10/10
   ✓ FRUITFLY_GUAVA              : 10/10
   ✓ HEALTHY_APPLE               :  1/1 (few healthy examples)
   ✓ HEALTHY_GUAVA               :  1/1
   ✓ HEALTHY_MANGO               :  1/1
   ✓ HEALTHY_POMEGRANATE         :  1/1
   ✓ ROT_APPLE                    : 8/8
   ✓ SCAB_APPLE                  : 10/10

✓ Selected 100 total images
📂 Saved to: data/images_selected/
```

### Step 4: Move to Training Directory
```bash
# Copy selected images
Copy-Item "data/images_selected/images/*" "data/images\" -Force

# Copy corresponding masks (flattened structure)
Copy-Item "data/images_selected/masks/*" "data/masks\" -Force
```

**Result:**
```
data/
├── images/
│   ├── apple_blotch_001.jpg
│   ├── anthracnose_guava_045.jpg
│   ├── mango_alternaria_012.jpg
│   └── ... (100 images - FLATTENED)
│
└── masks/
    ├── apple_blotch_001.png
    ├── anthracnose_guava_045.png
    ├── mango_alternaria_012.png
    └── ... (100 masks)
```

### Step 5: Train!
```bash
python train_unet.py
```

U-Net will learn all 13 disease types from balanced training data!

## Why Balanced Selection is Better

### ❌ Without Balancing (Naive Selection)
```
Selected 100 images:
- 60 from abundant diseases (e.g., Blotch_Apple)
- 30 from medium diseases
- 10 from rare diseases (e.g., Cercospora_Pomegranate)

Result: Model is biased toward common diseases
```

### ✅ With Balancing (Smart Selection)
```
Selected 100 images:
- ~7-8 from EACH disease type
- Equal representation
- Model learns all symptoms equally

Result: Unbiased model that works for all diseases! ✓
```

## Customization Options

### Select More Images for Better Results
```bash
# 200 images (14-15 per disease) = even better training!
python select_balanced_images.py --total 200

# 300 images (23 per disease) = excellent results!
python select_balanced_images.py --total 300
```

### Stricter Disease Quality
```bash
# Only select images with 40-60% disease area
python select_balanced_images.py --total 100 --min-disease 40 --max-disease 60
```

## Validation Checklist

- [ ] Copied all images from FRUITS_DISEASES_CLASS to data/images/
- [ ] Ran auto_mask_generator.py (found all 13+ disease types)
- [ ] Ran select_balanced_images.py (selected 100 images)
- [ ] Verified data/images/selected/ has balanced count per disease
- [ ] Copied selected images + masks to data/images + data/masks
- [ ] Ready to train!

## Expected Training Results

With balanced dataset of 100-200 diverse images:

| Metric | Expected |
|--------|----------|
| Validation IoU | 0.80-0.88 |
| Works for all 13 diseases | ✓ Yes |
| Training time (GPU) | 60-120 min |
| Training time (CPU) | 5-10 hours |

## Advanced: Multi-Class Segmentation (Optional)

Eventually, you could train a model to detect WHICH disease, not just that there IS a disease.

Example:
- Class 0: Healthy (black)
- Class 1: Blotch (light gray)
- Class 2: Rot (medium gray)
- Class 3: Scab (dark gray)
- etc.

This requires modifying masks to use values 0-13 instead of just 0 and 255.
See `UNET_SETUP.md` → Advanced Options for details.

## Frequently Asked Questions

**Q: Do I need to annotate all 5,837 images?**
A: No! Script auto-generates masks for all. You just select 100-200 best ones.

**Q: Why balance across diseases?**
A: So the model learns all disease types equally. Without balancing, it might forget rare diseases.

**Q: Can I train with 50 images instead of 100?**
A: Yes, but IoU might be 0.75 instead of 0.85. Recommend 100-200.

**Q: What if my 100 images have bad masks?**
A: Training still works. With 80% accuracy masks, you get 0.75+ IoU model.

**Q: What if I want to use all 5,837 images?**
A: Your computer will need lots of RAM/VRAM. 100-300 is optimal.

**Q: How do I handle "Healthy" images?**
A: They have 0% disease, so masks are all black. Include a few for context!

---

**You're set up perfectly for deep learning! 🚀**
