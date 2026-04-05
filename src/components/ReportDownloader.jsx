import React from 'react';
import { motion } from 'framer-motion';
import { generatePDFReport } from '../utils/generatePDF';

export default function ReportDownloader({ reportId, filename }) {
  const handleDownload = () => {
    generatePDFReport(reportId, filename);
  };

  return (
    <motion.button
      onClick={handleDownload}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      className="bg-slate-800 text-white px-6 py-3 rounded-lg hover:bg-slate-700 transition font-semibold flex items-center gap-2"
    >
      <span></span>
      Download Report
    </motion.button>
  );
}
