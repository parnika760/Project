import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  en: {
    translation: {
      navbar: {
        logo: 'FruitGuard',
        diagnosticTool: 'Diagnostic Tool',
        howItWorks: 'How it Works',
        apiDocs: 'API Docs'
      },
      hero: {
        heading: 'Instant Disease Detection',
        subtext: 'Upload a high-resolution photo of your fruit crop. Our dual-model pipeline detects anomalies with 99.2% accuracy.'
      },
      upload: {
        dragDrop: 'Drag & drop your fruit image here',
        clickToUpload: 'or click to browse',
        changeImage: 'Change Image'
      },
      sampleImages: {
        label: 'TRY IT NOW',
        description: 'SELECT A SAMPLE TO RUN ANALYSIS'
      },
      pipeline: {
        title: 'LIVE PIPELINE',
        device: 'Device',
        latency: 'Latency'
      },
      results: {
        title: 'ANALYSIS COMPLETE',
        condition: 'Condition',
        confidence: 'Confidence'
      },
      treatment: {
        title: 'TREATMENT PROTOCOL',
        recommended: 'Recommended Treatment',
        causalAgent: 'Causal Agent',
        whyItWorks: 'Why it works',
        downloadReport: 'DOWNLOAD FULL REPORT'
      },
      errors: {
        notFruit: 'This doesn\'t look like a fruit image. Please upload a clear photo of a fruit.',
        lowConfidence: 'Model is uncertain. Consider uploading a clearer image.'
      }
    }
  }
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: 'en',
    interpolation: {
      escapeValue: false
    }
  });

export default i18n;
