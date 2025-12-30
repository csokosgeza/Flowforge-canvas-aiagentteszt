import { useEffect, useRef, useState, useCallback } from 'react';
import { indexedDBService } from '../services/indexedDBService';
import type { Node, Edge } from '../types';

interface UseAutoSaveOptions {
  nodes: Node[];
  edges: Edge[];
  autoRun: boolean;
  interval?: number; // Auto-save interval in milliseconds (default: 30000)
  enabled?: boolean; // Enable/disable auto-save (default: true)
}

interface UseAutoSaveReturn {
  lastSavedTime: number | null;
  isSaving: boolean;
  saveNow: () => Promise<void>;
  clearSavedSession: () => Promise<void>;
  hasSavedSession: boolean;
}

export function useAutoSave({
  nodes,
  edges,
  autoRun,
  interval = 30000,
  enabled = true
}: UseAutoSaveOptions): UseAutoSaveReturn {
  const [lastSavedTime, setLastSavedTime] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [hasSavedSession, setHasSavedSession] = useState(false);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const saveCountRef = useRef(0);

  // Save function
  const saveNow = useCallback(async () => {
    if (!enabled) return;

    setIsSaving(true);

    try {
      // Clear any pending save
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

      // Prepare session data - remove all non-serializable properties
      const session = {
        id: 'current-session',
        timestamp: Date.now(),
        nodes: nodes.map((n: any) => ({
          id: n.id,
          type: n.type,
          position: n.position,
          data: {
            ...n.data,
            // Remove all callbacks before serialization
            onDataUpdate: undefined,
            onDelete: undefined,
            onResize: undefined,
          },
          // Only keep serializable style properties
          style: n.style ? {
            width: n.style.width,
            height: n.style.height,
          } : undefined,
        })),
        edges: edges.map((e: any) => ({
          id: e.id,
          source: e.source,
          target: e.target,
          sourceHandle: e.sourceHandle ?? undefined,
          targetHandle: e.targetHandle ?? undefined,
          type: e.type,
          markerEnd: e.markerEnd,
        })),
        autoRun,
        metadata: {
          version: '1.0.0',
          name: 'Auto-saved session',
          description: `Saved at ${new Date().toLocaleString()}`
        }
      };

      await indexedDBService.saveSession(session);
      setLastSavedTime(Date.now());
      setHasSavedSession(true);
      saveCountRef.current++;

      console.log(`[AutoSave] Session saved (${saveCountRef.current})`);
    } catch (error) {
      console.error('[AutoSave] Failed to save session:', error);
    } finally {
      setIsSaving(false);
    }
  }, [nodes, edges, autoRun, enabled]);

  // Debounced save
  const debouncedSave = useCallback(() => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(() => {
      saveNow();
    }, 1000); // Debounce for 1 second
  }, [saveNow]);

  // Auto-save on interval
  useEffect(() => {
    if (!enabled) return;

    // Initial save check
    indexedDBService.loadSession('current-session').then(session => {
      if (session) {
        setLastSavedTime(session.timestamp);
        setHasSavedSession(true);
      }
    });

    // Set up interval
    const intervalId = setInterval(() => {
      saveNow();
    }, interval);

    return () => {
      clearInterval(intervalId);
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [interval, enabled, saveNow]);

  // Save on changes (debounced)
  useEffect(() => {
    if (enabled && (nodes.length > 0 || edges.length > 0)) {
      debouncedSave();
    }
  }, [nodes, edges, autoRun, enabled, debouncedSave]);

  // Clear saved session
  const clearSavedSession = useCallback(async () => {
    try {
      await indexedDBService.deleteSession('current-session');
      setLastSavedTime(null);
      setHasSavedSession(false);
      saveCountRef.current = 0;
      console.log('[AutoSave] Session cleared');
    } catch (error) {
      console.error('[AutoSave] Failed to clear session:', error);
    }
  }, []);

  return {
    lastSavedTime,
    isSaving,
    saveNow,
    clearSavedSession,
    hasSavedSession
  };
}
