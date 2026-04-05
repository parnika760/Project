import React from 'react';
import { motion } from 'framer-motion';

export default function OverallResultCard({ session }) {
  if (!session) return null;

  const stages = session.stages || [];
  const overallRecovery = session.overall_recovery || 0;
  const finalVerdict = session.final_verdict || 'Pending';

  // Calculate stage improvements
  const improvements = [
    { label: 'Stage 1 → 2', value: stages[1]?.improvement_score || 0 },
    { label: 'Stage 2 → 3', value: stages[2]?.improvement_score || 0 }
  ];

  const totalImprovement = improvements.reduce((sum, imp) => sum + imp.value, 0);
  const completedStages = improvements.filter(imp => imp.value > 0).length;

  const getVerdictColor = () => {
    if (finalVerdict.includes('Successful')) return 'text-green-600 bg-green-50';
    if (finalVerdict.includes('Partial')) return 'text-yellow-600 bg-yellow-50';
    if (finalVerdict.includes('Ineffective')) return 'text-red-600 bg-red-50';
    if (finalVerdict.includes('Failed')) return 'text-red-700 bg-red-50';
    return 'text-gray-600 bg-gray-50';
  };

  const getRecommendation = () => {
    if (finalVerdict.includes('Successful')) {
      return 'Treatment has been successful! Continue monitoring for any signs of relapse over the next 2 weeks.';
    }
    if (finalVerdict.includes('Partial')) {
      return 'Continue current treatment for 7 more days before reassessing. Monitor closely for any deterioration.';
    }
    if (finalVerdict.includes('Ineffective') || finalVerdict.includes('Failed')) {
      return 'Consider switching to an alternative treatment. Consult with an agricultural specialist for recommendations.';
    }
    return 'Upload Stage 2 follow-up images to see treatment progress analysis.';
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`rounded-lg p-6 flex flex-col justify-between h-full ${getVerdictColor()}`}
    >
      {/* Header */}
      <div className="mb-6">
        <h3 className="text-center text-2xl font-bold mb-4">🏆 Overall Result</h3>
      </div>

      {/* Main Verdict */}
      <div className="text-center mb-6 py-4 bg-white rounded-lg shadow-sm">
        <p className="text-3xl font-bold">{finalVerdict}</p>
      </div>

      {/* Stage Improvements */}
      {completedStages > 0 && (
        <div className="bg-white rounded-lg p-4 mb-6 shadow-sm">
          <h4 className="font-semibold text-slate-800 mb-3">Progress by Stage</h4>
          {improvements.map((imp, idx) => (
            imp.value > 0 && (
              <div key={idx} className="flex justify-between items-center mb-2">
                <span className="text-sm text-slate-600">{imp.label}</span>
                <span className="font-bold text-slate-800">+{Math.round(imp.value)}%</span>
              </div>
            )
          ))}
          <div className="border-t-2 border-slate-200 my-3 pt-3 flex justify-between items-center">
            <span className="text-sm font-semibold text-slate-800">Total Recovery</span>
            <span className="text-xl font-bold text-slate-800">{Math.round(overallRecovery)}%</span>
          </div>
        </div>
      )}

      {/* Recovery Progress Bar */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-semibold text-slate-700">Recovery Progress</span>
          <span className="text-sm font-bold text-slate-700">{Math.round(overallRecovery)}%</span>
        </div>
        <div className="w-full bg-white rounded-full h-3 shadow-sm overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(overallRecovery, 100)}%` }}
            transition={{ duration: 1, ease: 'easeOut' }}
            className="h-3 bg-gradient-to-r from-green-400 to-green-600 rounded-full"
          />
        </div>
      </div>

      {/* Recommendation */}
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <h4 className="font-semibold text-slate-800 mb-2 text-sm">📋 Recommendation</h4>
        <p className="text-sm text-slate-700 leading-relaxed">
          {getRecommendation()}
        </p>
      </div>
    </motion.div>
  );
}
