import { useState, useEffect, useRef } from 'react';

export const useHistory = () => {
  const [history, setHistory] = useState([]);
  const maxStorageBytes = useRef(1024 * 1024); // 1MB limit for localStorage data

  // Load history from localStorage on mount
  useEffect(() => {
    const savedHistory = localStorage.getItem('fruitguard_history');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (err) {
        console.error('Failed to parse history:', err);
        localStorage.removeItem('fruitguard_history');
      }
    }
  }, []);

  const addToHistory = (scan) => {
    // Remove base64 image to avoid storage quota issues
    const scanForStorage = { ...scan, image: undefined };
    
    const newHistory = [
      {
        id: Date.now(),
        timestamp: new Date().toISOString(),
        ...scanForStorage
      },
      ...history
    ];
    
    setHistory(newHistory);
    
    try {
      const dataStr = JSON.stringify(newHistory);
      
      // Check if data exceeds quota
      if (dataStr.length > maxStorageBytes.current) {
        // Keep only last 20 items
        const trimmed = newHistory.slice(0, 20);
        localStorage.setItem('fruitguard_history', JSON.stringify(trimmed));
      } else {
        localStorage.setItem('fruitguard_history', dataStr);
      }
    } catch (err) {
      if (err.name === 'QuotaExceededError') {
        console.warn('History storage quota exceeded. Keeping last 10 items...');
        const trimmed = newHistory.slice(0, 10);
        try {
          localStorage.setItem('fruitguard_history', JSON.stringify(trimmed));
        } catch (e) {
          console.error('Unable to save history:', e);
          localStorage.removeItem('fruitguard_history');
        }
      }
    }
    
    return newHistory;
  };

  const removeFromHistory = (id) => {
    const newHistory = history.filter(item => item.id !== id);
    setHistory(newHistory);
    localStorage.setItem('fruitguard_history', JSON.stringify(newHistory));
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem('fruitguard_history');
  };

  return { history, addToHistory, removeFromHistory, clearHistory };
};
