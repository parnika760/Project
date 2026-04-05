import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { generatePDFReport } from '../utils/generatePDF';
import ProfessionalReportDiv from './ProfessionalReportDiv';

export default function TreatmentCard({
  treatment,
  description,
  causalAgent,
  fruit,
  disease,
  confidence = 0,
  severity = 'Unknown',
  ripeness = 'Unknown',
  multiLabels = [],
  imageUrl = null
}) {
  const { t } = useTranslation();
  const [showPreview, setShowPreview] = useState(false);
  const [downloading, setDownloading] = useState(false);

  // Generate report ID and date
  const reportId = `FG-${new Date().toISOString().substring(0, 10).replace(/-/g, '')}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;
  const reportDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const handleDownloadReport = async () => {
    setDownloading(true);
    try {
      // Make the hidden report visible temporarily for html2canvas
      const hiddenDiv = document.querySelector('[style*="display: none"]');
      if (hiddenDiv) {
        hiddenDiv.style.display = 'block';
      }

      const result = await generatePDFReport(
        'report-preview',
        `FruitGuard_${fruit}_${disease}_${new Date().toISOString().substring(0, 10)}.pdf`
      );

      // Hide it again
      if (hiddenDiv) {
        hiddenDiv.style.display = 'none';
      }

      if (result.success) {
        console.log('Report downloaded:', result.filename);
      }
    } catch (error) {
      console.error('Download failed:', error);
      alert('Failed to download report. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="bg-white p-6 rounded-lg card-shadow h-full flex flex-col"
      >
        <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
          <span className="text-2xl"></span>
          {t('treatment.title')}
        </h3>

        <div className="space-y-4 flex-grow">
          {/* Causal Agent */}
          <div>
            <p className="text-sm font-semibold text-slate-600 mb-1">
              {t('treatment.causalAgent')}
            </p>
            <p className="text-slate-700 italic">{causalAgent || 'Unknown'}</p>
          </div>

          {/* Treatment */}
          <div>
            <p className="text-sm font-semibold text-slate-600 mb-1">
              {t('treatment.recommended')}
            </p>
            <p className="text-slate-800 font-semibold">{treatment || 'No specific treatment'}</p>
          </div>

          {/* Description */}
          <div>
            <p className="text-sm font-semibold text-slate-600 mb-1">
              {t('treatment.whyItWorks')}
            </p>
            <p className="text-slate-600 text-sm">{description || 'Treatment details not available'}</p>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex gap-3 mt-6">
          <motion.button
            onClick={() => setShowPreview(true)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="flex-1 bg-slate-600 text-white py-3 rounded-lg hover:bg-slate-700 transition font-bold flex items-center justify-center gap-2"
          >
            <span></span>
            Preview Report
          </motion.button>
          <motion.button
            onClick={handleDownloadReport}
            disabled={downloading}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="flex-1 bg-slate-800 text-white py-3 rounded-lg hover:bg-slate-700 transition font-bold flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <span>{downloading ? '⏳' : ' '}</span>
            {downloading ? 'Generating...' : 'Download Report '}
          </motion.button>
        </div>
      </motion.div>

      {/* HIDDEN PROFESSIONAL REPORT */}
      <div style={{ display: 'none' }}>
        <ProfessionalReportDiv
          id="professional-report-div"
          fruit={fruit}
          disease={disease}
          confidence={confidence}
          severity={severity}
          causalAgent={causalAgent}
          treatment={treatment}
          description={description}
          ripeness={ripeness}
          multiLabels={multiLabels}
          imageUrl={imageUrl}
          reportId={reportId}
          reportDate={reportDate}
        />
      </div>

      {/* PREVIEW MODAL */}
      <AnimatePresence>
        {showPreview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
            onClick={() => setShowPreview(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="sticky top-0 bg-slate-800 text-white p-4 flex justify-between items-center border-b">
                <h2 className="text-xl font-bold">📋 Report Preview</h2>
                <button
                  onClick={() => setShowPreview(false)}
                  className="text-2xl hover:text-slate-300 transition"
                >
                  ✕
                </button>
              </div>

              {/* Report Content */}
              <div className="p-4 bg-slate-100 overflow-auto max-h-[calc(90vh-70px)]">
                <div className="flex justify-center">
                  <ProfessionalReportDiv
                    fruit={fruit}
                    disease={disease}
                    confidence={confidence}
                    severity={severity}
                    causalAgent={causalAgent}
                    treatment={treatment}
                    description={description}
                    ripeness={ripeness}
                    multiLabels={multiLabels}
                    imageUrl={imageUrl}
                    reportId={reportId}
                    reportDate={reportDate}
                  />
                </div>
              </div>

              {/* Modal Footer */}
              <div className="sticky bottom-0 bg-white border-t p-4 flex gap-3 justify-end">
                <button
                  onClick={() => setShowPreview(false)}
                  className="px-6 py-2 bg-slate-300 text-slate-800 rounded-lg hover:bg-slate-400 transition font-semibold"
                >
                  Close
                </button>
                <motion.button
                  onClick={() => {
                    handleDownloadReport();
                    setShowPreview(false);
                  }}
                  disabled={downloading}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="px-6 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-700 transition font-semibold flex items-center gap-2 disabled:opacity-50"
                >
                  <span>{downloading ? '⏳' : '📥'}</span>
                  {downloading ? 'Downloading...' : 'Download Now'}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
