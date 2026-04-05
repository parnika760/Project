import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import TrackSidebar from '../components/TrackSidebar';
import StageTimeline from '../components/StageTimeline';
import StageModal from '../components/StageModal';
import { useTracker } from '../hooks/useTracker';

export default function TreatmentTrack() {
  const location = useLocation();
  const { sessions, createSession, updateStage, getSession } = useTracker();
  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showNewSessionForm, setShowNewSessionForm] = useState(false);
  const [error, setError] = useState(null);

  // Check if there's initial data from Home.jsx detection result
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    try {
      if (location.state?.result) {
        const result = location.state.result;
        // Auto-create a new session if coming from detection
        const newSession = createSession(
          result.fruit,
          result.disease,
          result.severity,
          result.image,
          result.confidence
        );
        setSelectedSessionId(newSession.id);
        setShowNewSessionForm(false);
      }
    } catch (err) {
      console.error('Error auto-creating session:', err);
      setError('Failed to create session: ' + err.message);
    }
  }, [location.state]);

  // Set first session as selected if no selection
  useEffect(() => {
    if (!selectedSessionId && sessions.length > 0) {
      setSelectedSessionId(sessions[0].id);
    }
  }, [sessions, selectedSessionId]);

  const selectedSession = getSession(selectedSessionId);

  const handleNewSession = () => {
    setShowNewSessionForm(true);
    setIsModalOpen(false);
  };

  const handleSelectSession = (sessionId) => {
    setSelectedSessionId(sessionId);
  };

  const handleUpdateStage = (stageNumber, stageData) => {
    if (selectedSessionId) {
      updateStage(selectedSessionId, stageNumber, stageData);
    }
  };

  const handleOpenModal = () => {
    if (selectedSession) {
      setIsModalOpen(true);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-300">
      {error && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 bg-red-500 text-white px-6 py-3 rounded-lg shadow-lg z-50">
          <p className="font-semibold">{error}</p>
        </div>
      )}
      <div className="px-6 py-12">
        <div className="max-w-7xl mx-auto">
          {/* Page Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-8"
          >
            <h1 className="text-4xl font-bold text-slate-800 mb-2">Treatment Progress Tracker</h1>
            <p className="text-lg text-slate-600">
              Monitor your fruit disease recovery across treatment stages
            </p>
          </motion.div>

          {/* Main Layout */}
          <div className="grid grid-cols-4 gap-6">
            {/* Left Sidebar - 25% width */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="col-span-1"
            >
              <TrackSidebar
                sessions={sessions}
                selectedSessionId={selectedSessionId}
                onSelectSession={handleSelectSession}
                onNewSession={handleNewSession}
                onOpenModal={handleOpenModal}
              />
            </motion.div>

            {/* Right Main Area - 75% width */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="col-span-3"
            >
              {selectedSession ? (
                // Show stage timeline for selected session
                <div className="bg-white rounded-lg p-8 shadow-lg">
                  {selectedSession.stages ? (
                    <StageTimeline
                      session={selectedSession}
                      onUpdateStage={handleUpdateStage}
                    />
                  ) : (
                    <div>Loading stages...</div>
                  )}
                  
                  {/* View Detailed Modal Button */}
                  <div className="mt-6 flex justify-end">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={handleOpenModal}
                      className="px-6 py-3 bg-slate-800 text-white font-semibold rounded-lg hover:bg-slate-700 transition"
                    >
                      📋 View Details
                    </motion.button>
                  </div>
                </div>
              ) : (
                // Empty state
                <div className="bg-white rounded-lg p-12 shadow-lg text-center">
                  <motion.div
                    initial={{ scale: 0.8 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5 }}
                  >
                    <p className="text-6xl mb-4">🌾</p>
                    <h2 className="text-2xl font-bold text-slate-800 mb-3">
                      Select a fruit from the sidebar
                    </h2>
                    <p className="text-slate-600">
                      Choose a tracked disease or start a new tracking session
                    </p>
                  </motion.div>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </div>

      {/* Stage Modal */}
      {selectedSession && (
        <StageModal
          session={selectedSession}
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          onUpdateStage={handleUpdateStage}
        />
      )}
    </div>
  );
}
