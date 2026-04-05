import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { exportToCSV } from '../utils/generatePDF';
import { predictDisease } from '../utils/api';

export default function BatchUpload() {
  const { t } = useTranslation();
  const [files, setFiles] = useState([]);
  const [results, setResults] = useState([]);
  const [processing, setProcessing] = useState(false);

  const handleFileSelect = (event) => {
    const selectedFiles = Array.from(event.target.files);
    setFiles(selectedFiles);
  };

  const processBatch = async () => {
    setProcessing(true);
    const batchResults = [];

    for (let i = 0; i < files.length; i++) {
      try {
        const result = await predictDisease(files[i]);
        batchResults.push({
          filename: files[i].name,
          fruit: result.fruit,
          disease: result.disease,
          severity: result.severity,
          confidence: (result.confidence * 100).toFixed(2) + '%'
        });
      } catch (error) {
        console.error(`Error processing ${files[i].name}:`, error);
      }
    }

    setResults(batchResults);
    setProcessing(false);
  };

  const handleExport = () => {
    exportToCSV(results, `FruitGuard_Batch_${Date.now()}.csv`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white p-6 rounded-lg card-shadow"
    >
      <h3 className="font-bold text-lg mb-4">📦 Batch Upload</h3>

      <input
        type="file"
        multiple
        accept="image/*"
        onChange={handleFileSelect}
        className="block w-full mb-4 p-3 border border-slate-300 rounded-lg"
      />

      <div className="flex gap-4 mb-6">
        <button
          onClick={processBatch}
          disabled={files.length === 0 || processing}
          className="bg-slate-800 text-white px-6 py-2 rounded-lg hover:bg-slate-700 transition disabled:opacity-50"
        >
          {processing ? 'Processing...' : `Process ${files.length} Files`}
        </button>

        {results.length > 0 && (
          <button
            onClick={handleExport}
            className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition"
          >
            📥 Export as CSV
          </button>
        )}
      </div>

      {/* Results Table */}
      {results.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-slate-300">
                <th className="text-left py-2">Filename</th>
                <th className="text-left py-2">Fruit</th>
                <th className="text-left py-2">Disease</th>
                <th className="text-left py-2">Severity</th>
                <th className="text-left py-2">Confidence</th>
              </tr>
            </thead>
            <tbody>
              {results.map((result, idx) => (
                <tr key={idx} className="border-b border-slate-200">
                  <td className="py-2">{result.filename}</td>
                  <td className="py-2">{result.fruit}</td>
                  <td className="py-2">{result.disease}</td>
                  <td className="py-2">
                    <span className="px-2 py-1 rounded text-xs font-semibold bg-yellow-100 text-yellow-800">
                      {result.severity}
                    </span>
                  </td>
                  <td className="py-2">{result.confidence}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </motion.div>
  );
}
