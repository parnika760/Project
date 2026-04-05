import { useState } from 'react';
import { predictDisease } from '../utils/api';

export const usePredict = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [results, setResults] = useState(null);
  const [pipelineSteps, setPipelineSteps] = useState([]);

  const predict = async (imageFile) => {
    setLoading(true);
    setError(null);
    setPipelineSteps([]);
    
    // Simulate pipeline steps for animation
    const steps = [
      'Preparing Image [1, 3, 224, 224]...',
      'Local Texture Extraction (EfficientNet-B3)...',
      'Global Contextual Mapping (Swin Transformer)...'
    ];

    try {
      // Animate pipeline steps
      for (let i = 0; i < steps.length; i++) {
        await new Promise(resolve => setTimeout(resolve, 600));
        setPipelineSteps(prev => [...prev, { text: steps[i], done: false }]);
        
        await new Promise(resolve => setTimeout(resolve, 200));
        setPipelineSteps(prev => [
          ...prev.slice(0, -1),
          { text: steps[i], done: true }
        ]);
      }

      // Call API
      const response = await predictDisease(imageFile);
      setResults(response);
      return response;
    } catch (err) {
      setError(err.message || 'Prediction failed');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setResults(null);
    setError(null);
    setPipelineSteps([]);
  };

  return { predict, loading, error, results, pipelineSteps, reset };
};
