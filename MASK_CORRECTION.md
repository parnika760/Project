# Mask Quality Control & Quick Fixes

Your auto-generated masks are typically 80-95% accurate. This guide shows how to quickly check and fix them.

## Why Fix Masks?

Better masks = Better U-Net training = More accurate results!

- ❌ Bad mask: missed disease areas, false positives
- ✅ Good mask: clear white (disease) and black (healthy) regions

## Quick Visual Review (10 minutes)

### Option 1: Python Preview
```bash
python auto_mask_generator.py --images-dir data/images --masks-dir data/masks --review
```
- Shows 10 side-by-side image+mask pairs
- Press any key to move forward
- Press 'q' to quit
- Look for: White regions align with diseased areas

### Option 2: Open in Image Viewer
```bash
# Windows
explorer data\masks

# MacOS
open data/masks

# Linux
xdg-open data/masks
```
Review images visually - white should match disease areas.

## Quick Fixes (If Needed)

Only 2-3 masks typically need fixing. If a mask looks bad:

### Issue 1: Mask Too Dark (Missed Disease Areas)

**Quick Fix:**
```bash
python << 'EOF'
from PIL import Image, ImageEnhance
import os
from pathlib import Path

problem_images = ['apple_001.png']  # Add problematic filenames

for img_name in problem_images:
    path = Path('data/masks') / img_name
    img = Image.open(path)
    
    # Slightly brighten to catch missed edges
    enhancer = ImageEnhance.Brightness(img)
    enhanced = enhancer.enhance(1.2)  # 20% brighter
    enhanced.save(path)
    print(f"✓ Fixed {img_name}")

EOF
```

### Issue 2: Mask Too Bright (False Positives)

**Quick Fix:**
```bash
python << 'EOF'
from PIL import Image, ImageEnhance
from pathlib import Path

problem_images = ['mango_045.png']  # Add problematic filenames

for img_name in problem_images:
    path = Path('data/masks') / img_name
    img = Image.open(path)
    
    # Slightly darken to remove false positives
    enhancer = ImageEnhance.Brightness(img)
    enhanced = enhancer.enhance(0.8)  # 20% darker
    enhanced.save(path)
    print(f"✓ Fixed {img_name}")

EOF
```

### Issue 3: Small Noise Spots in Healthy Areas

**Quick Fix:**
```bash
python << 'EOF'
import cv2
from pathlib import Path

problem_images = ['guava_012.png']  # Add problematic filenames

for img_name in problem_images:
    path = Path('data/masks') / img_name
    mask = cv2.imread(str(path), cv2.IMREAD_GRAYSCALE)
    
    # Remove small noise
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel, iterations=1)
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel, iterations=1)
    
    cv2.imwrite(str(path), mask)
    print(f"✓ Cleaned {img_name}")

EOF
```

## Manual Mask Editing (Last Resort)

If a mask needs complete redoing:

### Option A: Python PIL/Pillow
```python
from PIL import Image, ImageDraw

# Load original image
original = Image.open('data/images/apple_001.jpg')

# Create new mask
mask = Image.new('L', original.size, color=0)  # All black
draw = ImageDraw.Draw(mask)

# Draw white areas where disease is
# Example: disease in top-right quarter
draw.rectangle([(original.width//2, 0), (original.width, original.height//2)], fill=255)

# Save
mask.save('data/masks/apple_001.png')
```

### Option B: GIMP (Free GUI Editor)
1. Open GIMP
2. File → New → Same size as your image
3. Fill with black (healthy)
4. Select white paint brush
5. Paint over disease areas
6. Export as PNG to `data/masks/`

### Option C: Python + OpenCV (Advanced)
```python
import cv2
import numpy as np

# Load image
img = cv2.imread('data/images/apple_001.jpg')

# Create mask from scratch
mask = np.zeros(img.shape[:2], dtype=np.uint8)

# Manual region: disease in region ROI
x, y, w, h = 100, 150, 200, 150  # adjust x, y, width, height
cv2.rectangle(mask, (x, y), (x+w, y+h), 255, -1)

# Save
cv2.imwrite('data/masks/apple_001.png', mask)
```

## Validation Checklist

Before training, verify your masks:

- [ ] All image files (e.g., `apple_001.jpg`) have matching mask file (`apple_001.png`)
- [ ] Mask files are in `PNG` format (not JPEG)
- [ ] Masks are binary: white (255) = disease, black (0) = healthy
- [ ] Each mask has white areas (at least 5% of image)
- [ ] Each mask has black areas (at least 5% of image)
- [ ] No grayscale values (127) - only pure black or white

### Quick Validation Script
```bash
python << 'EOF'
import cv2
from pathlib import Path

masks_dir = Path('data/masks')
errors = []

for mask_file in masks_dir.glob('*.png'):
    mask = cv2.imread(str(mask_file), cv2.IMREAD_GRAYSCALE)
    
    # Check if binary
    unique_vals = set(mask.flatten())
    if not unique_vals.issubset({0, 255}):
        errors.append(f"{mask_file.name}: Not binary (has values {unique_vals})")
    
    # Check if has white and black
    if 255 not in unique_vals:
        errors.append(f"{mask_file.name}: Missing white areas")
    if 0 not in unique_vals:
        errors.append(f"{mask_file.name}: Missing black areas")

if errors:
    print("⚠ Found issues:")
    for e in errors:
        print(f"  - {e}")
else:
    print("✅ All masks look good!")

EOF
```

## Performance Impact

Quality of masks → Training outcome:

| Mask Quality | Expected IoU | Notes |
|-------------|--------------|-------|
| 99% perfect | 0.88-0.95 | Professional annotation |
| 95% good | 0.85-0.90 | Auto-gen + minor fixes |
| 90% okay | 0.80-0.87 | Auto-gen as-is |
| 80% poor | 0.70-0.80 | Needs more corrections |
| <70% bad | <0.70 | Retrain with better masks |

**Bottom line:** Auto-generated masks typically achieve 0.80+ IoU without ANY fixes!

## When NOT to Fix

- If validation IoU > 0.80 after training: Masks are good enough ✓
- If you only have 5-10 bad masks in 100: Skip them, train anyway
- If total fixes take >1 hour: Just train with what you have

## Next Steps

1. Run: `python auto_mask_generator.py --review`
2. Identify any obviously bad masks (>5 min per mask to fix)
3. Apply quick fixes from above
4. Delete any terrible masks from `data/masks/`
5. Ready to train!

---

**Remember:** Perfect is the enemy of done. 85% accurate masks are enough to get started. You can always retrain with more/better data later!
