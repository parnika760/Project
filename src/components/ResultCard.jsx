import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import HeatmapOverlay from './HeatmapOverlay';

const SEVERITY_COLORS = {
  'Early': 'bg-green-100 text-green-800',
  'Moderate': 'bg-yellow-100 text-yellow-800',
  'Severe': 'bg-red-100 text-red-800'
};

const SEVERITY_RING_COLORS = {
  'Early': 'text-green-500',
  'Moderate': 'text-yellow-500',
  'Severe': 'text-red-500'
};

export default function ResultCard({ fruit, disease, confidence, severity, multiLabels = [], imageBase64, heatmapBase64 }) {
  const { t } = useTranslation();
  const [animatedConfidence, setAnimatedConfidence] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setAnimatedConfidence(prev => {
        const target = confidence || 0;
        if (prev >= target * 100) {
          clearInterval(interval);
          return target * 100;
        }
        return prev + target;
      });
    }, 20);

    return () => clearInterval(interval);
  }, [confidence]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="bg-white p-6 rounded-lg card-shadow h-full flex flex-col justify-between"
    >
      {/* Header */}
      <div className="flex justify-between items-start mb-6">
        <div>
          <span className="inline-block bg-slate-800 text-white px-4 py-2 rounded-full text-xs font-bold mb-4">
            {t('results.title')}
          </span>
          <h2 className="text-3xl font-bold text-slate-800 mb-2">{fruit}</h2>
          <p className="text-lg italic font-semibold text-slate-600">
            {t('results.condition')}: {disease}
          </p>
        </div>
        {/* <div className="text-4xl">ℹ</div> */}
      </div>

      {/* Severity Badge */}
      {severity && (
        <div className="mb-4">
          <span className={`px-3 py-1 rounded-full text-sm font-semibold ${SEVERITY_COLORS[severity] || 'bg-gray-100'}`}>
            {severity} Stage
          </span>
        </div>
      )}

      {/* Multi-label Diseases */}
      {multiLabels && multiLabels.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {multiLabels.map((label, idx) => (
            <div key={idx} className="bg-red-50 border border-red-200 px-3 py-1 rounded-full text-xs">
              <span className="font-semibold text-red-800">{label.name}</span>
              <span className="text-red-600 ml-2">{(label.confidence * 100).toFixed(1)}%</span>
            </div>
          ))}
        </div>
      )}

      {/* Confidence Progress Bar */}
      <div className="mt-auto">
        <div className="flex justify-between mb-2">
          <span className="text-sm font-semibold text-slate-800">
            {t('results.confidence')}
          </span>
          <span className="text-sm font-bold text-slate-800">
            {animatedConfidence.toFixed(2)}%
          </span>
        </div>
        <motion.div
          className="w-full bg-slate-300 rounded-full h-3 overflow-hidden"
          initial={{ width: 0 }}
          animate={{ width: '100%' }}
          transition={{ duration: 0.5 }}
        >
          <motion.div
            className="bg-gradient-to-r from-slate-600 to-slate-800 h-full"
            initial={{ width: 0 }}
            animate={{ width: `${animatedConfidence}%` }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
          />
        </motion.div>
      </div>

      {/* Heatmap Section */}
      {heatmapBase64 && imageBase64 && (
        <motion.div
          className="mt-6 pt-6 border-t border-slate-200"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <h3 className="text-sm font-bold text-slate-800 mb-3">
            🔍 Disease Heatmap (U-Net 82.5% IoU)
          </h3>
          <HeatmapOverlay 
            imageUrl={`data:image/png;base64,${imageBase64}`}
            heatmapUrl={`data:image/png;base64,${heatmapBase64}`}
          />
        </motion.div>
      )}
    </motion.div>
  );
}
