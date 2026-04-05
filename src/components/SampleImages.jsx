import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';

const SAMPLE_IMAGES = [
  {
    id: 1,
    name: 'Healthy Apple',
    path: '/HealthyApple.jpg',
    color: 'bg-red-100'
  },
  {
    id: 2,
    name: 'Rot Apple',
    path: '/ScabApple.jpg',
    color: 'bg-yellow-100'
  },
  {
    id: 3,
    name: 'Fruitfly Guava',
    path: '/AnthrGua.png',
    color: 'bg-orange-100'
  },
  {
    id: 4,
    name: 'Pomegranate (Diseased)',
    path: '/pomo.jpg',
    color: 'bg-purple-100'
  }
];

export default function SampleImages({ onSampleSelected, selectedId }) {
  const { t } = useTranslation();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="mt-12 w-full"
    >
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-bold text-slate-800">{t('sampleImages.label')}</h3>
        <p className="text-slate-600">{t('sampleImages.description')}</p>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {SAMPLE_IMAGES.map((item, idx) => (
          <motion.div
            key={item.id}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onSampleSelected(item)}
            className={`cursor-pointer rounded-2xl overflow-hidden card-hover relative group ${
              selectedId === item.id ? 'ring-4 ring-slate-800' : ''
            }`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
          >
            <img
              src={item.path}
              alt={item.name}
              className="h-40 w-full object-cover"
              onError={(e) => {
                // If image doesn't exist, show placeholder
                e.target.style.display = 'none';
              }}
            />
            <div className={`${item.color} h-40 flex items-center justify-center relative hidden`}>
              <span className="text-4xl">📷</span>
            </div>
            <div className="absolute bottom-2 left-2 bg-slate-800 text-white px-3 py-1 rounded-full text-xs font-semibold">
              {item.name}
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
