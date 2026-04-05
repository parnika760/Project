import React, { useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { apiClient } from '../utils/api';
import TrackReportDownloader from './TrackReportDownloader';
import HeatmapComparison from './HeatmapComparison';

export default function StageModal({ session, isOpen, onClose, onUpdateStage }) {
  const fileInputRefs = [useRef(null), useRef(null), useRef(null)];
  const [isLoading, setIsLoading] = React.useState(false);

  const handleImageUpload = async (stageNumber, file) => {
    if (!file) return;

    setIsLoading(true);
    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64 = e.target.result;

      try {
        // If this is stage 2 or 3, compare with previous stage
        if (stageNumber > 1) {
          const prevStage = session.stages[stageNumber - 2];
          if (prevStage?.image_base64) {
            const response = await apiClient.post('/api/compare', {
              stage1_image: prevStage.image_base64,
              stage2_image: base64
            });

            onUpdateStage(stageNumber, {
              image_base64: base64,
              date: new Date().toISOString().split('T')[0],
              ...response.data
            });
          }
        } else {
          // Stage 1 - just save the image
          onUpdateStage(stageNumber, {
            image_base64: base64,
            date: new Date().toISOString().split('T')[0]
          });
        }
      } catch (error) {
        console.error('Error processing image:', error);
        alert('Failed to process image. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const getFruitEmoji = (fruit) => {
    const emojis = {
      'Apple': '🍎',
      'Mango': '🥭',
      'Pomegranate': '🍇',
      'Guava': '🍌'
    };
    return emojis[fruit] || '🍎';
  };

  const renderStageColumn = (stage, stageNumber) => {
    const stageLabels = ['Initial Scan', 'After 7 Days', 'After 14 Days', 'Overall Result'];

    return (
      <div key={stageNumber} className="border-2 border-slate-200 rounded-lg p-4 bg-slate-50">
        {/* Stage Header */}
        <div className="flex items-center gap-2 mb-3">
          <div className="w-6 h-6 bg-slate-800 text-white rounded-full flex items-center justify-center text-sm font-bold">
            {stageNumber}
          </div>
          <h4 className="font-bold text-slate-800 text-sm">{stageLabels[stageNumber - 1]}</h4>
        </div>

        {/* Content */}
        {stageNumber === 4 ? (
          // Overall Result Column
          <div className="space-y-3">
            <div className="bg-white rounded-lg p-3">
              <p className="text-2xl font-bold text-center text-slate-800">{session.final_verdict}</p>
            </div>
            <div className="bg-white rounded-lg p-3">
              <p className="text-xs font-semibold text-slate-700 mb-2">Total Recovery</p>
              <div className="w-full bg-gray-200 rounded-full h-2 mb-1">
                <div
                  className="bg-green-500 h-2 rounded-full"
                  style={{ width: `${Math.min(session.overall_recovery, 100)}%` }}
                />
              </div>
              <p className="text-lg font-bold text-slate-800 text-center">{session.overall_recovery}%</p>
            </div>
            {session.stages[1]?.improvement_score !== null && (
              <div className="bg-white rounded-lg p-3">
                <p className="text-xs font-semibold text-slate-700">Stage 1→2: +{Math.round(session.stages[1].improvement_score)}%</p>
                {session.stages[2]?.improvement_score !== null && (
                  <p className="text-xs font-semibold text-slate-700 mt-1">Stage 2→3: +{Math.round(session.stages[2].improvement_score)}%</p>
                )}
              </div>
            )}
          </div>
        ) : (
          // Image Upload/Display Stages
          <div className="space-y-2">
            {/* Date */}
            <p className="text-xs text-slate-500">
              {stageNumber === 1 && `Started: ${new Date(session.startDate).toLocaleDateString()}`}
              {stageNumber === 2 && `+7 days`}
              {stageNumber === 3 && `+14 days`}
            </p>

            {/* Image or Upload Box */}
            {stage.image_base64 ? (
              <img
                src={stage.heatmap_stage1_base64 || stage.heatmap_stage2_base64 || stage.image_base64}
                alt={`Stage ${stageNumber}`}
                className="w-full h-24 object-cover rounded-lg"
              />
            ) : (
              <motion.div
                onClick={() => fileInputRefs[stageNumber - 1].current?.click()}
                whileHover={{ borderColor: '#1e293b', backgroundColor: '#f1f5f9' }}
                className="border-2 border-dashed border-slate-300 rounded-lg p-3 cursor-pointer hover:bg-slate-100 transition text-center"
                style={{ minHeight: '100px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <p className="text-xs text-slate-600">📤 Upload image</p>
                <input
                  ref={fileInputRefs[stageNumber - 1]}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => handleImageUpload(stageNumber, e.target.files?.[0])}
                />
              </motion.div>
            )}

            {/* Severity (Stage 1 only) */}
            {stageNumber === 1 && session.stages[0]?.severity && (
              <div className="bg-white rounded-lg p-2">
                <p className="text-xs font-semibold text-slate-700">Severity: {session.stages[0].severity}</p>
              </div>
            )}

            {/* Improvement Badge (Stage 2+) */}
            {stageNumber > 1 && stage.improvement_score !== null && (
              <div className={`rounded-lg p-2 text-center ${
                stage.improvement_score >= 50 ? 'bg-green-100' :
                stage.improvement_score >= 20 ? 'bg-yellow-100' :
                'bg-gray-100'
              }`}>
                <p className="text-xs font-semibold">
                  {stage.verdict || `+${Math.round(stage.improvement_score)}% Improved`}
                </p>
              </div>
            )}

            {/* Red Area Percentage */}
            {stage.red_area_percentage !== null && (
              <div className="bg-white rounded-lg p-2">
                <p className="text-xs text-slate-600">Affected: {Math.round(stage.red_area_percentage)}%</p>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-lg shadow-2xl max-w-7xl w-full max-h-96 overflow-auto"
          >
            {/* Header */}
            <div className="bg-slate-800 text-white p-6 sticky top-0 z-10 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold flex items-center gap-2">
                  <span>{getFruitEmoji(session.fruit)}</span>
                  {session.fruit} — {session.disease}
                </h2>
                <p className="text-sm text-gray-300 mt-1">
                  Started: {new Date(session.startDate).toLocaleDateString()} | Status: <span className="font-bold text-green-400">{session.status}</span>
                </p>
              </div>
              <button
                onClick={onClose}
                className="text-3xl hover:text-gray-300 transition"
              >
                ✕
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              {/* Loading Indicator */}
              {isLoading && (
                <div className="flex items-center justify-center py-4 mb-4">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-800"></div>
                  <p className="ml-2 text-slate-600">Processing image...</p>
                </div>
              )}

              {/* 4-Column Grid */}
              <div className="grid grid-cols-4 gap-4 mb-6">
                {session.stages.map((stage, idx) => renderStageColumn(stage, idx + 1))}
              </div>

              {/* Heatmap Comparison */}
              {session.stages[1]?.heatmap_stage1_base64 && (
                <div className="mb-6 p-4 bg-slate-50 rounded-lg">
                  <HeatmapComparison
                    stage1Data={session.stages[0]}
                    stage2Data={session.stages[1]}
                    stage3Data={session.stages[2] || null}
                  />
                </div>
              )}

              {/* Download Report Button */}
              <div className="flex gap-4">
                <div className="flex-1">
                  <TrackReportDownloader session={session} />
                </div>
                <button
                  onClick={onClose}
                  className="px-6 py-3 rounded-lg border-2 border-slate-800 text-slate-800 font-semibold hover:bg-slate-50 transition"
                >
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
