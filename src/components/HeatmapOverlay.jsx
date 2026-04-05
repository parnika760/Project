import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function HeatmapOverlay({ imageUrl, heatmapUrl }) {
  const [showHeatmap, setShowHeatmap] = useState(false);

  return (
    <div className="w-full flex flex-col items-center">
      <div className="relative rounded-lg overflow-hidden bg-slate-800 max-w-md shadow-lg">
        <AnimatePresence mode="wait">
          {showHeatmap ? (
            <motion.div
              key="heatmap"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative w-full"
            >
              <img 
                src={heatmapUrl} 
                alt="Heatmap" 
                className="w-full h-auto max-h-96 object-contain" 
              />
            </motion.div>
          ) : (
            <motion.img
              key="image"
              src={imageUrl}
              alt="Original"
              className="w-full h-auto max-h-96 object-contain"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
          )}
        </AnimatePresence>

        {/* Toggle Button */}
        <button
          onClick={() => setShowHeatmap(!showHeatmap)}
          className="absolute top-3 right-3 bg-slate-800 text-white px-3 py-2 rounded-lg hover:bg-slate-700 transition text-xs font-semibold z-10 border border-white"
        >
          {showHeatmap ? 'Original' : 'Disease Map'}
        </button>
      </div>
      <p className="text-xs text-slate-600 mt-2">
        {showHeatmap ? 'Red/Yellow regions show disease location' : 'Click to see disease heatmap'}
      </p>
    </div>
  );
}
