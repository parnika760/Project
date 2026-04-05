import React, { useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';

export default function UploadZone({ onImageSelected, previewUrl }) {
  const { t } = useTranslation();
  const [isDragActive, setIsDragActive] = useState(false);

  const { getRootProps, getInputProps } = useDropzone({
    onDrop: (acceptedFiles) => {
      if (acceptedFiles.length > 0) {
        const file = acceptedFiles[0];
        onImageSelected(file);
      }
    },
    onDragEnter: () => setIsDragActive(true),
    onDragLeave: () => setIsDragActive(false),
    accept: { 'image/*': ['.jpg', '.jpeg', '.png', '.gif'] }
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="w-full"
    >
      <div
        {...getRootProps()}
        className={`dashed-border p-8 text-center cursor-pointer transition ${
          isDragActive ? 'border-slate-800 bg-slate-200' : 'border-slate-800 bg-white'
        } ${previewUrl ? 'hidden' : ''}`}
      >
        <input {...getInputProps()} />
        <div className="text-4xl mb-4"></div>
        <p className="text-lg font-semibold text-slate-800 mb-2">
          {t('upload.dragDrop')}
        </p>
        <p className="text-slate-600">{t('upload.clickToUpload')}</p>
      </div>

      {/* Image Preview */}
      {previewUrl && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="dashed-border p-8 text-center bg-white"
        >
          <img
            src={previewUrl}
            alt="Preview"
            className="max-h-96 mx-auto rounded-lg mb-6"
          />
          <button
            onClick={() => onImageSelected(null)}
            className="bg-slate-800 text-white px-6 py-2 rounded-lg hover:bg-slate-700 transition font-semibold"
          >
            {t('upload.changeImage')}
          </button>
        </motion.div>
      )}
    </motion.div>
  );
}
