"""
Disease Classifier Training Script

This script trains a disease classification model on your fruit disease dataset.
It learns to identify which disease type each fruit has.

DATASET STRUCTURE (Already have this!):
data/images/
├── APPLE/
│   ├── Blotch_Apple/
│   ├── Rot_Apple/
│   ├── Scab_Apple/
│   └── Healthy_Apple/
├── GUAVA/
├── MANGO/
└── POMEGRANATE/

OUTPUT: fruit_model.pth (disease classifier)
"""

import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import Dataset, DataLoader
import torchvision.models as models
import torchvision.transforms as transforms
from pathlib import Path
import os
from tqdm import tqdm
from collections import defaultdict

# ============================================================================
# CONFIGURATION
# ============================================================================

DATA_DIR = Path('data')
IMAGES_DIR = DATA_DIR / 'images'

BATCH_SIZE = 32
EPOCHS = 30
LEARNING_RATE = 0.001
WEIGHT_DECAY = 1e-4

DEVICE = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
SAVE_PATH = '../fruit_model.pth'  # Save to main backend folder

# ============================================================================
# DATA PREPARATION
# ============================================================================

def get_disease_classes():
    """Extract disease classes from folder structure"""
    disease_classes = set()
    
    for fruit_folder in IMAGES_DIR.iterdir():
        if fruit_folder.is_dir():
            for disease_folder in fruit_folder.iterdir():
                if disease_folder.is_dir():
                    disease_classes.add(disease_folder.name)
    
    return sorted(list(disease_classes))

def get_transforms():
    """Data augmentation and normalization"""
    train_transform = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.RandomHorizontalFlip(p=0.5),
        transforms.RandomVerticalFlip(p=0.5),
        transforms.RandomRotation(30),
        transforms.ColorJitter(brightness=0.2, contrast=0.2, saturation=0.2),
        transforms.ToTensor(),
        transforms.Normalize(
            mean=[0.485, 0.456, 0.406],
            std=[0.229, 0.224, 0.225]
        )
    ])
    
    val_transform = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(
            mean=[0.485, 0.456, 0.406],
            std=[0.229, 0.224, 0.225]
        )
    ])
    
    return train_transform, val_transform

# ============================================================================
# CUSTOM DATASET
# ============================================================================

class FruitDiseaseDataset(Dataset):
    """Custom dataset that learns from nested disease folder structure"""
    
    def __init__(self, images_dir, transform=None, validation=False):
        self.images_dir = Path(images_dir)
        self.transform = transform
        self.validation = validation
        
        # Get all disease classes
        self.disease_classes = sorted(list(set(
            folder.name 
            for fruit_folder in self.images_dir.iterdir() 
            if fruit_folder.is_dir()
            for folder in fruit_folder.iterdir() 
            if folder.is_dir()
        )))
        
        self.class_to_idx = {disease: idx for idx, disease in enumerate(self.disease_classes)}
        self.idx_to_class = {idx: disease for disease, idx in self.class_to_idx.items()}
        
        print(f"Found {len(self.disease_classes)} disease classes:")
        for disease, idx in self.class_to_idx.items():
            print(f"  {idx}: {disease}")
        
        # Collect all image paths with labels
        self.image_paths = []
        self.labels = []
        
        for fruit_folder in self.images_dir.iterdir():
            if not fruit_folder.is_dir():
                continue
            
            for disease_folder in fruit_folder.iterdir():
                if not disease_folder.is_dir():
                    continue
                
                disease_name = disease_folder.name
                if disease_name not in self.class_to_idx:
                    continue
                
                label = self.class_to_idx[disease_name]
                
                # Find all images in this disease folder
                for img_path in disease_folder.rglob('*'):
                    if img_path.suffix.lower() in ['.jpg', '.jpeg', '.png']:
                        self.image_paths.append(img_path)
                        self.labels.append(label)
        
        print(f"\nTotal images found: {len(self.image_paths)}")
        print(f"Distribution:")
        label_counts = defaultdict(int)
        for label in self.labels:
            label_counts[self.idx_to_class[label]] += 1
        for disease in self.disease_classes:
            count = label_counts.get(disease, 0)
            print(f"  {disease:40s}: {count:5d}")
    
    def __len__(self):
        return len(self.image_paths)
    
    def __getitem__(self, idx):
        from PIL import Image
        
        img_path = self.image_paths[idx]
        label = self.labels[idx]
        
        try:
            image = Image.open(img_path).convert('RGB')
        except Exception as e:
            print(f"Error loading {img_path}: {e}")
            # Return a blank image if loading fails
            image = Image.new('RGB', (224, 224))
        
        if self.transform:
            image = self.transform(image)
        
        return image, label

# ============================================================================
# MODEL
# ============================================================================

def create_model(num_classes):
    """Create ResNet50 classifier"""
    model = models.resnet50(pretrained=True)
    
    # Replace final layer for disease classification
    num_ftrs = model.fc.in_features
    model.fc = nn.Linear(num_ftrs, num_classes)
    
    return model

# ============================================================================
# TRAINING
# ============================================================================

def train_epoch(model, dataloader, optimizer, criterion, device):
    """Train for one epoch"""
    model.train()
    total_loss = 0
    correct = 0
    total = 0
    
    for images, labels in tqdm(dataloader, desc="Training"):
        images = images.to(device)
        labels = labels.to(device)
        
        # Forward
        optimizer.zero_grad()
        outputs = model(images)
        loss = criterion(outputs, labels)
        
        # Backward
        loss.backward()
        optimizer.step()
        
        # Metrics
        total_loss += loss.item()
        _, predicted = torch.max(outputs.data, 1)
        total += labels.size(0)
        correct += (predicted == labels).sum().item()
    
    avg_loss = total_loss / len(dataloader)
    accuracy = 100 * correct / total
    
    return avg_loss, accuracy

def validate(model, dataloader, criterion, device):
    """Validate model"""
    model.eval()
    total_loss = 0
    correct = 0
    total = 0
    
    with torch.no_grad():
        for images, labels in tqdm(dataloader, desc="Validating"):
            images = images.to(device)
            labels = labels.to(device)
            
            outputs = model(images)
            loss = criterion(outputs, labels)
            
            total_loss += loss.item()
            _, predicted = torch.max(outputs.data, 1)
            total += labels.size(0)
            correct += (predicted == labels).sum().item()
    
    avg_loss = total_loss / len(dataloader)
    accuracy = 100 * correct / total
    
    return avg_loss, accuracy

def main():
    print("🚀 Disease Classifier Training")
    print("=" * 60)
    
    # Check data
    if not IMAGES_DIR.exists():
        print(f"❌ Error: {IMAGES_DIR} not found")
        print("Please organize your images as:")
        print("  data/images/APPLE/Blotch_Apple/")
        print("  data/images/GUAVA/Anthracnose_Guava/")
        print("  etc.")
        return
    
    # Create dataset
    print(f"📂 Loading dataset from {IMAGES_DIR}...")
    train_transform, val_transform = get_transforms()
    
    dataset = FruitDiseaseDataset(IMAGES_DIR, transform=train_transform)
    num_classes = len(dataset.disease_classes)
    
    # Split train/val (80/20)
    train_size = int(0.8 * len(dataset))
    val_size = len(dataset) - train_size
    
    from torch.utils.data import random_split
    train_dataset, val_dataset = random_split(dataset, [train_size, val_size])
    
    # Apply different transforms to val
    val_dataset.dataset.transform = val_transform
    
    train_loader = DataLoader(train_dataset, batch_size=BATCH_SIZE, shuffle=True, num_workers=0)
    val_loader = DataLoader(val_dataset, batch_size=BATCH_SIZE, shuffle=False, num_workers=0)
    
    print(f"Train samples: {len(train_dataset)}")
    print(f"Val samples: {len(val_dataset)}")
    
    # Create model
    print(f"\n🧠 Creating ResNet50 classifier for {num_classes} diseases...")
    model = create_model(num_classes).to(DEVICE)
    
    # Loss & Optimizer
    criterion = nn.CrossEntropyLoss()
    optimizer = optim.Adam(model.parameters(), lr=LEARNING_RATE, weight_decay=WEIGHT_DECAY)
    scheduler = optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=EPOCHS)
    
    # Training loop
    print(f"\n📚 Starting training for {EPOCHS} epochs...")
    print("=" * 60)
    
    best_val_acc = 0
    
    for epoch in range(EPOCHS):
        train_loss, train_acc = train_epoch(model, train_loader, optimizer, criterion, DEVICE)
        val_loss, val_acc = validate(model, val_loader, criterion, DEVICE)
        scheduler.step()
        
        print(f"\nEpoch {epoch+1}/{EPOCHS}")
        print(f"  Train Loss: {train_loss:.4f} | Train Acc: {train_acc:.2f}%")
        print(f"  Val Loss:   {val_loss:.4f} | Val Acc:   {val_acc:.2f}%")
        
        # Save best model
        if val_acc > best_val_acc:
            best_val_acc = val_acc
            
            # Save as fruit_model.pth
            torch.save({
                'model_state_dict': model.state_dict(),
                'class_to_idx': dataset.class_to_idx,
                'idx_to_class': dataset.idx_to_class,
                'epoch': epoch,
                'train_loss': train_loss,
                'train_acc': train_acc,
                'val_loss': val_loss,
                'val_acc': val_acc
            }, SAVE_PATH)
            print(f"  ✓ Saved best model (Val Acc: {val_acc:.2f}%)")
    
    print("\n" + "=" * 60)
    print(f"✅ Training complete! Model saved to: {SAVE_PATH}")
    print(f"Final Val Loss: {val_loss:.4f}")
    print(f"Final Val Accuracy: {val_acc:.2f}%")
    
    # Print class mapping for reference
    print(f"\n📋 Disease Classes (for API):")
    for idx, disease in sorted(dataset.idx_to_class.items()):
        print(f"   {idx}: {disease}")

if __name__ == '__main__':
    main()
