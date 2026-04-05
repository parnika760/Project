import React from 'react';
import { motion } from 'framer-motion';

export default function ApiDocs() {
  const endpoints = [
    {
      method: 'POST',
      path: '/predict',
      description: 'Predict disease from fruit image',
      request: 'multipart/form-data (file)',
      response: {
        fruit: 'string',
        disease: 'string',
        confidence: 'float (0-1)',
        severity: 'string',
        treatment: 'string',
        latency_ms: 'integer',
        is_fruit: 'boolean',
        ripeness: 'string',
        heatmap_base64: 'string',
        multi_labels: 'array'
      }
    },
    {
      method: 'POST',
      path: '/api/treatment',
      description: 'Get treatment advice for a disease',
      request: { disease: 'string', fruit: 'string', severity: 'string' },
      response: { message: 'string' }
    },
    {
      method: 'POST',
      path: '/api/chat',
      description: 'Chat with farmer assistant',
      request: { message: 'string', context: 'string' },
      response: { message: 'string' }
    },
    {
      method: 'GET',
      path: '/api/weather',
      description: 'Get disease risk forecast based on weather',
      request: 'lat (float), lon (float)',
      response: { risk_level: 'string', forecast: 'string' }
    }
  ];

  return (
    <div className="min-h-screen bg-slate-300 py-12 px-6">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12"
        >
          <h1 className="text-4xl font-bold text-slate-800 mb-4">API Documentation</h1>
          <p className="text-lg text-slate-600">
            Base URL: <span className="font-mono bg-slate-800 text-white px-3 py-1 rounded">
              http://localhost:8000
            </span>
          </p>
        </motion.div>

        {/* Endpoints */}
        <div className="space-y-8">
          {endpoints.map((endpoint, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="bg-white p-8 rounded-lg card-shadow"
            >
              {/* Header */}
              <div className="flex items-center gap-4 mb-6">
                <span className={`px-4 py-2 rounded font-bold text-white ${
                  endpoint.method === 'POST' ? 'bg-blue-600' : 'bg-green-600'
                }`}>
                  {endpoint.method}
                </span>
                <code className="text-lg font-mono font-bold text-slate-800">
                  {endpoint.path}
                </code>
              </div>

              <p className="text-slate-600 mb-6">{endpoint.description}</p>

              {/* Request */}
              <div className="mb-6">
                <h4 className="font-bold text-slate-800 mb-3">Request</h4>
                <div className="bg-slate-100 p-4 rounded font-mono text-sm text-slate-700 overflow-x-auto">
                  {typeof endpoint.request === 'string' ? (
                    <span>{endpoint.request}</span>
                  ) : (
                    <pre className="whitespace-pre-wrap break-words">
                      {JSON.stringify(endpoint.request, null, 2)}
                    </pre>
                  )}
                </div>
              </div>

              {/* Response */}
              <div>
                <h4 className="font-bold text-slate-800 mb-3">Response (200)</h4>
                <div className="bg-slate-100 p-4 rounded font-mono text-sm text-slate-700 overflow-x-auto">
                  <pre className="whitespace-pre-wrap break-words">
                    {JSON.stringify(endpoint.response, null, 2)}
                  </pre>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Error Codes */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-12 bg-white p-8 rounded-lg card-shadow"
        >
          <h2 className="text-2xl font-bold text-slate-800 mb-6">Error Responses</h2>

          <div className="space-y-4">
            {[
              { code: 400, message: 'Bad Request - Invalid image or parameters' },
              { code: 422, message: 'Unprocessable Entity - Image is not a valid image file' },
              { code: 500, message: 'Server Error - Model inference failed' }
            ].map((error, idx) => (
              <div key={idx} className="flex gap-4 p-4 border-l-4 border-red-500 bg-red-50">
                <span className="font-bold text-red-800 min-w-fit">{error.code}</span>
                <span className="text-red-700">{error.message}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Example */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-12 bg-white p-8 rounded-lg card-shadow"
        >
          <h2 className="text-2xl font-bold text-slate-800 mb-6">Example Usage</h2>

          <div className="bg-slate-900 text-white p-6 rounded font-mono text-sm overflow-x-auto">
            <pre className="whitespace-pre-wrap break-words">
{`// JavaScript/Fetch
const formData = new FormData();
formData.append('file', imageFile);

const response = await fetch('http://localhost:8000/predict', {
  method: 'POST',
  body: formData
});

const result = await response.json();
console.log(result);
// {
//   fruit: "Mango",
//   disease: "Anthracnose",
//   confidence: 0.98,
//   severity: "Severe",
//   treatment: "...",
//   latency_ms: 1200,
//   is_fruit: true,
//   ripeness: "Ripe",
//   heatmap_base64: "...",
//   multi_labels: []
// }`}
            </pre>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
