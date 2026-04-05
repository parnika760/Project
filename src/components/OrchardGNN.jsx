import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

export default function OrchardGNN() {
  const [grid, setGrid] = useState([]);
  const [infected, setInfected] = useState(new Set([4])); // Start with center infected

  useEffect(() => {
    // Create 5x5 grid
    const newGrid = Array.from({ length: 25 }, (_, i) => i);
    setGrid(newGrid);

    // Simulate disease spread
    const interval = setInterval(() => {
      setInfected(prev => {
        const newInfected = new Set(prev);
        prev.forEach(idx => {
          const neighbors = getNeighbors(idx);
          neighbors.forEach(n => {
            if (Math.random() > 0.4 && !newInfected.has(n)) {
              newInfected.add(n);
            }
          });
        });
        return newInfected;
      });
    }, 1500);

    return () => clearInterval(interval);
  }, []);

  const getNeighbors = (idx) => {
    const row = Math.floor(idx / 5);
    const col = idx % 5;
    const neighbors = [];

    if (row > 0) neighbors.push(idx - 5);
    if (row < 4) neighbors.push(idx + 5);
    if (col > 0) neighbors.push(idx - 1);
    if (col < 4) neighbors.push(idx + 1);

    return neighbors;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white p-6 rounded-lg card-shadow"
    >
      <h3 className="font-bold text-lg mb-4">🌳 Orchard View - Disease Spread</h3>

      <div className="inline-flex gap-1">
        {grid.map(idx => (
          <motion.div
            key={idx}
            className={`w-12 h-12 rounded-lg flex items-center justify-center text-2xl transition ${
              infected.has(idx)
                ? 'bg-red-200 text-red-600'
                : 'bg-green-200 text-green-600'
            }`}
            animate={{
              scale: infected.has(idx) ? 1.1 : 1,
              backgroundColor: infected.has(idx) ? '#fecaca' : '#bbf7d0'
            }}
          >
            {infected.has(idx) ? '🦠' : '✓'}
          </motion.div>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-green-200 rounded"></div>
          <span>Healthy Trees</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-red-200 rounded"></div>
          <span>Infected Trees: {infected.size}</span>
        </div>
      </div>
    </motion.div>
  );
}
