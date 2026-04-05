"""
Smart image selector for organized disease dataset.
Balances images across disease types for better training.
Works with structure like: APPLE/Blotch_Apple/, MANGO/Anthracnose_Mango/, etc.
"""

import json
from pathlib import Path
import shutil
from collections import defaultdict
import argparse

def select_balanced_images(
    report_file='mask_report.json',
    images_dir='data/images',
    masks_dir='data/masks',
    output_dir='data/images_selected',
    total_images=100,
    images_per_disease=None,
    min_disease_pct=25,
    max_disease_pct=70
):
    """
    Intelligently select images, balancing across disease types.
    
    Args:
        report_file: JSON report from auto_mask_generator
        images_dir: Directory with images (can be nested by disease)
        masks_dir: Directory with generated masks
        output_dir: Where to save selected images + masks
        total_images: Total number to select (e.g., 100)
        images_per_disease: Dict mapping disease name to count
                           (auto-calculated if None)
        min_disease_pct: Minimum disease % to include
        max_disease_pct: Maximum disease % to include
    """
    
    # Load report
    print(f"📂 Loading report from {report_file}...")
    with open(report_file) as f:
        report = json.load(f)
    
    results = report['results']
    successful = [r for r in results if r['status'] == 'SUCCESS']
    
    print(f"✓ Found {len(successful)} successful masks")
    
    # Extract disease/fruit type from path
    def get_disease_type(result):
        """Extract disease type from filename or path."""
        filename = result['filename']
        # Try to infer from parent directory
        if 'path' in result:
            parts = Path(result['path']).parts
            if len(parts) >= 2:
                return parts[-2]  # Parent folder
        # Fallback: use filename prefix
        return filename.split('_')[0].upper()
    
    # Organize by disease type
    by_disease = defaultdict(list)
    for r in successful:
        disease = get_disease_type(r)
        
        # Filter by disease percentage
        if min_disease_pct <= r['disease_percentage'] <= max_disease_pct:
            by_disease[disease].append(r)
    
    print(f"\n📊 Images by Disease Type:")
    for disease in sorted(by_disease.keys()):
        count = len(by_disease[disease])
        print(f"   • {disease:25s}: {count:4d} available")
    
    # Calculate distribution
    if images_per_disease is None:
        # Auto-balance: aim for equal images per disease
        num_diseases = len(by_disease)
        images_per_type = total_images // num_diseases
        remainder = total_images % num_diseases
        
        images_per_disease = {}
        for i, disease in enumerate(sorted(by_disease.keys())):
            count = images_per_type + (1 if i < remainder else 0)
            images_per_disease[disease] = min(count, len(by_disease[disease]))
    
    # Select images
    selected = []
    print(f"\n🎯 Selecting Images:")
    
    for disease in sorted(images_per_disease.keys()):
        count_needed = images_per_disease[disease]
        available = by_disease.get(disease, [])
        
        # Sort by confidence (highest first)
        available_sorted = sorted(available, key=lambda x: x['confidence'], reverse=True)
        
        # Take top N
        taken = available_sorted[:count_needed]
        selected.extend(taken)
        
        status = "✓" if len(taken) == count_needed else "⚠"
        print(f"   {status} {disease:25s}: {len(taken):2d}/{count_needed:2d}")
    
    print(f"\n✓ Selected {len(selected)} total images")
    
    # Create output directories
    output_images = Path(output_dir) / 'images'
    output_masks = Path(output_dir) / 'masks'
    output_images.mkdir(parents=True, exist_ok=True)
    output_masks.mkdir(parents=True, exist_ok=True)
    
    # Copy files
    print("\n📋 Copying files...")
    
    copied = 0
    failed = []
    
    for i, result in enumerate(selected, 1):
        image_name = result['filename']
        mask_name = Path(image_name).stem + '.png'
        
        # Find image file
        image_path = None
        for candidate in Path(images_dir).rglob(Path(image_name).stem + '*'):
            if candidate.suffix.lower() in {'.jpg', '.jpeg', '.png', '.bmp', '.tiff'}:
                image_path = candidate
                break
        
        mask_path = Path(masks_dir) / mask_name
        
        if image_path is None or not mask_path.exists():
            failed.append(image_name)
            continue
        
        try:
            output_img = output_images / image_path.name
            output_msk = output_masks / mask_name
            
            shutil.copy2(image_path, output_img)
            shutil.copy2(mask_path, output_msk)
            copied += 1
            
            if i % 25 == 0:
                print(f"  Progress: {i}/{len(selected)}")
        except Exception as e:
            failed.append(f"{image_name} (error: {str(e)})")
    
    # Summary
    print("\n" + "="*60)
    print("✅ SELECTION COMPLETE")
    print("="*60)
    print(f"✓ Copied: {copied} image+mask pairs")
    print(f"✗ Failed: {len(failed)}")
    
    print(f"\n📂 Selected data saved to: {Path(output_dir).absolute()}")
    print("\n" + "="*60)
    print("📋 NEXT STEP: Move to training directory")
    print("="*60)
    
    print(f"\nWindows (PowerShell):")
    print(f"  Copy-Item '{output_images}\\*' 'data\\images\\ -Force")
    print(f"  Copy-Item '{output_masks}\\*' 'data\\masks\\ -Force")
    
    print(f"\nMacOS/Linux:")
    print(f"  cp -r {output_images}/* data/images/")
    print(f"  cp -r {output_masks}/* data/masks/")
    
    return selected


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Select balanced images by disease type')
    parser.add_argument('--report', default='mask_report.json', help='Report JSON file')
    parser.add_argument('--images-dir', default='data/images', help='Images directory')
    parser.add_argument('--masks-dir', default='data/masks', help='Masks directory')
    parser.add_argument('--output-dir', default='data/images_selected', help='Output directory')
    parser.add_argument('--total', type=int, default=100, help='Total images to select')
    parser.add_argument('--min-disease', type=int, default=25, help='Min disease %')
    parser.add_argument('--max-disease', type=int, default=70, help='Max disease %')
    
    args = parser.parse_args()
    
    selected = select_balanced_images(
        report_file=args.report,
        images_dir=args.images_dir,
        masks_dir=args.masks_dir,
        output_dir=args.output_dir,
        total_images=args.total,
        min_disease_pct=args.min_disease,
        max_disease_pct=args.max_disease
    )
