"""
Inspect the fruit_model.pth to see its structure
"""

import torch
import os

model_path = os.path.join(os.path.dirname(__file__), '..', 'fruit_model.pth')

print(f"Inspecting: {model_path}")
print(f"File size: {os.path.getsize(model_path) / (1024**2):.1f} MB")

# Load the state dict
state_dict = torch.load(model_path, map_location='cpu')

if isinstance(state_dict, dict):
    if 'state_dict' in state_dict:
        # Checkpoint format
        actual_state = state_dict['state_dict']
        print(f"\n📦 Found checkpoint with 'state_dict' key")
        print(f"Other keys in checkpoint: {[k for k in state_dict.keys() if k != 'state_dict']}")
    else:
        actual_state = state_dict
        print(f"\n📦 Direct state dict format")
    
    print(f"\nTotal parameters in state dict: {len(actual_state)}")
    print("\n🔍 First 20 keys:")
    for i, key in enumerate(list(actual_state.keys())[:20]):
        print(f"  {i+1}. {key}: shape {actual_state[key].shape}")
    
    # Check for model type
    if any('efficientnet' in k.lower() for k in actual_state.keys()):
        print("\n✓ Contains EfficientNet layers")
    if any('swin' in k.lower() for k in actual_state.keys()):
        print("✓ Contains Swin Transformer layers")
    
    print(f"\nTotal unique module prefixes: {len(set(k.split('.')[0] for k in actual_state.keys()))}")
else:
    print(f"📦 Loaded as {type(state_dict).__name__} instead of dict")
    if hasattr(state_dict, '__dict__'):
        print(f"   Attributes: {state_dict.__dict__.keys()}")
