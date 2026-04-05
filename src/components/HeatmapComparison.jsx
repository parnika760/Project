import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function HeatmapComparison({ stage1Data, stage2Data, stage3Data }) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedComparison, setSelectedComparison] = useState('1-2');

  const getComparisonData = () => {
    if (selectedComparison === '1-2') {
      return { 
        stage1: stage1Data, 
        stage2: stage2Data,
        improvement: stage2Data?.improvement_score || 0,
        label: 'Stage 1 → 2 Comparison'
      };
    } else {
      return { 
        stage1: stage2Data, 
        stage2: stage3Data,
        improvement: stage3Data?.improvement_score || 0,
        label: 'Stage 2 → 3 Comparison'
      };
    }
  };

  const comparison = getComparisonData();

  if (!comparison.stage1 || !comparison.stage2) {
    return null;
  }

  return (
    <>
      {/* Toggle Button */}
      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="bg-slate-800 hover:bg-slate-700 text-white font-semibold py-2 px-4 rounded-lg transition flex items-center gap-2"
      >
        🔍 Compare Heatmaps
      </motion.button>

      {/* Modal */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setIsOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              onClick={e => e.stopPropagation()}
              className="bg-white rounded-lg shadow-2xl max-w-4xl w-full max-h-96 overflow-auto"
            >
              {/* Header */}
              <div className="bg-slate-800 text-white p-6 flex justify-between items-center">
                <div>
                  <h3 className="text-xl font-bold">{comparison.label}</h3>
                  <p className="text-sm text-gray-300 mt-1">
                    Improvement: <span className="font-bold text-green-400">+{Math.round(comparison.improvement)}%</span>
                  </p>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-2xl hover:text-gray-300 transition"
                >
                  ✕
                </button>
              </div>

              {/* Comparison Tabs */}
              <div className="border-b border-slate-200 p-4 flex gap-2">
                <button
                  onClick={() => setSelectedComparison('1-2')}
                  className={`px-4 py-2 rounded-lg font-semibold transition ${
                    selectedComparison === '1-2'
                      ? 'bg-slate-800 text-white'
                      : 'bg-gray-100 text-slate-800 hover:bg-gray-200'
                  }`}
                >
                  Stage 1 → 2
                </button>
                {stage3Data && (
                  <button
                    onClick={() => setSelectedComparison('2-3')}
                    className={`px-4 py-2 rounded-lg font-semibold transition ${
                      selectedComparison === '2-3'
                        ? 'bg-slate-800 text-white'
                        : 'bg-gray-100 text-slate-800 hover:bg-gray-200'
                    }`}
                  >
                    Stage 2 → 3
                  </button>
                )}
              </div>

              {/* Heatmap Comparison */}
              <div className="p-6">
                <div className="grid grid-cols-2 gap-6 mb-6">
                  {/* Stage 1 Heatmap */}
                  <div className="text-center">
                    <h4 className="font-bold text-slate-800 mb-3">
                      {selectedComparison === '1-2' ? 'Before Treatment' : 'Week 1'}
                    </h4>
                    {comparison.stage1?.heatmap_stage1_base64 || comparison.stage1?.image_base64 ? (
                      <img
                        src={comparison.stage1?.heatmap_stage1_base64 || comparison.stage1?.image_base64}
                        alt="Stage 1"
                        className="w-full rounded-lg shadow-md"
                      />
                    ) : (
                      <div className="bg-gray-100 rounded-lg p-8 flex items-center justify-center h-40">
                        <p className="text-gray-500">No image available</p>
                      </div>
                    )}
                    <p className="text-sm text-slate-600 mt-2">
                      Red area: {Math.round(comparison.stage1?.red_area_percentage_stage1 || 0)}%
                    </p>
                  </div>

                  {/* Stage 2 Heatmap */}
                  <div className="text-center">
                    <h4 className="font-bold text-slate-800 mb-3">
                      {selectedComparison === '1-2' ? 'After Treatment' : 'Week 2'}
                    </h4>
                    {comparison.stage2?.heatmap_stage2_base64 || comparison.stage2?.image_base64 ? (
                      <img
                        src={comparison.stage2?.heatmap_stage2_base64 || comparison.stage2?.image_base64}
                        alt="Stage 2"
                        className="w-full rounded-lg shadow-md"
                      />
                    ) : (
                      <div className="bg-gray-100 rounded-lg p-8 flex items-center justify-center h-40">
                        <p className="text-gray-500">No image available</p>
                      </div>
                    )}
                    <p className="text-sm text-slate-600 mt-2">
                      Red area: {Math.round(comparison.stage2?.red_area_percentage_stage2 || 0)}%
                    </p>
                  </div>
                </div>

                {/* Improvement Arrow and Legend */}
                <div className="bg-gradient-to-r from-red-50 to-green-50 rounded-lg p-4 text-center">
                  <p className="text-center text-lg">
                    <span className="text-red-600 font-bold">
                      {Math.round(comparison.stage1?.red_area_percentage_stage1 || 0)}%
                    </span>
                    <span className="mx-4 text-2xl">↓</span>
                    <span className="text-green-600 font-bold">
                      {Math.round(comparison.stage2?.red_area_percentage_stage2 || 0)}%
                    </span>
                  </p>
                  <p className="text-sm text-slate-600 mt-2 font-semibold">
                    {Math.round(comparison.improvement)}% reduction in affected area
                  </p>
                </div>

                {/* Color Legend */}
                <div className="mt-6 flex justify-center gap-6 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-4 bg-red-600 rounded"></span>
                    <span className="text-sm text-slate-600">Severely Affected</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-4 bg-yellow-400 rounded"></span>
                    <span className="text-sm text-slate-600">Moderately Affected</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-4 bg-green-400 rounded"></span>
                    <span className="text-sm text-slate-600">Healthy</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
