"""
U-Net Segmentation Model Training Script

This script trains a U-Net model to segment diseased lesions on fruit images.

SETUP INSTRUCTIONS:
1. Create this folder structure:
   data/
   ├── images/
   │   ├── apple_001.jpg
   │   ├── guava_002.jpg
   │   └── ...
   └── masks/
       ├── apple_001.png (binary: 0=healthy, 1=disease)
       ├── guava_002.png
       └── ...

2. Annotate masks using CVAT.ai or manual pixel labeling

3. Run this script:
   python train_unet.py

4. Model will be saved as: unet_segment_model.pth
"""

import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import Dataset, DataLoader
import numpy as np
from PIL import Image
import segmentation_models_pytorch as smp
from pathlib import Path
import albumentations as A
from albumentations.pytorch import ToTensorV2
import cv2
from tqdm import tqdm

# ============================================================================
# CONFIGURATION
# ============================================================================

DATA_DIR = Path('data')
IMAGES_DIR = DATA_DIR / 'images'
MASKS_DIR = DATA_DIR / 'masks'

BATCH_SIZE = 4
EPOCHS = 50
LEARNING_RATE = 0.001
WEIGHT_DECAY = 1e-5
INPUT_SIZE = 384  # Changed from 512 to handle large images faster

DEVICE = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
SAVE_PATH = 'unet_segment_model.pth'

# ============================================================================
# DATASET CLASS
# ============================================================================

class FruitDiseaseDataset(Dataset):
    """Dataset for fruit disease lesion segmentation"""
    
    def __init__(self, images_dir, masks_dir, transform=None, size=512):
        self.images_dir = Path(images_dir)
        self.masks_dir = Path(masks_dir)
        self.transform = transform
        self.size = size
        
        # Get image files
        self.image_files = sorted([
            f for f in self.images_dir.iterdir() 
            if f.suffix.lower() in ['.jpg', '.jpeg', '.png']
        ])
        
        if len(self.image_files) == 0:
            raise ValueError(f"No images found in {images_dir}")
        
        print(f"Found {len(self.image_files)} images for training")
    
    def __len__(self):
        return len(self.image_files)
    
    def __getitem__(self, idx):
        img_path = self.image_files[idx]
        mask_path = self.masks_dir / (img_path.stem + '.png')
        
        # Load image
        image = Image.open(img_path).convert('RGB')
        
        # Load mask (binary: 0 or 1)
        if mask_path.exists():
            mask = Image.open(mask_path).convert('L')
            mask = np.array(mask) / 255.0  # Normalize to 0-1
        else:
            # If no mask, create empty mask (all healthy)
            mask = np.zeros((image.size[1], image.size[0]), dtype=np.float32)
            print(f"⚠ No mask found for {img_path.name}, using empty mask")
        
        # Convert to numpy arrays
        image = np.array(image, dtype=np.float32)
        mask = np.array(mask, dtype=np.float32)
        
        # Ensure mask is 2D
        if len(mask.shape) == 3:
            mask = mask[:, :, 0]
        
        # Apply augmentations
        if self.transform:
            augmented = self.transform(image=image, mask=mask)
            image = augmented['image']
            mask = augmented['mask']
        else:
            # Default: just normalize
            image = image / 255.0
            image = torch.from_numpy(np.transpose(image, (2, 0, 1)))
            mask = torch.from_numpy(mask).unsqueeze(0)
        
        return image, mask.unsqueeze(0) if len(mask.shape) == 2 else mask

# ============================================================================
# AUGMENTATION PIPELINE
# ============================================================================

def get_augmentation(size=512):
    """Data augmentation for training"""
    return A.Compose([
        A.Resize(size, size),
        A.HorizontalFlip(p=0.5),
        A.VerticalFlip(p=0.5),
        A.Rotate(limit=30, p=0.5),
        A.GaussNoise(p=0.2),
        A.Blur(blur_limit=3, p=0.2),
        A.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
        ToTensorV2()
    ], additional_targets={'mask': 'mask'})

def get_validation_augmentation(size=512):
    """No augmentation for validation"""
    return A.Compose([
        A.Resize(size, size),
        A.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
        ToTensorV2()
    ], additional_targets={'mask': 'mask'})

# ============================================================================
# MODEL & TRAINING
# ============================================================================

def train_epoch(model, dataloader, optimizer, criterion, device):
    """Train for one epoch"""
    model.train()
    total_loss = 0
    
    for images, masks in tqdm(dataloader, desc="Training"):
        images = images.to(device)
        masks = masks.to(device)
        
        # Forward
        optimizer.zero_grad()
        outputs = model(images)
        
        # Loss
        loss = criterion(outputs, masks)
        
        # Backward
        loss.backward()
        optimizer.step()
        
        total_loss += loss.item()
    
    return total_loss / len(dataloader)

def validate(model, dataloader, criterion, device):
    """Validate model"""
    model.eval()
    total_loss = 0
    total_iou = 0
    
    with torch.no_grad():
        for images, masks in tqdm(dataloader, desc="Validating"):
            images = images.to(device)
            masks = masks.to(device)
            
            outputs = model(images)
            loss = criterion(outputs, masks)
            total_loss += loss.item()
            
            # Calculate IoU
            pred_binary = (torch.sigmoid(outputs) > 0.5).float()
            intersection = (pred_binary * masks).sum()
            union = pred_binary.sum() + masks.sum() - intersection
            iou = intersection / (union + 1e-6)
            total_iou += iou.item()
    
    return total_loss / len(dataloader), total_iou / len(dataloader)

def main():
    print("🚀 U-Net Segmentation Model Training")
    print("=" * 50)
    
    # Check data
    if not IMAGES_DIR.exists():
        print(f"❌ Error: {IMAGES_DIR} not found")
        print("Please create the data structure:")
        print("  data/images/ - your fruit images")
        print("  data/masks/  - binary mask annotations")
        return
    
    # Create dataset
    print(f"📂 Loading data from {DATA_DIR}...")
    
    # Create augmentations
    train_augment = get_augmentation(INPUT_SIZE)
    val_augment = get_validation_augmentation(INPUT_SIZE)
    
    dataset = FruitDiseaseDataset(IMAGES_DIR, MASKS_DIR, transform=train_augment, size=INPUT_SIZE)
    
    # Split train/val
    train_size = int(0.8 * len(dataset))
    val_size = len(dataset) - train_size
    train_dataset, val_dataset = torch.utils.data.random_split(
        dataset, [train_size, val_size]
    )
    
    train_loader = DataLoader(train_dataset, batch_size=BATCH_SIZE, shuffle=True, num_workers=0)
    val_loader = DataLoader(val_dataset, batch_size=BATCH_SIZE, shuffle=False, num_workers=0)
    
    print(f"Train samples: {len(train_dataset)}")
    print(f"Val samples: {len(val_dataset)}")
    
    # Model
    print(f"\n🧠 Creating U-Net model...")
    model = smp.Unet(
        encoder_name='resnet34',
        encoder_weights='imagenet',
        in_channels=3,
        classes=1,  # Binary: single output channel (disease probability)
        activation=None
    ).to(DEVICE)
    
    print(f"Model parameters: {sum(p.numel() for p in model.parameters()):,}")
    
    # Loss & Optimizer
    criterion = nn.BCEWithLogitsLoss()
    optimizer = optim.AdamW(model.parameters(), lr=LEARNING_RATE, weight_decay=WEIGHT_DECAY)
    scheduler = optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=EPOCHS)
    
    # Training loop
    print(f"\n📚 Starting training for {EPOCHS} epochs...")
    print("=" * 50)
    
    best_val_loss = float('inf')
    
    for epoch in range(EPOCHS):
        train_loss = train_epoch(model, train_loader, optimizer, criterion, DEVICE)
        val_loss, val_iou = validate(model, val_loader, criterion, DEVICE)
        scheduler.step()
        
        print(f"Epoch {epoch+1}/{EPOCHS}")
        print(f"  Train Loss: {train_loss:.4f}")
        print(f"  Val Loss: {val_loss:.4f}")
        print(f"  Val IoU: {val_iou:.4f}")
        
        # Save best model
        if val_loss < best_val_loss:
            best_val_loss = val_loss
            torch.save({
                'model_state_dict': model.state_dict(),
                'epoch': epoch,
                'train_loss': train_loss,
                'val_loss': val_loss,
                'val_iou': val_iou
            }, SAVE_PATH)
            print(f"  ✓ Saved best model")
    
    print("=" * 50)
    print(f"✅ Training complete! Model saved to: {SAVE_PATH}")
    print(f"Final Val Loss: {best_val_loss:.4f}")
    print(f"Final Val IoU: {val_iou:.4f}")

if __name__ == '__main__':
    main()
