import React, { useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { motion } from 'framer-motion';

const SAMPLE_TIMELINE_DATA = [
  { date: 'Day 1', severity: 10, confidence: 45 },
  { date: 'Day 4', severity: 25, confidence: 68 },
  { date: 'Day 7', severity: 45, confidence: 82 },
  { date: 'Day 10', severity: 70, confidence: 91 },
  { date: 'Day 13', severity: 88, confidence: 96 }
];

export default function DiseaseTimeline() {
  const [showChart, setShowChart] = useState(true);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white p-6 rounded-lg card-shadow"
    >
      <h3 className="font-bold text-lg mb-4">📈 Disease Progression Tracking</h3>

      {showChart && (
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={SAMPLE_TIMELINE_DATA}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line
              type="monotone"
              dataKey="severity"
              stroke="#ef4444"
              name="Severity Level (%)"
              strokeWidth={2}
            />
            <Line
              type="monotone"
              dataKey="confidence"
              stroke="#3b82f6"
              name="Detection Confidence (%)"
              strokeWidth={2}
            />
          </LineChart>
        </ResponsiveContainer>
      )}

      <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <p className="text-yellow-800 text-sm">
          💡 <strong>Trend:</strong> Disease severity is increasing rapidly. 
          Consider immediate treatment intervention.
        </p>
      </div>
    </motion.div>
  );
}
