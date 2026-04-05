"""
🚀 AUTO MASK GENERATOR
Automatically detects and creates binary masks for fruit disease images.
Time: ~2-5 minutes to process all images!
"""

import cv2
import numpy as np
import os
from pathlib import Path
import json
from tqdm import tqdm

class AutoMaskGenerator:
    def __init__(self, images_dir='images', masks_dir='masks', output_report='mask_report.json'):
        """
        Initialize the mask generator.
        
        Args:
            images_dir: Directory containing source images
            masks_dir: Directory where masks will be saved
            output_report: JSON report with scoring
        """
        self.images_dir = Path(images_dir)
        self.masks_dir = Path(masks_dir)
        self.output_report = output_report
        
        # Create masks directory if it doesn't exist
        self.masks_dir.mkdir(parents=True, exist_ok=True)
        
        # Disease detection thresholds (adjustable)
        self.hsv_lower_disease = np.array([0, 0, 0])      # Dark areas
        self.hsv_upper_disease = np.array([180, 255, 100]) # Low brightness = diseased
        
        self.results = []
        
    def detect_disease_area(self, image):
        """
        Detect disease areas using simple brightness analysis.
        
        Returns:
            binary_mask: 0=healthy, 255=diseased
            confidence: float 0-1, percentage of image that is diseased
        """
        try:
            # Convert to grayscale
            if len(image.shape) == 3:
                gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
            else:
                gray = image
            
            # Simple threshold: darker areas = disease
            # Healthy fruit is typically bright, diseased is dark
            _, mask = cv2.threshold(gray, 150, 255, cv2.THRESH_BINARY_INV)
            
            # Apply morphological operations
            kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
            mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel, iterations=2)
            mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel, iterations=1)
            
            # Calculate confidence
            total_pixels = mask.size
            disease_pixels = np.count_nonzero(mask)
            confidence = disease_pixels / total_pixels if total_pixels > 0 else 0
            
            return mask, confidence
        except Exception as e:
            return np.zeros(image.shape[:2], dtype=np.uint8), 0.0
    
    def process_image(self, image_path):
        """
        Process a single image and generate mask.
        
        Returns:
            dict with results including confidence score
        """
        try:
            # Read image
            image = cv2.imread(str(image_path))
            if image is None:
                return {
                    'filename': image_path.name,
                    'status': 'ERROR',
                    'message': f'Failed to read image: {image_path}',
                    'confidence': 0
                }
            
            # Generate mask
            mask, confidence = self.detect_disease_area(image)
            
            # Ensure mask is valid
            if mask is None or mask.size == 0:
                return {
                    'filename': image_path.name,
                    'status': 'ERROR',
                    'message': 'Generated mask is empty',
                    'confidence': 0
                }
            
            # Save mask with proper error handling
            mask_path = self.masks_dir / (image_path.stem + '.png')
            success = cv2.imwrite(str(mask_path), mask)
            
            if not success:
                return {
                    'filename': image_path.name,
                    'status': 'ERROR',
                    'message': f'Failed to save mask to {mask_path}',
                    'confidence': 0
                }
            
            return {
                'filename': image_path.name,
                'mask_filename': mask_path.name,
                'status': 'SUCCESS',
                'confidence': float(confidence),
                'disease_percentage': round(float(confidence) * 100, 2),
                'path': str(image_path)
            }
            
        except Exception as e:
            return {
                'filename': image_path.name,
                'status': 'ERROR',
                'message': f'Exception: {str(e)}',
                'confidence': 0
            }
    
    def run(self):
        """
        Process all images in the directory (handles nested structures).
        
        Returns:
            list of results
        """
        print("\n" + "="*60)
        print("🚀 AUTO MASK GENERATOR")
        print("="*60)
        
        # Find all image files (recursively handles nested folders)
        image_extensions = {'.jpg', '.jpeg', '.png', '.bmp', '.tiff'}
        image_files = [f for f in self.images_dir.rglob('*') 
                      if f.suffix.lower() in image_extensions]
        
        if not image_files:
            print(f"❌ No images found in {self.images_dir}")
            print(f"   Please ensure images are in: {self.images_dir.absolute()}")
            print(f"   Supports nested structure like:")
            print(f"     FRUITS_DISEASES_CLASS/APPLE/Blotch_Apple/*.jpg")
            return []
        
        # Organize by folder structure
        folder_stats = {}
        for img_file in image_files:
            parent = img_file.parent.name
            if parent not in folder_stats:
                folder_stats[parent] = 0
            folder_stats[parent] += 1
        
        print(f"📂 Found {len(image_files)} images")
        print(f"📁 Organized in {len(folder_stats)} disease categories:")
        for folder, count in sorted(folder_stats.items()):
            print(f"   • {folder:30s}: {count:4d} images")
        print(f"💾 Masks will be saved to: {self.masks_dir.absolute()}")
        print("\n⏳ Processing... (this is fast!)")
        
        # Process each image
        for image_path in tqdm(image_files, desc="Generating masks"):
            result = self.process_image(image_path)
            self.results.append(result)
        
        # Filter successful results
        successful = [r for r in self.results if r['status'] == 'SUCCESS']
        failed = [r for r in self.results if r['status'] == 'ERROR']
        
        print("\n" + "="*60)
        print("✅ PROCESSING COMPLETE")
        print("="*60)
        print(f"✓ Successfully processed: {len(successful)} images")
        print(f"✗ Failed: {len(failed)} images")
        
        if successful:
            # Sort by confidence (highest disease percentage first)
            successful_sorted = sorted(successful, 
                                      key=lambda x: x['confidence'], 
                                      reverse=True)
            
            print("\n" + "="*60)
            print("📊 TOP 20 BEST CANDIDATES (Highest Disease Percentage)")
            print("="*60)
            for i, result in enumerate(successful_sorted[:20], 1):
                print(f"{i:2d}. {result['filename']:30s} | "
                      f"Disease: {result['disease_percentage']:6.2f}% | "
                      f"✓ Mask created")
            
            # Statistics
            confidences = [r['confidence'] for r in successful]
            print("\n" + "="*60)
            print("📈 STATISTICS")
            print("="*60)
            print(f"Average disease %: {np.mean(confidences)*100:.2f}%")
            print(f"Median disease %:  {np.median(confidences)*100:.2f}%")
            print(f"Range: {min(confidences)*100:.2f}% - {max(confidences)*100:.2f}%")
            
            # Recommend best ones for training
            print("\n" + "="*60)
            print("🎯 RECOMMENDATION FOR TRAINING")
            print("="*60)
            
            # Good candidates: 5-50% disease (not too healthy, not too diseased)
            good = [r for r in successful if 0.05 <= r['confidence'] <= 0.50]
            excellent = [r for r in successful if r['confidence'] > 0.30]  # Clearly diseased
            
            print(f"Excellent candidates (>30% disease): {len(excellent)} images")
            print(f"Good candidates (5-50% disease): {len(good)} images")
            print(f"\n→ SELECT 50-100 of the EXCELLENT candidates for best training")
            print(f"  These already have clear disease areas!")
            
            if excellent:
                print(f"\n   Top 10 Excellent:")
                for i, result in enumerate(excellent[:10], 1):
                    print(f"   {i:2d}. {result['filename']:30s} ({result['disease_percentage']:.1f}%)")
        
        # Save report
        self._save_report(successful, failed)
        
        return successful
    
    def _save_report(self, successful, failed):
        """Save detailed report to JSON file."""
        report = {
            'total_processed': len(self.results),
            'successful': len(successful),
            'failed': len(failed),
            'masks_saved_to': str(self.masks_dir.absolute()),
            'results': successful,
            'failed_images': failed
        }
        
        with open(self.output_report, 'w') as f:
            json.dump(report, f, indent=2)
        
        print(f"\n📄 Full report saved to: {self.output_report}")
    
    def review_masks(self, sample_size=10):
        """
        Display sample masks for manual review.
        Recommended: Review 10-20 masks to verify quality.
        """
        successful = [r for r in self.results if r['status'] == 'SUCCESS']
        if not successful:
            print("No successful masks to review")
            return
        
        # Sort by confidence
        successful_sorted = sorted(successful, key=lambda x: x['confidence'], reverse=True)
        samples = successful_sorted[:sample_size]
        
        print(f"\n🔍 REVIEWING {len(samples)} SAMPLE MASKS")
        print("(Press any key to continue between images, 'q' to quit)")
        
        for result in samples:
            img_path = Path(result['path'])
            mask_path = self.masks_dir / (img_path.stem + '.png')
            
            if not img_path.exists() or not mask_path.exists():
                continue
            
            # Read and display
            image = cv2.imread(str(img_path))
            mask = cv2.imread(str(mask_path), cv2.IMREAD_GRAYSCALE)
            
            # Resize for display
            scale = 512 / max(image.shape)
            image = cv2.resize(image, (int(image.shape[1]*scale), int(image.shape[0]*scale)))
            mask = cv2.resize(mask, (int(mask.shape[1]*scale), int(mask.shape[0]*scale)))
            
            # Create side-by-side display
            display = np.hstack([image, cv2.cvtColor(mask, cv2.COLOR_GRAY2BGR)])
            
            # Add text
            text = f"{img_path.name} | Disease: {result['disease_percentage']:.1f}%"
            cv2.putText(display, text, (20, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)
            
            cv2.imshow("Image | Mask", display)
            key = cv2.waitKey(0)
            if key == ord('q'):
                break
        
        cv2.destroyAllWindows()


def main():
    """Run the auto mask generator."""
    import argparse
    
    parser = argparse.ArgumentParser(description='Auto-generate disease masks for fruit images')
    parser.add_argument('--images-dir', default='images', help='Input images directory')
    parser.add_argument('--masks-dir', default='masks', help='Output masks directory')
    parser.add_argument('--report', default='mask_report.json', help='Output report file')
    parser.add_argument('--review', action='store_true', help='Review sample masks after generation')
    
    args = parser.parse_args()
    
    # Run generator
    generator = AutoMaskGenerator(
        images_dir=args.images_dir,
        masks_dir=args.masks_dir,
        output_report=args.report
    )
    
    results = generator.run()
    
    # Optional: review masks
    if args.review and results:
        generator.review_masks(sample_size=10)


if __name__ == '__main__':
    main()
