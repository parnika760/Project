import React, { Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import FarmerChatbot from './components/FarmerChatbot';
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import HowItWorks from './pages/HowItWorks';
import ApiDocs from './pages/ApiDocs';
import TreatmentTrack from './pages/TreatmentTrack';
import './index.css';

export default function App() {
  return (
    <Router>
      <div className="min-h-screen bg-slate-300">
        <Navbar />
        
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/diagnostic" element={<Dashboard />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/api-docs" element={<ApiDocs />} />
          <Route path="/treatment-track" element={<TreatmentTrack />} />
        </Routes>

        <FarmerChatbot />
      </div>
    </Router>
  );
}
