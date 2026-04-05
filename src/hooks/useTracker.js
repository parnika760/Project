import { useState, useEffect, useRef } from 'react';

// In-memory cache for base64 images to avoid localStorage quota issues
const imageCache = {};

export const useTracker = () => {
  const [sessions, setSessions] = useState([]);
  const maxStorageBytes = useRef(1024 * 1024); // 1MB limit for localStorage data

  // Load sessions from localStorage on mount
  useEffect(() => {
    const savedSessions = localStorage.getItem('fruitguard_tracking');
    if (savedSessions) {
      try {
        const parsed = JSON.parse(savedSessions);
        setSessions(parsed);
      } catch (err) {
        console.error('Failed to parse tracking sessions:', err);
        // Clear corrupted data
        localStorage.removeItem('fruitguard_tracking');
      }
    }
  }, []);

  // Save sessions to localStorage (without base64 images)
  const saveSessions = (updatedSessions) => {
    setSessions(updatedSessions);
    
    // Create a version without base64 images for storage
    const sessionsForStorage = updatedSessions.map(session => ({
      ...session,
      stages: session.stages.map(stage => ({
        ...stage,
        image_base64: null // Don't store images in localStorage
      }))
    }));

    try {
      const dataStr = JSON.stringify(sessionsForStorage);
      
      // Check if data exceeds quota before saving
      if (dataStr.length > maxStorageBytes.current) {
        console.warn('Storage limit approaching. Cleaning up old sessions...');
        // Keep only last 3 sessions
        const trimmed = sessionsForStorage.slice(0, 3);
        localStorage.setItem('fruitguard_tracking', JSON.stringify(trimmed));
      } else {
        localStorage.setItem('fruitguard_tracking', dataStr);
      }
    } catch (err) {
      if (err.name === 'QuotaExceededError') {
        console.error('localStorage quota exceeded. Clearing old sessions...');
        // Emergency cleanup: keep only the current session
        const current = sessionsForStorage.slice(0, 1);
        try {
          localStorage.setItem('fruitguard_tracking', JSON.stringify(current));
        } catch (e) {
          console.error('Still unable to save. Clearing all tracking data.', e);
          localStorage.removeItem('fruitguard_tracking');
        }
      } else {
        console.error('Failed to save sessions:', err);
      }
    }
  };

  // Create new tracking session
  const createSession = (fruit, disease, severity, image_base64, confidence) => {
    const sessionId = `FG-TRACK-${Date.now()}`;
    
    // Store image in memory cache, not localStorage
    if (image_base64) {
      imageCache[`${sessionId}-stage-1`] = image_base64;
    }

    const newSession = {
      id: sessionId,
      fruit,
      disease,
      startDate: new Date().toISOString().split('T')[0],
      status: 'in_progress',
      confidence,
      stages: [
        {
          stage: 1,
          image_base64: null, // Don't store in session, keep in cache
          imageKey: `${sessionId}-stage-1`, // Reference to cache
          date: new Date().toISOString().split('T')[0],
          severity,
          red_area_percentage: null
        },
        {
          stage: 2,
          image_base64: null,
          imageKey: null,
          date: null,
          improvement_score: null,
          verdict: null,
          red_area_percentage: null
        },
        {
          stage: 3,
          image_base64: null,
          imageKey: null,
          date: null,
          improvement_score: null,
          verdict: null,
          red_area_percentage: null
        }
      ],
      overall_recovery: 0,
      final_verdict: 'Pending'
    };

    const updatedSessions = [newSession, ...sessions];
    saveSessions(updatedSessions);
    return newSession;
  };

  // Update a stage within a session
  const updateStage = (sessionId, stageNumber, stageData) => {
    const updatedSessions = sessions.map(session => {
      if (session.id === sessionId) {
        const updatedStages = [...session.stages];
        const stage = updatedStages[stageNumber - 1];
        
        // Handle image storage separately
        let imageKey = stage.imageKey;
        if (stageData.image_base64) {
          imageKey = `${sessionId}-stage-${stageNumber}`;
          imageCache[imageKey] = stageData.image_base64;
          stageData = { ...stageData, image_base64: null, imageKey };
        }

        updatedStages[stageNumber - 1] = {
          ...updatedStages[stageNumber - 1],
          ...stageData
        };

        // Calculate overall recovery
        let totalImprovement = 0;
        let completedStages = 0;

        for (let i = 1; i < updatedStages.length; i++) {
          if (updatedStages[i].improvement_score !== null) {
            totalImprovement += updatedStages[i].improvement_score;
            completedStages++;
          }
        }

        const overallRecovery = completedStages > 0 ? totalImprovement / completedStages : 0;

        // Determine final verdict
        let finalVerdict = 'Pending';
        if (completedStages > 0) {
          if (overallRecovery >= 70) {
            finalVerdict = 'Treatment Successful ✅';
          } else if (overallRecovery >= 40) {
            finalVerdict = 'Partial Recovery ⚠️';
          } else {
            finalVerdict = 'Treatment Ineffective ❌';
          }
        }

        return {
          ...session,
          stages: updatedStages,
          overall_recovery: Math.round(overallRecovery),
          final_verdict: finalVerdict,
          status: overallRecovery >= 70 ? 'recovered' : 'in_progress'
        };
      }
      return session;
    });

    saveSessions(updatedSessions);
    return updatedSessions.find(s => s.id === sessionId);
  };

  // Get a session by ID
  const getSession = (sessionId) => {
    const session = sessions.find(s => s.id === sessionId);
    // Return session with images from cache if available
    if (session) {
      return {
        ...session,
        stages: session.stages.map(stage => ({
          ...stage,
          image_base64: stage.imageKey ? imageCache[stage.imageKey] : null
        }))
      };
    }
    return null;
  };

  // Get cached image by key
  const getImageFromCache = (imageKey) => {
    return imageCache[imageKey] || null;
  };

  // Clear image from cache
  const clearImageFromCache = (imageKey) => {
    delete imageCache[imageKey];
  };

  // Update session status
  const updateSessionStatus = (sessionId, status) => {
    const updatedSessions = sessions.map(session =>
      session.id === sessionId ? { ...session, status } : session
    );
    saveSessions(updatedSessions);
  };

  // Delete a session
  const deleteSession = (sessionId) => {
    // Clean up images from cache
    for (let stage = 1; stage <= 3; stage++) {
      const imageKey = `${sessionId}-stage-${stage}`;
      delete imageCache[imageKey];
    }
    const updatedSessions = sessions.filter(s => s.id !== sessionId);
    saveSessions(updatedSessions);
  };

  // Get all sessions with summary
  const getAllSessions = () => {
    return sessions.map(session => ({
      ...session,
      statusPill: session.status === 'in_progress' ? 'In Progress' : 
                   session.status === 'recovered' ? 'Recovered' :
                   session.status === 'failed' ? 'Failed' : 'Pending'
    }));
  };

  return {
    sessions,
    createSession,
    updateStage,
    getSession,
    updateSessionStatus,
    deleteSession,
    getAllSessions,
    saveSessions,
    getImageFromCache,
    clearImageFromCache
  };
};
