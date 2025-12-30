import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { VariableMap } from '../types';
import '../styles/glassmorphism.css';

interface VariablePickerProps {
  variables: VariableMap;
  onSelect: (variableName: string) => void;
  onClose: () => void;
  position: { x: number; y: number };
}

export default function VariablePicker({ 
  variables, 
  onSelect, 
  onClose,
  position 
}: VariablePickerProps) {
  const [filter, setFilter] = useState('');

  const filteredVariables = Object.entries(variables).filter(([key]) => {
    const [type, name] = key.split(':');
    return name.toLowerCase().includes(filter.toLowerCase()) ||
           type.toLowerCase().includes(filter.toLowerCase());
  });

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'Text': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'Image': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'PDF': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'Files': return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
      case 'JSON': return 'bg-pink-500/20 text-pink-400 border-pink-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'Text': return '📝';
      case 'Image': return '🖼️';
      case 'PDF': return '📄';
      case 'Files': return '📁';
      case 'JSON': return '{ }';
      default: return '?';
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="fixed z-50 glass-node"
        style={{
          left: position.x,
          top: position.y,
          minWidth: '300px',
          maxWidth: '400px',
        }}
      >
        <div className="glass-node-header flex items-center justify-between px-4 py-2">
          <span className="text-white font-semibold text-sm">Insert Variable</span>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            ×
          </button>
        </div>

        <div className="glass-node-content p-4">
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter variables..."
            className="w-full bg-black/30 text-gray-200 text-sm p-2 rounded border border-white/20 focus:border-blue-500 focus:outline-none mb-3"
          />

          <div className="max-h-64 overflow-y-auto space-y-2">
            {filteredVariables.length === 0 ? (
              <p className="text-gray-500 text-sm text-center py-4">
                No variables found
              </p>
            ) : (
              filteredVariables.map(([key, value]) => {
                const [type, name] = key.split(':');
                return (
                  <motion.button
                    key={key}
                    onClick={() => onSelect(name)}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={`w-full text-left p-2 rounded border ${getTypeColor(type)} transition-colors`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{getTypeIcon(type)}</span>
                      <div className="flex-1">
                        <div className="font-semibold text-sm">{name}</div>
                        <div className="text-xs opacity-75">{type}</div>
                      </div>
                    </div>
                  </motion.button>
                );
              })
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
