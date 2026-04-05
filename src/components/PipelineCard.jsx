import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';

export default function PipelineCard({ steps, latency = 0 }) {
  const { t } = useTranslation();
  const [displayedSteps, setDisplayedSteps] = useState([]);

  useEffect(() => {
    setDisplayedSteps(steps);
  }, [steps]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="bg-slate-800 text-white p-6 rounded-lg card-shadow h-full"
    >
      <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
        <span className="text-2xl">⚙️</span>
        {t('pipeline.title')}
      </h3>

      <div className="space-y-3 mb-6 monospace">
        {displayedSteps.map((step, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
            className="flex items-start gap-2"
          >
            <span className="text-green-400 mt-1">
              {step.done ? '✓' : '…'}
            </span>
            <span className={step.done ? 'text-gray-300' : 'text-white'}>
              {step.text}
              {!step.done && <span className="animate-pulse">█</span>}
            </span>
            {step.done && <span className="text-green-400 ml-2">Done.</span>}
          </motion.div>
        ))}
      </div>

      <div className="border-t border-slate-700 pt-4 mt-6 flex justify-between text-sm text-gray-400">
        <span>{t('pipeline.device')}: CPU</span>
        <span>{t('pipeline.latency')}: {latency}ms</span>
      </div>
    </motion.div>
  );
}
