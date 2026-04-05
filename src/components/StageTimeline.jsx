import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { apiClient } from '../utils/api';
import HeatmapComparison from './HeatmapComparison';
import OverallResultCard from './OverallResultCard';

export default function StageTimeline({ session, onUpdateStage }) {
  const fileInputRefs = [useRef(null), useRef(null), useRef(null)];

  const getImprovementBadge = (stage, index) => {
    if (!stage.improvement_score && stage.improvement_score !== 0) {
      return null;
    }

    if (stage.improvement_score >= 50) {
      return { text: `✅ +${Math.round(stage.improvement_score)}% Improved`, color: 'bg-green-100 text-green-800' };
    } else if (stage.improvement_score >= 20) {
      return { text: `⚠️ +${Math.round(stage.improvement_score)}% Slight`, color: 'bg-yellow-100 text-yellow-800' };
    } else if (stage.improvement_score >= 0) {
      return { text: `🟡 No Change`, color: 'bg-gray-100 text-gray-800' };
    } else {
      return { text: `🔴 Worsened`, color: 'bg-red-100 text-red-800' };
    }
  };

  const handleImageUpload = async (stageNumber, file) => {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64 = e.target.result;

      // If this is stage 2 or 3, compare with previous stage
      if (stageNumber > 1) {
        const prevStage = session.stages[stageNumber - 2];
        if (prevStage?.image_base64) {
          try {
            const response = await apiClient.post('/api/compare', {
              stage1_image: prevStage.image_base64,
              stage2_image: base64
            });

            onUpdateStage(stageNumber, {
              image_base64: base64,
              date: new Date().toISOString().split('T')[0],
              ...response.data
            });
          } catch (error) {
            console.error('Comparison failed:', error);
            alert('Failed to compare images. Please try again.');
          }
        }
      } else {
        // Stage 1 - just save the image
        onUpdateStage(stageNumber, {
          image_base64: base64,
          date: new Date().toISOString().split('T')[0]
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const renderStageCard = (stage, index) => {
    const badge = getImprovementBadge(stage, index);
    const isInitialStage = index === 0;

    return (
      <motion.div
        key={index}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.1 }}
        className="bg-white p-4 rounded-lg shadow-lg flex flex-col"
      >
        {/* Stage Badge */}
        <div className="w-8 h-8 bg-slate-800 text-white rounded-full flex items-center justify-center font-bold mb-3">
          {stage.stage}
        </div>

        {/* Stage Title */}
        <h4 className="font-bold text-slate-800 mb-2">
          {index === 0 && 'Initial Scan'}
          {index === 1 && 'After 7 Days'}
          {index === 2 && 'After 14 Days'}
        </h4>

        {/* Image Upload/Display */}
        {stage.image_base64 || stage.heatmap_stage1_base64 ? (
          <div className="mb-3">
            <img
              src={stage.heatmap_stage1_base64 || stage.heatmap_stage2_base64 || stage.image_base64}
              alt={`Stage ${stage.stage}`}
              className="w-full h-32 object-cover rounded-lg"
            />
          </div>
        ) : (
          <motion.div
            onClick={() => fileInputRefs[index].current?.click()}
            whileHover={{ borderColor: '#1e293b' }}
            className="border-2 border-dashed border-slate-300 rounded-lg p-6 mb-3 cursor-pointer hover:bg-slate-50 transition text-center"
          >
            <p className="text-sm text-slate-600">📤 Upload image</p>
            <input
              ref={fileInputRefs[index]}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => handleImageUpload(stage.stage, e.target.files?.[0])}
            />
          </motion.div>
        )}

        {/* Date */}
        <p className="text-xs text-slate-500 mb-2">
          {stage.date ? new Date(stage.date).toLocaleDateString() : 'No date'}
        </p>

        {/* Severity or Improvement Badge */}
        {index === 0 && session.stages[0]?.severity && (
          <span className="inline-block bg-red-100 text-red-800 px-3 py-1 rounded-full text-xs font-semibold mb-2">
            Severity: {session.stages[0].severity}
          </span>
        )}

        {badge && (
          <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold mb-2 ${badge.color}`}>
            {badge.text}
          </span>
        )}

        {/* Red Area Percentage */}
        {stage.red_area_percentage !== null && (
          <p className="text-xs text-slate-600 mb-2">
            Affected: {Math.round(stage.red_area_percentage)}%
          </p>
        )}

        {/* Compare Heatmaps Button (for stage 2+) */}
        {index > 0 && stage.heatmap_stage1_base64 && (
          <div className="mt-auto">
            <HeatmapComparison
              stage1Data={session.stages[index - 1]}
              stage2Data={stage}
              stage3Data={session.stages[2] || null}
            />
          </div>
        )}
      </motion.div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Main 4-Stage Timeline */}
      <div>
        <h3 className="text-lg font-bold text-slate-800 mb-4">📈 Treatment Progress Timeline</h3>
        
        {/* Stage Cards Grid */}
        <div className="grid grid-cols-4 gap-3 mb-6">
          {session.stages.map((stage, idx) => renderStageCard(stage, idx))}
        </div>

        {/* Arrows and Improvements Between Stages */}
        <div className="flex items-center gap-2 mb-6 text-sm">
          {session.stages.slice(1).map((stage, idx) => (
            <div key={idx} className="flex items-center gap-2 flex-1">
              <div className="flex-1 border-t-2 border-slate-300"></div>
              {stage.improvement_score !== null && (
                <span className={`px-2 py-1 rounded text-xs font-semibold whitespace-nowrap ${
                  stage.improvement_score >= 50 ? 'bg-green-100 text-green-800' :
                  stage.improvement_score >= 20 ? 'bg-yellow-100 text-yellow-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {stage.improvement_score >= 0 ? '+' : ''}{Math.round(stage.improvement_score)}%
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Overall Result Card */}
      <div className="grid grid-cols-1 ml-auto max-w-sm">
        <OverallResultCard session={session} />
      </div>
    </div>
  );
}
