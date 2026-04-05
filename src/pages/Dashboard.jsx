import React, { useState } from 'react';
import { PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { motion } from 'framer-motion';
import { useHistory } from '../hooks/useHistory';

export default function Dashboard() {
  const { history, removeFromHistory, clearHistory } = useHistory();

  // Calculate disease frequency
  const diseaseFreq = {};
  history.forEach(scan => {
    diseaseFreq[scan.disease] = (diseaseFreq[scan.disease] || 0) + 1;
  });

  const diseaseData = Object.entries(diseaseFreq).map(([name, value]) => ({
    name,
    value
  }));

  // Prepare confidence over time data
  const confidenceData = history.slice().reverse().slice(-10).map((scan, idx) => ({
    index: idx + 1,
    confidence: Math.round(scan.confidence * 100),
    disease: scan.disease
  }));

  const COLORS = ['#1E293B', '#64748b', '#94a3b8', '#cbd5e1'];

  return (
    <div className="min-h-screen bg-slate-300 py-12 px-6">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold text-slate-800 mb-4">Analytics Dashboard</h1>
          <p className="text-slate-600">
            {history.length} scans recorded | {diseaseData.length} unique diseases detected
          </p>
        </motion.div>

        {history.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-xl text-slate-600">No scan history yet. Start with a detection!</p>
          </div>
        ) : (
          <>
            {/* Charts */}
            <div className="grid grid-cols-2 gap-6 mb-12">
              {/* Disease Frequency Pie Chart */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-white p-6 rounded-lg card-shadow"
              >
                <h2 className="text-xl font-bold text-slate-800 mb-4">Disease Frequency</h2>
                {diseaseData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={diseaseData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, value }) => `${name}: ${value}`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {diseaseData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-gray-500">No data</p>
                )}
              </motion.div>

              {/* Confidence Over Time */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.1 }}
                className="bg-white p-6 rounded-lg card-shadow"
              >
                <h2 className="text-xl font-bold text-slate-800 mb-4">Detection Confidence Trend</h2>
                {confidenceData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={confidenceData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="index" />
                      <YAxis domain={[0, 100]} />
                      <Tooltip />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="confidence"
                        stroke="#1E293B"
                        strokeWidth={2}
                        name="Confidence %"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-gray-500">No data</p>
                )}
              </motion.div>
            </div>

            {/* History Table */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="bg-white p-6 rounded-lg card-shadow"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-slate-800">Scan History</h2>
                <button
                  onClick={clearHistory}
                  className="text-sm text-red-600 hover:text-red-800 transition"
                >
                  Clear History
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b-2 border-slate-300">
                      <th className="text-left py-3 px-4 font-semibold text-slate-800">Date</th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-800">Fruit</th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-800">Disease</th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-800">Severity</th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-800">Confidence</th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-800">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((scan, idx) => (
                      <motion.tr
                        key={scan.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: idx * 0.05 }}
                        className="border-b border-slate-200 hover:bg-slate-50 transition"
                      >
                        <td className="py-3 px-4 text-sm text-slate-600">
                          {new Date(scan.timestamp).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-800">{scan.fruit}</td>
                        <td className="py-3 px-4 text-slate-700">{scan.disease}</td>
                        <td className="py-3 px-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            scan.severity === 'Severe' ? 'bg-red-100 text-red-800' :
                            scan.severity === 'Moderate' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            {scan.severity}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          {(scan.confidence * 100).toFixed(1)}%
                        </td>
                        <td className="py-3 px-4">
                          <button
                            onClick={() => removeFromHistory(scan.id)}
                            className="text-red-600 hover:text-red-800 text-sm font-semibold transition"
                          >
                            Remove
                          </button>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </>
        )}
      </div>
    </div>
  );
}
