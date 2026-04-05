"""
Helper script to select top N images based on auto-generated masks.
Run this after auto_mask_generator.py to filter down to best candidates.
"""

import json
import shutil
from pathlib import Path
import argparse

def select_best_masks(
    report_file='mask_report.json',
    images_dir='data/images',
    masks_dir='data/masks',
    output_dir='data/images_selected',
    min_disease_pct=25,
    max_disease_pct=70,
    top_n=100
):
    """
    Select best N masks based on disease percentage.
    
    Args:
        report_file: JSON report from auto_mask_generator
        images_dir: Directory with original images
        masks_dir: Directory with generated masks
        output_dir: Where to copy selected images + masks
        min_disease_pct: Minimum disease % to include (0-100)
        max_disease_pct: Maximum disease % (above this is too diseased)
        top_n: How many to select
    """
    
    # Load report
    print(f"📂 Loading report from {report_file}...")
    with open(report_file) as f:
        report = json.load(f)
    
    results = report['results']
    successful = [r for r in results if r['status'] == 'SUCCESS']
    
    print(f"✓ Found {len(successful)} successful masks")
    
    # Filter by disease percentage
    filtered = [
        r for r in successful
        if min_disease_pct <= r['disease_percentage'] <= max_disease_pct
    ]
    
    print(f"✓ Filtered to {len(filtered)} with {min_disease_pct}-{max_disease_pct}% disease")
    
    # Sort by confidence (highest first) and take top N
    filtered_sorted = sorted(filtered, key=lambda x: x['confidence'], reverse=True)
    selected = filtered_sorted[:top_n]
    
    print(f"✓ Selected top {len(selected)} candidates")
    
    # Create output directories
    output_images = Path(output_dir) / 'images'
    output_masks = Path(output_dir) / 'masks'
    output_images.mkdir(parents=True, exist_ok=True)
    output_masks.mkdir(parents=True, exist_ok=True)
    
    # Copy files
    print("\n📋 Copying selected images and masks...")
    
    already_exists = 0
    copied = 0
    failed = []
    
    for i, result in enumerate(selected, 1):
        image_name = result['filename']
        mask_name = result['mask_filename']
        
        # Find image file (handle different extensions)
        image_path = None
        for candidate in Path(images_dir).rglob(Path(image_name).stem + '*'):
            if candidate.suffix.lower() in {'.jpg', '.jpeg', '.png', '.bmp', '.tiff'}:
                image_path = candidate
                break
        
        mask_name = Path(image_name).stem + '.png'
        mask_path = Path(masks_dir) / mask_name
        
        if image_path is None or not mask_path.exists():
            failed.append(image_name)
            continue
        
        # Copy with overwrite check
        output_img = output_images / image_path.name
        output_msk = output_masks / mask_name
        
        if output_img.exists() and output_msk.exists():
            already_exists += 1
            continue
        
        try:
            shutil.copy2(image_path, output_img)
            shutil.copy2(mask_path, output_msk)
            copied += 1
            
            if i % 20 == 0:
                print(f"  Progress: {i}/{len(selected)}")
        except Exception as e:
            failed.append(f"{image_name} (error: {str(e)})")
    
    # Summary
    print("\n" + "="*60)
    print("✅ SELECTION COMPLETE")
    print("="*60)
    print(f"✓ Copied: {copied} image+mask pairs")
    print(f"⚠ Already existed: {already_exists}")
    print(f"✗ Failed: {len(failed)}")
    print(f"\n📂 Selected data saved to: {Path(output_dir).absolute()}")
    
    # Info to move files
    print("\n" + "="*60)
    print("📋 NEXT STEP: Move to training directory")
    print("="*60)
    print(f"\nFrom: {Path(output_dir).absolute()}")
    print(f"To:   backend/data/")
    
    print("\nWindows (PowerShell):")
    print(f"  Copy-Item '{output_images}\\*' 'data\\images\\ -Force")
    print(f"  Copy-Item '{output_masks}\\*' 'data\\masks\\ -Force")
    
    print("\nMacOS/Linux:")
    print(f"  cp -r {output_images}/* data/images/")
    print(f"  cp -r {output_masks}/* data/masks/")
    
    return selected


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Select best masks after auto-generation')
    parser.add_argument('--report', default='mask_report.json', help='Report JSON file')
    parser.add_argument('--images-dir', default='data/images', help='Images directory')
    parser.add_argument('--masks-dir', default='data/masks', help='Masks directory')
    parser.add_argument('--output-dir', default='data/images_selected', help='Output directory')
    parser.add_argument('--min-disease', type=int, default=25, help='Min disease % (default 25)')
    parser.add_argument('--max-disease', type=int, default=70, help='Max disease % (default 70)')
    parser.add_argument('--top', type=int, default=100, help='Select top N (default 100)')
    
    args = parser.parse_args()
    
    selected = select_best_masks(
        report_file=args.report,
        images_dir=args.images_dir,
        masks_dir=args.masks_dir,
        output_dir=args.output_dir,
        min_disease_pct=args.min_disease,
        max_disease_pct=args.max_disease,
        top_n=args.top
    )
