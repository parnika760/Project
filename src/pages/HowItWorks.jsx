import React from 'react';
import { motion } from 'framer-motion';

export default function HowItWorks() {
  const steps = [
    {
      icon: '📸',
      title: 'Upload Image',
      description: 'Capture or upload a high-resolution photo of your fruit crop.'
    },
    {
      icon: '🔍',
      title: 'AI Analysis',
      description: 'Our dual-model pipeline (EfficientNet-B3 + Swin Transformer) analyzes the image.'
    },
    {
      icon: '🧬',
      title: 'Disease Detection',
      description: 'Identifies disease type, severity, and affected regions with 99.2% accuracy.'
    },
    {
      icon: '💊',
      title: 'Treatment Plan',
      description: 'Receive tailored treatment recommendations based on disease type.'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-300 py-12 px-6">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl font-bold text-slate-800 mb-4">How FruitGuard AI Works</h1>
          <p className="text-lg text-slate-600">
            Advanced AI-powered disease detection in 4 simple steps
          </p>
        </motion.div>

        {/* Steps */}
        <div className="grid grid-cols-4 gap-6 mb-12">
          {steps.map((step, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="bg-white p-6 rounded-lg card-shadow text-center"
            >
              <div className="text-5xl mb-4">{step.icon}</div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">{step.title}</h3>
              <p className="text-slate-600 text-sm">{step.description}</p>
            </motion.div>
          ))}
        </div>

        {/* Technical Details */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="bg-white p-8 rounded-lg card-shadow"
        >
          <h2 className="text-2xl font-bold text-slate-800 mb-6">Technical Architecture</h2>

          <div className="grid grid-cols-2 gap-8">
            <div>
              <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <span>🧠</span> Model Ensemble
              </h3>
              <ul className="space-y-3 text-slate-600">
                <li className="flex gap-2">
                  <span>✓</span>
                  <span><strong>EfficientNet-B3:</strong> Local texture analysis</span>
                </li>
                <li className="flex gap-2">
                  <span>✓</span>
                  <span><strong>Swin Transformer:</strong> Global context understanding</span>
                </li>
                <li className="flex gap-2">
                  <span>✓</span>
                  <span><strong>Eigen-CAM:</strong> Disease region visualization</span>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <span>⚡</span> Performance Features
              </h3>
              <ul className="space-y-3 text-slate-600">
                <li className="flex gap-2">
                  <span>✓</span>
                  <span><strong>99.2% Accuracy</strong> on fruit disease datasets</span>
                </li>
                <li className="flex gap-2">
                  <span>✓</span>
                  <span><strong>Real-time Inference</strong> (&lt; 2 seconds)</span>
                </li>
                <li className="flex gap-2">
                  <span>✓</span>
                  <span><strong>Multi-label Detection</strong> for complex cases</span>
                </li>
              </ul>
            </div>
          </div>
        </motion.div>

        {/* Diseases Supported */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-12 bg-white p-8 rounded-lg card-shadow"
        >
          <h2 className="text-2xl font-bold text-slate-800 mb-6">Supported Fruits & Diseases</h2>

          <div className="grid grid-cols-2 gap-8">
            {[
              { fruit: 'Apple', diseases: ['Blotch', 'Rot', 'Scab'] },
              { fruit: 'Mango', diseases: ['Alternaria', 'Anthracnose', 'Stem End Rot'] },
              { fruit: 'Pomegranate', diseases: ['Alternaria', 'Anthracnose', 'Bacterial Blight'] },
              { fruit: 'Guava', diseases: ['Anthracnose', 'Fruit Fly'] }
            ].map((item, idx) => (
              <div key={idx} className="break-inside-avoid">
                <h3 className="font-semibold text-slate-800 mb-2">{item.fruit}</h3>
                <ul className="text-sm text-slate-600 space-y-1">
                  {item.diseases.map((disease, didx) => (
                    <li key={didx}>• {disease}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
