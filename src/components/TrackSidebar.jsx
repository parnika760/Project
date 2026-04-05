import React, { useState } from 'react';
import { motion } from 'framer-motion';

export default function TrackSidebar({ onSelectSession, onNewSession, selectedSessionId, onOpenModal, sessions = [] }) {
  
  const getStatusColor = (status) => {
    switch(status) {
      case 'in_progress': return 'bg-yellow-100 text-yellow-800';
      case 'recovered': return 'bg-green-100 text-green-800';
      case 'failed': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status) => {
    switch(status) {
      case 'in_progress': return 'In Progress';
      case 'recovered': return 'Recovered';
      case 'failed': return 'Failed';
      default: return 'Pending';
    }
  };

  const getFruitEmoji = (fruit) => {
    const emojis = {
      'Apple': '🍎',
      'Mango': '🥭',
      'Pomegranate': '🍇',
      'Guava': '🍌'
    };
    return emojis[fruit] || '🍎';
  };

  const handleSessionClick = (sessionId) => {
    onSelectSession(sessionId);
    if (onOpenModal) {
      setTimeout(() => onOpenModal(), 100);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg flex flex-col max-h-screen">
      {/* Header */}
      <div className="p-6 border-b-2 border-slate-100">
        <h3 className="font-bold text-lg text-slate-800 mb-4">📋 Tracked Diseases</h3>
        <button
          onClick={onNewSession}
          className="w-full bg-slate-800 hover:bg-slate-700 text-white font-semibold py-2 px-4 rounded-lg transition flex items-center justify-center gap-2"
        >
          <span>+</span> New Tracking
        </button>
      </div>

      {/* Sessions List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {sessions.length === 0 ? (
          <div className="text-center py-8 text-slate-500">
            <p className="text-sm">No tracked sessions yet</p>
            <p className="text-xs mt-2">Upload an image to start tracking</p>
          </div>
        ) : (
          sessions.map(session => (
            <motion.div
              key={session.id}
              whileHover={{ x: 4 }}
              onClick={() => handleSessionClick(session.id)}
              className={`p-4 rounded-lg cursor-pointer transition border-2 ${
                selectedSessionId === session.id
                  ? 'bg-slate-100 border-slate-800 shadow-md'
                  : 'bg-slate-50 border-transparent hover:bg-slate-100'
              }`}
            >
              {/* Fruit Emoji + Disease Name */}
              <div className="flex items-center gap-3 mb-2">
                <span className="text-2xl">{getFruitEmoji(session.fruit)}</span>
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-slate-800 text-sm truncate">
                    {session.disease}
                  </h4>
                  <p className="text-xs text-slate-500">{session.fruit}</p>
                </div>
              </div>

              {/* Image Thumbnail */}
              {session.stages?.[0]?.image_base64 && (
                <div className="mb-3 rounded-lg overflow-hidden">
                  <img
                    src={session.stages[0].image_base64}
                    alt={`${session.disease}`}
                    className="w-full h-20 object-cover"
                  />
                </div>
              )}

              {/* Date Started */}
              <p className="text-xs text-slate-500 mb-2">
                Started: {new Date(session.startDate).toLocaleDateString()}
              </p>

              {/* Status Pill */}
              <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(session.status)}`}>
                {getStatusLabel(session.status)}
              </span>

              {/* Recovery Progress */}
              {session.overall_recovery > 0 && (
                <div className="mt-2">
                  <div className="w-full bg-gray-200 rounded-full h-1.5">
                    <div
                      className="bg-green-500 h-1.5 rounded-full"
                      style={{ width: `${Math.min(session.overall_recovery, 100)}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Recovery: {session.overall_recovery}%
                  </p>
                </div>
              )}
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
