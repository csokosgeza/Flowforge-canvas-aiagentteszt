# Module 4: Local Persistence Implementation Guide

## Overview
This guide provides step-by-step instructions for implementing auto-save functionality using IndexedDB with session recovery in NeuroFlow Canvas.

## Prerequisites
- Completed Module 1 (Glassmorphism UI)
- Basic understanding of IndexedDB API
- Knowledge of React hooks

---

## Part 1: IndexedDB Service

### Step 1: Add Type Definitions
Update `types.ts`:

```typescript
// Add to existing types.ts

export interface NeuroFlowSession {
  id: string;
  timestamp: number;
  nodes: Node[];
  edges: Edge[];
  autoRun: boolean;
  metadata?: {
    name?: string;
    description?: string;
    version?: string;
  };
}

export interface SessionMetadata {
  id: string;
  timestamp: number;
  name?: string;
  description?: string;
  nodeCount: number;
  edgeCount: number;
}
```

### Step 2: Create IndexedDB Service
Create `services/indexedDBService.ts`:

```typescript
import type { NeuroFlowSession, SessionMetadata, ProjectState } from '../types';

class IndexedDBService {
  private db: IDBDatabase | null = null;
  private readonly DB_NAME = 'NeuroFlowDB';
  private readonly DB_VERSION = 1;
  private readonly STORE_NAME = 'sessions';
  private readonly METADATA_STORE_NAME = 'metadata';

  /**
   * Initialize the IndexedDB database
   */
  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Create sessions store
        if (!db.objectStoreNames.contains(this.STORE_NAME)) {
          const store = db.createObjectStore(this.STORE_NAME, { keyPath: 'id' });
          store.createIndex('timestamp', 'timestamp', { unique: false });
          store.createIndex('name', 'name', { unique: false });
        }

        // Create metadata store
        if (!db.objectStoreNames.contains(this.METADATA_STORE_NAME)) {
          const metaStore = db.createObjectStore(this.METADATA_STORE_NAME, { keyPath: 'id' });
          metaStore.createIndex('timestamp', 'timestamp', { unique: false });
        }
      };
    });
  }

  /**
   * Save current session
   */
  async saveSession(session: NeuroFlowSession): Promise<void> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.STORE_NAME, this.METADATA_STORE_NAME], 'readwrite');
      const sessionStore = transaction.objectStore(this.STORE_NAME);
      const metadataStore = transaction.objectStore(this.METADATA_STORE_NAME);

      // Save session
      const sessionRequest = sessionStore.put(session);

      // Save metadata
      const metadata: SessionMetadata = {
        id: session.id,
        timestamp: session.timestamp,
        name: session.metadata?.name,
        description: session.metadata?.description,
        nodeCount: session.nodes.length,
        edgeCount: session.edges.length
      };
      const metadataRequest = metadataStore.put(metadata);

      sessionRequest.onsuccess = () => {
        metadataRequest.onsuccess = () => resolve();
        metadataRequest.onerror = () => reject(metadataRequest.error);
      };
      sessionRequest.onerror = () => reject(sessionRequest.error);
    });
  }

  /**
   * Load current session
   */
  async loadSession(sessionId: string = 'current-session'): Promise<NeuroFlowSession | null> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.STORE_NAME], 'readonly');
      const store = transaction.objectStore(this.STORE_NAME);
      const request = store.get(sessionId);

      request.onsuccess = () => {
        const session = request.result;
        resolve(session || null);
      };
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Get all session metadata
   */
  async getAllSessions(): Promise<SessionMetadata[]> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.METADATA_STORE_NAME], 'readonly');
      const store = transaction.objectStore(this.METADATA_STORE_NAME);
      const request = store.getAll();

      request.onsuccess = () => {
        const sessions = request.result || [];
        // Sort by timestamp, newest first
        sessions.sort((a, b) => b.timestamp - a.timestamp);
        resolve(sessions);
      };
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Delete a session
   */
  async deleteSession(sessionId: string): Promise<void> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.STORE_NAME, this.METADATA_STORE_NAME], 'readwrite');
      const sessionStore = transaction.objectStore(this.STORE_NAME);
      const metadataStore = transaction.objectStore(this.METADATA_STORE_NAME);

      const sessionRequest = sessionStore.delete(sessionId);
      const metadataRequest = metadataStore.delete(sessionId);

      sessionRequest.onsuccess = () => {
        metadataRequest.onsuccess = () => resolve();
        metadataRequest.onerror = () => reject(metadataRequest.error);
      };
      sessionRequest.onerror = () => reject(sessionRequest.error);
    });
  }

  /**
   * Clear all sessions
   */
  async clearAllSessions(): Promise<void> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.STORE_NAME, this.METADATA_STORE_NAME], 'readwrite');
      const sessionStore = transaction.objectStore(this.STORE_NAME);
      const metadataStore = transaction.objectStore(this.METADATA_STORE_NAME);

      const sessionRequest = sessionStore.clear();
      const metadataRequest = metadataStore.clear();

      sessionRequest.onsuccess = () => {
        metadataRequest.onsuccess = () => resolve();
        metadataRequest.onerror = () => reject(metadataRequest.error);
      };
      sessionRequest.onerror = () => reject(sessionRequest.error);
    });
  }

  /**
   * Get database size (in bytes)
   */
  async getDatabaseSize(): Promise<number> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.STORE_NAME], 'readonly');
      const store = transaction.objectStore(this.STORE_NAME);
      const request = store.getAllKeys();

      request.onsuccess = async () => {
        let totalSize = 0;
        for (const key of request.result) {
          const data = await this.loadSession(key as string);
          if (data) {
            totalSize += JSON.stringify(data).length;
          }
        }
        resolve(totalSize);
      };
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Check if database is available
   */
  async isAvailable(): Promise<boolean> {
    try {
      await this.init();
      return true;
    } catch {
      return false;
    }
  }
}

// Export singleton instance
export const indexedDBService = new IndexedDBService();
```

---

## Part 2: Auto-Save Hook

### Step 1: Create Auto-Save Hook
Create `hooks/useAutoSave.ts`:

```typescript
import { useEffect, useRef, useState, useCallback } from 'react';
import { indexedDBService } from '../services/indexedDBService';
import type { Node, Edge, ProjectState } from '../types';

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

      // Prepare session data
      const session = {
        id: 'current-session',
        timestamp: Date.now(),
        nodes: nodes.map(n => ({
          ...n,
          data: {
            ...n.data,
            // Remove callbacks before serialization
            onDataUpdate: undefined,
            onDelete: undefined,
          }
        })),
        edges,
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
```

---

## Part 3: Session Recovery UI

### Step 1: Create Session Recovery Modal
Create `components/SessionRecoveryModal.tsx`:

```typescript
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
```

---

## Part 4: Integration with App.tsx

### Step 1: Update App.tsx with Auto-Save
Modify `App.tsx`:

```typescript
import React, { useCallback, useState, useEffect, useRef } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  Connection,
  Edge,
  Node,
  MarkerType,
} from 'reactflow';
import 'reactflow/dist/style.css';
import TextInputNode from './components/nodes/TextInputNode';
import FileInputNode from './components/nodes/FileInputNode';
import UniversalAINode from './components/nodes/UniversalAINode';
import { TextViewer, ImageViewer, HTMLViewer } from './components/nodes/ViewerNodes';
import DocxComposerNode from './components/nodes/DocxComposerNode';
import ConditionNode from './components/nodes/ConditionNode';
import WebhookNode from './components/nodes/WebhookNode';
import VariableNode from './components/nodes/VariableNode';
import AnimatedEdge from './components/edges/AnimatedEdge';
import SessionRecoveryModal from './components/SessionRecoveryModal';
import { initializeGemini } from './services/geminiService';
import { useAutoSave } from './hooks/useAutoSave';
import { indexedDBService } from './services/indexedDBService';
import type { NodeData, ProjectState, NeuroFlowSession } from './types';

// Node types configuration
const nodeTypes = {
  textInput: TextInputNode,
  fileInput: FileInputNode,
  universalAI: UniversalAINode,
  textViewer: TextViewer,
  imageViewer: ImageViewer,
  htmlViewer: HTMLViewer,
  docxComposer: DocxComposerNode,
  condition: ConditionNode,
  webhook: WebhookNode,
  variable: VariableNode,
};

// Edge types configuration
const edgeTypes = {
  button: AnimatedEdge,
};

export default function App() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [autoRun, setAutoRun] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showSessionModal, setShowSessionModal] = useState(false);
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [reactFlowInstance, setReactFlowInstance] = useState<any>(null);

  // Auto-save hook
  const {
    lastSavedTime,
    isSaving,
    saveNow,
    clearSavedSession,
    hasSavedSession
  } = useAutoSave({
    nodes,
    edges,
    autoRun,
    interval: 30000, // 30 seconds
    enabled: true
  });

  // Initialize Gemini API key
  useEffect(() => {
    const apiKey = localStorage.getItem('gemini-api-key') || '';
    if (apiKey) {
      initializeGemini(apiKey);
    }

    // Check for saved session on load
    checkForSavedSession();
  }, []);

  // Check for saved session
  const checkForSavedSession = async () => {
    try {
      const session = await indexedDBService.loadSession('current-session');
      if (session && session.nodes.length > 0) {
        const shouldRestore = confirm(
          'Found a previous session from ' +
          new Date(session.timestamp).toLocaleString() +
          '. Would you like to restore it?'
        );
        if (shouldRestore) {
          restoreSession(session);
        }
      }
    } catch (error) {
      console.error('Failed to check for saved session:', error);
    }
  };

  // Restore session
  const restoreSession = (session: NeuroFlowSession) => {
    const decoratedNodes = session.nodes.map(n => decorateNode(n));
    setNodes(decoratedNodes);
    setEdges(session.edges);
    setAutoRun(session.autoRun);
  };

  // Handle session restore from modal
  const handleRestoreSession = async (sessionId: string) => {
    try {
      const session = await indexedDBService.loadSession(sessionId);
      if (session) {
        restoreSession(session);
      }
    } catch (error) {
      console.error('Failed to restore session:', error);
    }
  };

  // Decorate nodes with callbacks
  const decorateNode = useCallback((node: Node): Node => {
    return {
      ...node,
      data: {
        ...node.data,
        onDataUpdate: (nodeId: string, data: Partial<NodeData>) => {
          setNodes((nds) =>
            nds.map((n) =>
              n.id === nodeId
                ? { ...n, data: { ...n.data, ...data } }
                : n
            )
          );
        },
        onDelete: (nodeId: string) => {
          setNodes((nds) => nds.filter((n) => n.id !== nodeId));
          setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId));
        },
      },
    };
  }, [setNodes, setEdges]);

  // Handle new connections
  const onConnect = useCallback(
    (connection: Connection) => {
      const newEdge = {
        ...connection,
        type: 'button',
        markerEnd: MarkerType.ArrowClosed,
      } as Edge;
      setEdges((eds) => addEdge(newEdge, eds));
    },
    [setEdges]
  );

  // Create node helpers
  const createNode = useCallback(
    (type: string, label: string, position: { x: number; y: number }) => {
      const newNode = {
        id: `${type}-${Date.now()}`,
        type,
        position,
        data: {
          label,
          nodeType: type,
        } as NodeData,
      };
      const decoratedNode = decorateNode(newNode);
      setNodes((nds) => [...nds, decoratedNode]);
    },
    [decorateNode, setNodes]
  );

  // Toolbar handlers
  const handleAddTextInput = useCallback(() => {
    createNode('textInput', 'Text Input', { x: 100, y: 100 });
  }, [createNode]);

  const handleAddFileInput = useCallback(() => {
    createNode('fileInput', 'File Input', { x: 100, y: 200 });
  }, [createNode]);

  const handleAddUniversalAI = useCallback(() => {
    createNode('universalAI', 'AI Processor', { x: 400, y: 150 });
  }, [createNode]);

  const handleAddCondition = useCallback(() => {
    createNode('condition', 'Condition Router', { x: 400, y: 300 });
  }, [createNode]);

  const handleAddWebhook = useCallback(() => {
    createNode('webhook', 'Webhook Sender', { x: 400, y: 400 });
  }, [createNode]);

  const handleAddVariable = useCallback(() => {
    createNode('variable', 'Variable', { x: 100, y: 400 });
  }, [createNode]);

  const handleAddTextViewer = useCallback(() => {
    createNode('textViewer', 'Text Viewer', { x: 700, y: 100 });
  }, [createNode]);

  const handleAddImageViewer = useCallback(() => {
    createNode('imageViewer', 'Image Viewer', { x: 700, y: 200 });
  }, [createNode]);

  const handleAddHTMLViewer = useCallback(() => {
    createNode('htmlViewer', 'HTML Viewer', { x: 700, y: 300 });
  }, [createNode]);

  const handleAddDocxComposer = useCallback(() => {
    createNode('docxComposer', 'DOCX Composer', { x: 700, y: 400 });
  }, [createNode]);

  // Save project
  const handleSaveProject = useCallback(() => {
    const project: ProjectState = {
      nodes: nodes.map(n => ({
        ...n,
        type: n.type || 'textInput',
        data: {
          ...n.data,
          onDataUpdate: undefined,
          onDelete: undefined,
        },
      })),
      edges: edges.map(e => ({
        ...e,
        sourceHandle: e.sourceHandle ?? undefined,
        targetHandle: e.targetHandle ?? undefined,
      })),
      autoRun,
    };
    
    const blob = new Blob([JSON.stringify(project, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `neuroflow-project-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }, [nodes, edges, autoRun]);

  // Load project
  const handleLoadProject = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      const text = await file.text();
      const project: ProjectState = JSON.parse(text);

      const decoratedNodes = project.nodes.map(n => decorateNode(n));

      setNodes(decoratedNodes);
      setEdges(project.edges);
      setAutoRun(project.autoRun || false);
    };
    input.click();
  }, [decorateNode, setNodes, setEdges, setAutoRun]);

  // Clear canvas
  const handleClearCanvas = useCallback(() => {
    if (confirm('Are you sure you want to clear the canvas? This cannot be undone.')) {
      setNodes([]);
      setEdges([]);
      clearSavedSession();
    }
  }, [setNodes, setEdges, clearSavedSession]);

  // Drag and drop handlers
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    async (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);

      const file = e.dataTransfer.files[0];
      if (!file || !file.name.endsWith('.json')) return;

      try {
        const text = await file.text();
        const project: ProjectState = JSON.parse(text);

        if (!project.nodes || !Array.isArray(project.nodes)) {
          throw new Error('Invalid project file: missing nodes array');
        }
        if (!project.edges || !Array.isArray(project.edges)) {
          throw new Error('Invalid project file: missing edges array');
        }

        const decoratedNodes = project.nodes.map(n => decorateNode(n));

        setNodes(decoratedNodes);
        setEdges(project.edges);
        setAutoRun(project.autoRun || false);
      } catch (err) {
        alert('Failed to load project: ' + (err instanceof Error ? err.message : 'Unknown error'));
      }
    },
    [decorateNode, setNodes, setEdges, setAutoRun]
  );

  // API Key handler
  const handleSetApiKey = useCallback(() => {
    const apiKey = prompt('Enter your Gemini API key:');
    if (apiKey) {
      localStorage.setItem('gemini-api-key', apiKey);
      initializeGemini(apiKey);
      alert('API key saved successfully!');
    }
  }, []);

  // Format last saved time
  const formatLastSaved = () => {
    if (!lastSavedTime) return 'Not saved';
    const now = Date.now();
    const diff = now - lastSavedTime;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    
    if (seconds < 60) return `${seconds}s ago`;
    if (minutes < 60) return `${minutes}m ago`;
    return '1h+ ago';
  };

  return (
    <div className="w-screen h-screen flex flex-col">
      {/* Toolbar */}
      <div className="bg-[#2d2d2d] border-b border-gray-600 px-4 py-3 flex items-center gap-4 flex-wrap">
        <h1 className="text-white font-bold text-lg mr-4">NeuroFlow Canvas</h1>
        
        {/* Node creation buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleAddTextInput}
            className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
            title="Add Text Input"
          >
            + Text
          </button>
          <button
            onClick={handleAddFileInput}
            className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
            title="Add File Input"
          >
            + File
          </button>
          <button
            onClick={handleAddUniversalAI}
            className="bg-purple-500 hover:bg-purple-600 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
            title="Add AI Processor"
          >
            + AI
          </button>
          <button
            onClick={handleAddCondition}
            className="bg-purple-500 hover:bg-purple-600 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
            title="Add Condition Router"
          >
            + Condition
          </button>
          <button
            onClick={handleAddWebhook}
            className="bg-orange-500 hover:bg-orange-600 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
            title="Add Webhook Sender"
          >
            + Webhook
          </button>
          <button
            onClick={handleAddVariable}
            className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
            title="Add Variable"
          >
            + Variable
          </button>
          <button
            onClick={handleAddTextViewer}
            className="bg-green-500 hover:bg-green-600 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
            title="Add Text Viewer"
          >
            + Text View
          </button>
          <button
            onClick={handleAddImageViewer}
            className="bg-green-500 hover:bg-green-600 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
            title="Add Image Viewer"
          >
            + Image View
          </button>
          <button
            onClick={handleAddHTMLViewer}
            className="bg-green-500 hover:bg-green-600 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
            title="Add HTML Viewer"
          >
            + HTML View
          </button>
          <button
            onClick={handleAddDocxComposer}
            className="bg-green-500 hover:bg-green-600 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
            title="Add DOCX Composer"
          >
            + DOCX
          </button>
        </div>

        <div className="border-l border-gray-600 pl-4 flex items-center gap-2">
          {/* Auto-save status */}
          <div className="flex items-center gap-2 text-sm">
            <span className="text-gray-400">Auto-save:</span>
            <span className={`px-2 py-1 rounded ${
              isSaving 
                ? 'bg-yellow-500/20 text-yellow-400' 
                : 'bg-green-500/20 text-green-400'
            }`}>
              {isSaving ? 'Saving...' : formatLastSaved()}
            </span>
          </div>

          {/* Auto-run toggle */}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={autoRun}
              onChange={(e) => setAutoRun(e.target.checked)}
              className="w-4 h-4 rounded"
            />
            <span className="text-sm text-gray-300">Auto-Run</span>
          </label>

          {/* Session recovery button */}
          {hasSavedSession && (
            <button
              onClick={() => setShowSessionModal(true)}
              className="bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 px-3 py-1.5 rounded text-sm font-medium transition-colors border border-blue-500/30"
              title="View saved sessions"
            >
              📂 Sessions
            </button>
          )}

          {/* Save/Load buttons */}
          <button
            onClick={handleSaveProject}
            className="bg-gray-600 hover:bg-gray-700 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
            title="Save Project"
          >
            Save
          </button>
          <button
            onClick={handleLoadProject}
            className="bg-gray-600 hover:bg-gray-700 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
            title="Load Project"
          >
            Load
          </button>
          <button
            onClick={handleClearCanvas}
            className="bg-red-500 hover:bg-red-600 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
            title="Clear Canvas"
          >
            Clear
          </button>
          <button
            onClick={handleSetApiKey}
            className="bg-gray-600 hover:bg-gray-700 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
            title="Set API Key"
          >
            API Key
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div
        ref={reactFlowWrapper}
        className="flex-1"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onInit={setReactFlowInstance}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          fitView
          deleteKeyCode="Delete"
          style={{ background: '#1e1e1e' }}
        >
          <Background color="#3d3d3d" gap={16} />
          <Controls />
          <MiniMap
            nodeColor="#3d3d3d"
            maskColor="#1e1e1e"
            style={{
              background: '#2d2d2d',
              border: '1px solid #3d3d3d',
            }}
          />
        </ReactFlow>

        {/* Drag overlay */}
        {isDragging && (
          <div className="fixed inset-0 bg-blue-500/10 flex items-center justify-center pointer-events-none z-50">
            <div className="bg-blue-500 text-white px-6 py-3 rounded-lg font-medium shadow-lg">
              Drop to Load Project
            </div>
          </div>
        )}
      </div>

      {/* Session Recovery Modal */}
      {showSessionModal && (
        <SessionRecoveryModal
          onRestore={handleRestoreSession}
          onDismiss={() => setShowSessionModal(false)}
          onClear={async (sessionId) => {
            await indexedDBService.deleteSession(sessionId);
            if (sessionId === 'current-session') {
              setLastSavedTime(null);
              setHasSavedSession(false);
            }
          }}
        />
      )}
    </div>
  );
}
```

---

## Testing Checklist

### IndexedDB Service
- [ ] Database initializes correctly
- [ ] Sessions can be saved
- [ ] Sessions can be loaded
- [ ] All sessions can be retrieved
- [ ] Sessions can be deleted
- [ ] Database size can be calculated
- [ ] Service handles errors gracefully

### Auto-Save Hook
- [ ] Auto-saves every 30 seconds
- [ ] Debounces saves to avoid excessive writes
- [ ] Shows correct last saved time
- [ ] Saves on node/edge changes
- [ ] Can be disabled
- [ ] Manual save works
- [ ] Clear session works

### Session Recovery UI
- [ ] Modal displays correctly
- [ ] Shows all saved sessions
- [ ] Sessions display metadata correctly
- [ ] Restore button works
- [ ] Delete button works
- [ ] Timestamps format correctly
- [ ] Modal closes on dismiss
- [ ] Empty state displays correctly

### Integration
- [ ] Auto-save status displays in toolbar
- [ ] Sessions button appears when session exists
- [ ] Session recovery prompt on app load
- [ ] Manual save still works
- [ ] Clear canvas clears saved session
- [ ] Performance is acceptable

---

## Troubleshooting

### Issue: IndexedDB not available
**Solution**: Check browser compatibility. IndexedDB is supported in all modern browsers. Provide fallback to localStorage if needed.

### Issue: Auto-save not working
**Solution**: Check that `enabled` prop is true and that interval is set correctly. Check browser console for errors.

### Issue: Session not restoring correctly
**Solution**: Ensure node data is properly decorated with callbacks after loading. Check that node types are registered correctly.

### Issue: Database quota exceeded
**Solution**: Implement cleanup of old sessions or compress data. IndexedDB has a quota limit that varies by browser.

---

## Best Practices

1. **Debouncing**: Always debounce auto-save to avoid excessive writes
2. **Error Handling**: Wrap all IndexedDB operations in try-catch blocks
3. **Cleanup**: Provide option to clear old sessions
4. **User Feedback**: Show clear indicators of save status
5. **Backup**: Keep manual save/export as backup option
6. **Versioning**: Include version in session metadata for future compatibility

---

## Next Steps

After completing this module:
1. Test auto-save extensively
2. Verify session recovery works correctly
3. Check performance with large workflows
4. Add unit tests for IndexedDB service
5. Implement session compression if needed
6. Proceed to Module 5: Multi-Modal Enhancements
