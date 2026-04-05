import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import UploadZone from '../components/UploadZone';
import SampleImages from '../components/SampleImages';
import PipelineCard from '../components/PipelineCard';
import ResultCard from '../components/ResultCard';
import TreatmentCard from '../components/TreatmentCard';
import HeatmapOverlay from '../components/HeatmapOverlay';
import { usePredict } from '../hooks/usePredict';
import { useHistory } from '../hooks/useHistory';

export default function Home() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [selectedSample, setSelectedSample] = useState(null);
  const { predict, loading, error, results, pipelineSteps } = usePredict();
  const { addToHistory } = useHistory();
  const fileInputRef = useRef(null);

  const handleImageSelect = (file) => {
    if (!file) {
      setSelectedImage(null);
      setPreviewUrl(null);
      return;
    }

    setSelectedImage(file);
    const reader = new FileReader();
    reader.onload = (e) => setPreviewUrl(e.target.result);
    reader.readAsDataURL(file);
  };

  const handleSampleSelect = async (sample) => {
    setSelectedSample(sample.id);
    try {
      // Fetch the sample image
      const response = await fetch(sample.path);
      if (!response.ok) throw new Error('Failed to load sample image');
      
      const blob = await response.blob();
      
      // Create a File object from the blob
      const filename = sample.path.split('/').pop();
      const file = new File([blob], filename, { type: blob.type });
      
      // Set the selected image and preview
      setSelectedImage(file);
      
      // Create a preview URL
      const reader = new FileReader();
      reader.onload = (e) => setPreviewUrl(e.target.result);
      reader.readAsDataURL(file);
    } catch (err) {
      console.error('Error loading sample image:', err);
      alert('Failed to load sample image. Make sure the image file exists in public/samples folder.');
    }
  };

  const handlePredict = async () => {
    if (!selectedImage && !selectedSample) {
      alert('Please select or upload an image');
      return;
    }

    try {
      const result = await predict(selectedImage || new File([''], 'sample'));
      addToHistory({
        fruit: result.fruit,
        disease: result.disease,
        confidence: result.confidence,
        severity: result.severity,
        timestamp: new Date().toISOString(),
        imageUrl: previewUrl
      });
    } catch (err) {
      console.error('Prediction error:', err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-300">
      {/* Hero Section */}
      <section className="pt-12 pb-8 px-6 max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8"
        >
          <h1 className="text-5xl font-bold text-slate-800 mb-4">
            {t('hero.heading')}
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            {t('hero.subtext')}
          </p>
        </motion.div>

        {/* Upload Zone */}
        <UploadZone onImageSelected={handleImageSelect} previewUrl={previewUrl} />

        {previewUrl && (
          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={handlePredict}
            disabled={loading}
            className="mt-6 w-full bg-slate-800 text-white py-4 rounded-lg hover:bg-slate-700 transition font-bold text-lg disabled:opacity-50"
          >
            {loading ? '🔄 Analyzing...' : '🚀 Run Analysis'}
          </motion.button>
        )}

        {/* Error Message */}
        {error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-6 p-4 bg-red-100 border-2 border-red-500 rounded-lg text-red-800"
          >
            <p className="font-semibold">❌ Error: {error}</p>
            <p className="text-sm mt-2">{t('errors.notFruit')}</p>
          </motion.div>
        )}

        {/* Sample Images */}
        <SampleImages onSampleSelected={handleSampleSelect} selectedId={selectedSample} />
      </section>

      {/* Results Section */}
      {results && !loading && (
        <section className="py-12 px-6 bg-white mt-8">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl font-bold text-slate-800 mb-8">Detection Results</h2>

            {/* Confidence Warning */}
            {results.confidence < 0.7 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mb-8 p-4 bg-yellow-100 border-l-4 border-yellow-500 text-yellow-800"
              >
                <p className="font-semibold">⚠️ {t('errors.lowConfidence')}</p>
              </motion.div>
            )}

            {/* 3-Column Result Layout */}
            <div className="grid grid-cols-3 gap-6 mb-8">
              <PipelineCard steps={pipelineSteps} latency={results.latency_ms || 0} />
              <ResultCard
                fruit={results.fruit}
                disease={results.disease}
                confidence={results.confidence}
                severity={results.severity}
                multiLabels={results.multi_labels}
                imageBase64={previewUrl?.split(',')[1]}
                heatmapBase64={results.heatmap_base64}
              />
              <TreatmentCard
                treatment={results.treatment}
                description={results.description}
                causalAgent={results.causal_agent}
                fruit={results.fruit}
                disease={results.disease}
                confidence={results.confidence}
                severity={results.severity}
                ripeness={results.ripeness}
                multiLabels={results.multi_labels}
                imageUrl={previewUrl}
              />
            </div>

            {/* Heatmap Overlay */}
            {results.heatmap_base64 && (
              <div className="mb-8">
                <h3 className="text-xl font-bold text-slate-800 mb-4">Disease Region Analysis</h3>
                <HeatmapOverlay
                  imageUrl={previewUrl}
                  heatmapUrl={`data:image/png;base64,${results.heatmap_base64}`}
                />
              </div>
            )}

            {/* Ripeness Info */}
            {results.ripeness && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="p-6 bg-slate-100 rounded-lg"
              >
                <p className="text-slate-800">
                  <span className="font-bold">Ripeness Status:</span>{' '}
                  <span className="px-3 py-1 rounded-full bg-slate-800 text-white text-sm font-semibold">
                    {results.ripeness}
                  </span>
                </p>
              </motion.div>
            )}

            {/* Track Treatment Button */}
            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate('/treatment-track', {
                state: {
                  result: {
                    fruit: results.fruit,
                    disease: results.disease,
                    severity: results.severity,
                    confidence: results.confidence,
                    image: previewUrl
                  }
                }
              })}
              className="mt-8 w-full py-4 px-6 border-2 border-slate-800 text-slate-800 rounded-lg hover:bg-slate-800 hover:text-white transition font-bold text-lg"
            >
              📊 Track Treatment Progress
            </motion.button>
          </div>
        </section>
      )}

      {/* Loading State */}
      {loading && (
        <section className="py-12 px-6 bg-white mt-8">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-3 gap-6">
              {[1, 2, 3].map(i => (
                <motion.div
                  key={i}
                  className="h-64 bg-slate-200 rounded-lg animate-pulse"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
