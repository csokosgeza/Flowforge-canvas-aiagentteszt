import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { indexedDBService } from '../services/indexedDBService';
import type { SessionMetadata } from '../types';

interface SessionRecoveryModalProps {
  onRestore: (sessionId: string) => void;
  onDismiss: () => void;
  onClear: (sessionId: string) => void;
}

export default function SessionRecoveryModal({
  onRestore,
  onDismiss,
  onClear
}: SessionRecoveryModalProps) {
  const [sessions, setSessions] = useState<SessionMetadata[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSession, setSelectedSession] = useState<string | null>(null);

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      setLoading(true);
      const allSessions = await indexedDBService.getAllSessions();
      setSessions(allSessions);
    } catch (error) {
      console.error('Failed to load sessions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async (sessionId: string) => {
    try {
      onRestore(sessionId);
      onDismiss();
    } catch (error) {
      console.error('Failed to restore session:', error);
    }
  };

  const handleClear = async (sessionId: string) => {
    if (confirm('Are you sure you want to delete this session?')) {
      try {
        await indexedDBService.deleteSession(sessionId);
        await loadSessions();
      } catch (error) {
        console.error('Failed to clear session:', error);
      }
    }
  };

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onDismiss}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="glass-node max-w-2xl w-full max-h-[80vh] overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="glass-node-header flex items-center justify-between px-6 py-4">
            <div>
              <h2 className="text-white font-bold text-lg">Session Recovery</h2>
              <p className="text-gray-400 text-sm">Restore a previous session</p>
            </div>
            <button
              onClick={onDismiss}
              className="text-gray-400 hover:text-white transition-colors text-2xl"
            >
              ×
            </button>
          </div>

          {/* Content */}
          <div className="glass-node-content p-6 overflow-y-auto max-h-[60vh]">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-gray-400">Loading sessions...</div>
              </div>
            ) : sessions.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-4xl mb-4">📭</div>
                <p className="text-gray-400">No saved sessions found</p>
              </div>
            ) : (
              <div className="space-y-3">
                {sessions.map((session) => (
                  <motion.div
                    key={session.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={`p-4 rounded-lg border transition-all cursor-pointer ${
                      selectedSession === session.id
                        ? 'border-blue-500 bg-blue-500/10'
                        : 'border-white/20 bg-white/5 hover:border-white/30'
                    }`}
                    onClick={() => setSelectedSession(session.id)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-white font-semibold">
                            {session.name || 'Unnamed Session'}
                          </h3>
                          <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded">
                            {session.nodeCount} nodes
                          </span>
                          <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded">
                            {session.edgeCount} edges
                          </span>
                        </div>
                        {session.description && (
                          <p className="text-gray-400 text-sm mb-2">
                            {session.description}
                          </p>
                        )}
                        <div className="text-xs text-gray-500">
                          Saved {formatTimestamp(session.timestamp)}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRestore(session.id);
                          }}
                          className="bg-blue-500/80 hover:bg-blue-600/80 text-white px-3 py-1.5 rounded text-sm transition-colors backdrop-blur-sm"
                        >
                          Restore
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleClear(session.id);
                          }}
                          className="bg-red-500/20 hover:bg-red-500/30 text-red-400 px-3 py-1.5 rounded text-sm transition-colors border border-red-500/30"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-white/20">
            <button
              onClick={onDismiss}
              className="w-full bg-gray-600/50 hover:bg-gray-600/70 text-white py-2 rounded font-semibold text-sm transition-colors backdrop-blur-sm"
            >
              Close
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
