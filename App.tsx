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
  SelectionMode,
} from 'reactflow';
import 'reactflow/dist/style.css';
import TextInputNode from './components/nodes/TextInputNode';
import FileInputNode from './components/nodes/FileInputNode';
import UniversalAINode from './components/nodes/UniversalAINode';
import { TextViewer, ImageViewer, HTMLViewer } from './components/nodes/ViewerNodes';
import PromptViewer from './components/nodes/PromptViewer';
import DocxComposerNode from './components/nodes/DocxComposerNode';
import ConditionNode from './components/nodes/ConditionNode';
import WebhookNode from './components/nodes/WebhookNode';
import VariableNode from './components/nodes/VariableNode';
import VectorStoreNode from './components/nodes/VectorStoreNode';
import OCRNode from './components/nodes/OCRNode';
import MemoryNode from './components/nodes/MemoryNode';
import AnimatedEdge from './components/edges/AnimatedEdge';
import SessionRecoveryModal from './components/SessionRecoveryModal';
import APIKeyManager from './components/APIKeyManager';
import Settings from './components/Settings';
import ContextMenu from './components/ContextMenu';
import { initializeGemini } from './services/geminiService';
import { useAutoSave } from './hooks/useAutoSave';
import { indexedDBService } from './services/indexedDBService';
import { secureStorageService } from './services/secureStorageService';
import type { NodeData, ProjectState, NeuroFlowSession, ContextMenuState } from './types';

// Node types configuration
const nodeTypes = {
  textInput: TextInputNode,
  fileInput: FileInputNode,
  universalAI: UniversalAINode,
  textViewer: TextViewer,
  imageViewer: ImageViewer,
  htmlViewer: HTMLViewer,
  promptViewer: PromptViewer,
  docxComposer: DocxComposerNode,
  condition: ConditionNode,
  webhook: WebhookNode,
  variable: VariableNode,
  vectorStore: VectorStoreNode,
  ocr: OCRNode,
  memory: MemoryNode,
};

// Edge types configuration
const edgeTypes = {
  animated: AnimatedEdge,
};

export default function App() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  
  // Handle node resize - updates both position and style dimensions
  const handleNodeResize = useCallback((nodeId: string, params: { x: number; y: number; width: number; height: number }) => {
    setNodes((nds) =>
      nds.map((n) =>
        n.id === nodeId
          ? {
              ...n,
              position: { x: params.x, y: params.y },
              data: { ...n.data, width: params.width, height: params.height },
              style: {
                ...n.style,
                width: params.width,
                height: params.height
              }
            }
          : n
      )
    );
  }, [setNodes]);
  const [autoRun, setAutoRun] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showSessionModal, setShowSessionModal] = useState(false);
  const [showAPIKeyManager, setShowAPIKeyManager] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    show: false,
    x: 0,
    y: 0
  });
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [snapGrid, setSnapGrid] = useState<[number, number]>([20, 20]);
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
    nodes: nodes as any,
    edges: edges as any,
    autoRun,
    interval: 30000, // 30 seconds
    enabled: true
  });

  // Initialize Gemini API key and check for saved session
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

  // Check if a node can be deleted
  const canDeleteNode = useCallback((nodeId: string): boolean => {
    const connectedEdges = edges.filter(
      e => e.source === nodeId || e.target === nodeId
    );
    return connectedEdges.length === 0;
  }, [edges]);

  // Check if a group of nodes can be deleted
  const canDeleteGroup = useCallback((nodeIds: string[]): boolean => {
    const nodeSet = new Set(nodeIds);
    
    // Check for external edges
    const hasExternalEdge = edges.some(edge => {
      const sourceInGroup = nodeSet.has(edge.source);
      const targetInGroup = nodeSet.has(edge.target);
      // External edge: one endpoint in group, one outside
      return (sourceInGroup && !targetInGroup) || (!sourceInGroup && targetInGroup);
    });
    
    return !hasExternalEdge;
  }, [edges]);

  // Smart delete handler
  const handleDelete = useCallback(() => {
    const selectedNodes = nodes.filter(n => n.selected);
    const selectedEdges = edges.filter(e => e.selected);
    
    // Handle edge deletion
    if (selectedEdges.length > 0) {
      setEdges(eds => eds.filter(e => !e.selected));
      return;
    }
    
    // Handle node deletion
    if (selectedNodes.length === 0) return;
    
    if (selectedNodes.length === 1) {
      // Single node deletion
      const nodeId = selectedNodes[0].id;
      if (!canDeleteNode(nodeId)) {
        alert('Kérlek, előbb szüntesd meg a kapcsolatokat!');
        return;
      }
      
      setNodes(nds => nds.filter(n => n.id !== nodeId));
      setEdges(eds => eds.filter(e => e.source !== nodeId && e.target !== nodeId));
    } else {
      // Group deletion
      const nodeIds = selectedNodes.map(n => n.id);
      if (!canDeleteGroup(nodeIds)) {
        alert('Kérlek, előbb szüntesd meg a külső kapcsolatokat!');
        return;
      }
      
      setNodes(nds => nds.filter(n => !nodeIds.includes(n.id)));
      setEdges(eds => eds.filter(e =>
        !nodeIds.includes(e.source) && !nodeIds.includes(e.target)
      ));
    }
  }, [nodes, edges, canDeleteNode, canDeleteGroup, setNodes, setEdges]);

  // Decorate nodes with callbacks
  const decorateNode = useCallback((node: Node): Node => {
    return {
      ...node,
      data: {
        ...node.data,
        onDataUpdate: (nodeId: string, data: Partial<NodeData>) => {
          setNodes((nds) => {
            // Update the current node
            const updatedNodes = nds.map((n) =>
              n.id === nodeId
                ? { ...n, data: { ...n.data, ...data } }
                : n
            );
            
            // If this is an AI node and value changed, update connected nodes
            if (node.type === 'universalAI' && data.value !== undefined) {
              console.log('[App] AI node value updated, propagating to connected nodes:', nodeId);
              console.log('[App] Value length:', data.value ? data.value.length : 0);
              
              // Find outgoing edges from this node using setEdges to get current edges
              setEdges((currentEdges) => {
                const outgoingEdges = currentEdges.filter((e: Edge) => e.source === nodeId);
                console.log('[App] Outgoing edges:', outgoingEdges.length);
                
                // Update connected viewer nodes
                outgoingEdges.forEach((edge: Edge) => {
                  const targetNode = updatedNodes.find((n: Node) => n.id === edge.target);
                  console.log('[App] Target node:', targetNode?.type, edge.target);
                  if (targetNode && (targetNode.type === 'textViewer' || targetNode.type === 'htmlViewer' || targetNode.type === 'imageViewer')) {
                    console.log('[App] Updating viewer node with value');
                    // Update the target node in the same batch
                    const index = updatedNodes.findIndex((n: Node) => n.id === edge.target);
                    if (index !== -1) {
                      updatedNodes[index] = {
                        ...updatedNodes[index],
                        data: { ...updatedNodes[index].data, value: data.value }
                      };
                      console.log('[App] Viewer node updated successfully');
                    }
                  }
                });
                
                return currentEdges; // Don't modify edges
              });
            }
            
            return updatedNodes;
          });
        },
        onResize: handleNodeResize,
        onDelete: (nodeId: string) => {
          // Check if node can be deleted
          if (!canDeleteNode(nodeId)) {
            alert('Kérlek, előbb szüntesd meg a kapcsolatokat!');
            return;
          }
          setNodes((nds) => nds.filter((n) => n.id !== nodeId));
          setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId));
        },
      },
    };
  }, [setNodes, setEdges, canDeleteNode, handleNodeResize]);

  // Handle new connections
  const onConnect = useCallback(
    (connection: Connection) => {
      const newEdge = {
        ...connection,
        type: 'animated',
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

  const handleAddCondition = useCallback(() => {
    createNode('condition', 'Condition', { x: 400, y: 300 });
  }, [createNode]);

  const handleAddWebhook = useCallback(() => {
    createNode('webhook', 'Webhook', { x: 700, y: 500 });
  }, [createNode]);

  const handleAddVariable = useCallback(() => {
    createNode('variable', 'Variable', { x: 100, y: 400 });
  }, [createNode]);

  const handleAddVectorStore = useCallback(() => {
    createNode('vectorStore', 'Vector Store', { x: 100, y: 500 });
  }, [createNode]);

  const handleAddOCR = useCallback(() => {
    createNode('ocr', 'OCR', { x: 100, y: 600 });
  }, [createNode]);

  const handleAddMemory = useCallback(() => {
    createNode('memory', 'Memory', { x: 100, y: 700 });
  }, [createNode]);

  // Save project
  const handleSaveProject = useCallback(() => {
    const project: ProjectState = {
      nodes: nodes.map(n => ({
        ...n,
        type: n.type || 'textInput', // Ensure type is always defined
        data: {
          ...n.data,
          // Remove callbacks before serialization
          onDataUpdate: undefined,
          onDelete: undefined,
        },
      })),
      edges: edges.map(e => ({
        ...e,
        sourceHandle: e.sourceHandle ?? undefined, // Ensure sourceHandle is not null
        targetHandle: e.targetHandle ?? undefined, // Ensure targetHandle is not null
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

      // Decorate nodes with callbacks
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

        // Validate project structure
        if (!project.nodes || !Array.isArray(project.nodes)) {
          throw new Error('Invalid project file: missing nodes array');
        }
        if (!project.edges || !Array.isArray(project.edges)) {
          throw new Error('Invalid project file: missing edges array');
        }

        // Decorate nodes with callbacks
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

  // API Key handlers
  const handleSetApiKey = useCallback(() => {
    setShowAPIKeyManager(true);
  }, []);

  const handleSettings = useCallback(() => {
    setShowSettings(true);
  }, []);

  const handleSaveAPIKey = useCallback(async (provider: string, apiKey: string) => {
    if (provider === 'gemini') {
      // API key is already stored in secureStorage by APIKeyManager
      // Just initialize Gemini with it
      const storedKey = secureStorageService.getAPIKey('gemini');
      if (storedKey) {
        initializeGemini(storedKey);
      }
    }
    // Other providers are handled by secureStorageService
  }, []);

  const handleSettingsSave = useCallback(() => {
    // Refresh all nodes to reload models from settings
    setNodes([...nodes]);
  }, [nodes, setNodes]);

  // Context menu handlers
  const handleContextMenu = useCallback((event: React.MouseEvent) => {
    event.preventDefault();
    setContextMenu({
      show: true,
      x: event.clientX,
      y: event.clientY
    });
  }, []);

  const handleCanvasClick = useCallback(() => {
    setContextMenu({ show: false, x: 0, y: 0 });
  }, []);

  const handleSelectAll = useCallback(() => {
    setNodes(nds => nds.map(n => ({ ...n, selected: true })));
  }, [setNodes]);

  const handleAutoLayout = useCallback(() => {
    // Import dagre
    import('dagre').then(dagreModule => {
      if (!('graphlib' in dagreModule)) {
        console.error('dagre.graphlib is not available');
        return;
      }
      const g = new (dagreModule as any).graphlib.Graph();
      g.setDefaultEdgeLabel(() => ({}));
      
      // UPDATED: Left-to-Right direction with increased spacing to prevent overlap
      g.setGraph({
        rankdir: 'LR',  // Left to Right
        nodesep: 100,   // Vertical spacing between nodes (increased from 80)
        ranksep: 200    // Horizontal spacing between columns (increased from 150)
      });

      // UPDATED: Use dynamic node size detection with better fallback
      const getActualNodeSize = (node: Node) => {
        // Try to get from node properties first
        if (node.width && node.height) {
          return { width: node.width, height: node.height };
        }
        
        // Try to get from node data
        if (node.data.width && node.data.height) {
          return { width: node.data.width, height: node.data.height };
        }
        
        // Fallback to type-based defaults with larger sizes
        const sizeDefaults: Record<string, { width: number; height: number }> = {
          textInput: { width: 320, height: 200 },
          fileInput: { width: 320, height: 250 },
          universalAI: { width: 380, height: 400 },
          textViewer: { width: 350, height: 200 },
          imageViewer: { width: 320, height: 300 },
          htmlViewer: { width: 400, height: 350 },
          promptViewer: { width: 350, height: 200 },
          docxComposer: { width: 420, height: 400 },
          condition: { width: 300, height: 200 },
          webhook: { width: 400, height: 250 },
          variable: { width: 380, height: 300 },
          vectorStore: { width: 380, height: 300 },
          ocr: { width: 380, height: 300 },
          memory: { width: 380, height: 300 },
        };
        
        return sizeDefaults[node.type || 'textInput'] || { width: 300, height: 200 };
      };

      // Add nodes with dynamic sizes
      nodes.forEach(node => {
        const { width, height } = getActualNodeSize(node);
        g.setNode(node.id, { width, height });
      });

      // Add edges
      edges.forEach(edge => {
        g.setEdge(edge.source, edge.target);
      });

      // Calculate layout
      dagreModule.layout(g);

      // Apply layout with proper centering
      const layoutedNodes = nodes.map(node => {
        const nodeWithPosition = g.node(node.id);
        const { width, height } = getActualNodeSize(node);
        return {
          ...node,
          position: {
            x: nodeWithPosition.x - width / 2,
            y: nodeWithPosition.y - height / 2
          }
        };
      });

      setNodes(layoutedNodes);
    });
  }, [nodes, edges, setNodes]);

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

  // Auto-run cascade effect
  useEffect(() => {
    if (!autoRun) return;

    // Find nodes that changed and have syncEnabled
    const syncNodes = nodes.filter(n => n.data.syncEnabled);
    
    // For each sync node, if its inputs changed, trigger auto-run
    syncNodes.forEach(node => {
      const incomingEdges = edges.filter(e => e.target === node.id);
      const hasInputs = incomingEdges.length > 0;
      
      if (hasInputs && !node.data.loading && node.data.nodeType) {
        // This is a simplified auto-run implementation
        // In production, you'd want debouncing and smart queuing
        console.log('Auto-run triggered for node:', node.id);
      }
    });
  }, [nodes, edges, autoRun]);

  return (
    <div className="w-screen h-screen flex flex-col">
      {/* Toolbar */}
      <div className="bg-[#2d2d2d] border-b border-gray-600 px-4 py-3 flex items-center gap-4 flex-wrap">
        <h1 className="text-white font-bold text-lg mr-4">AI Flow Canvas</h1>
        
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
            onClick={() => createNode('promptViewer', 'Prompt Viewer', { x: 700, y: 350 })}
            className="bg-pink-500 hover:bg-pink-600 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
            title="Add Prompt Viewer"
          >
            + Prompt View
          </button>
          <button
            onClick={handleAddDocxComposer}
            className="bg-orange-500 hover:bg-orange-600 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
            title="Add DOCX Composer"
          >
            + DOCX
          </button>
          <button
            onClick={handleAddCondition}
            className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
            title="Add Condition Node"
          >
            + Condition
          </button>
          <button
            onClick={handleAddWebhook}
            className="bg-pink-500 hover:bg-pink-600 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
            title="Add Webhook Node"
          >
            + Webhook
          </button>
          <button
            onClick={handleAddVariable}
            className="bg-cyan-500 hover:bg-cyan-600 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
            title="Add Variable Node"
          >
            + Variable
          </button>
          <button
            onClick={handleAddVectorStore}
            className="bg-indigo-500 hover:bg-indigo-600 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
            title="Add Vector Store Node"
          >
            + Vector Store
          </button>
          <button
            onClick={handleAddOCR}
            className="bg-teal-500 hover:bg-teal-600 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
            title="Add OCR Node"
          >
            + OCR
          </button>
          <button
            onClick={handleAddMemory}
            className="bg-amber-500 hover:bg-amber-600 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
            title="Add Memory Node"
          >
            + Memory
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

          {/* Snap to grid toggle */}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={snapToGrid}
              onChange={(e) => setSnapToGrid(e.target.checked)}
              className="w-4 h-4 rounded"
            />
            <span className="text-sm text-gray-300">Snap to Grid</span>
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
            onClick={handleSettings}
            className="bg-gray-600 hover:bg-gray-700 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
            title="Settings"
          >
            ⚙️ Settings
          </button>
          <button
            onClick={handleSetApiKey}
            className="bg-gray-600 hover:bg-gray-700 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
            title="Manage API Keys"
          >
            🔑 API Keys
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
          selectionMode={SelectionMode.Partial}
          selectionOnDrag={false}
          panOnDrag={true}
          selectNodesOnDrag={false}
          minZoom={0.1}
          maxZoom={5}
          snapToGrid={snapToGrid}
          snapGrid={snapGrid}
          multiSelectionKeyCode="Control"
          onContextMenu={handleContextMenu}
          onClick={handleCanvasClick}
          onKeyDown={(event) => {
            if (event.key === 'Delete') {
              handleDelete();
            }
          }}
          onNodesDelete={handleDelete}
          style={{ background: '#1e1e1e' }}
        >
          <Background color="#3d3d3d" gap={snapGrid[0]} />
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

        {/* Context Menu */}
        <ContextMenu
          state={contextMenu}
          onClose={() => setContextMenu({ show: false, x: 0, y: 0 })}
          onSelectAll={handleSelectAll}
          onDeleteSelected={handleDelete}
          onAutoLayout={handleAutoLayout}
        />
      </div>

      {/* Session Recovery Modal */}
      {showSessionModal && (
        <SessionRecoveryModal
          onRestore={handleRestoreSession}
          onDismiss={() => setShowSessionModal(false)}
          onClear={async (sessionId) => {
            await indexedDBService.deleteSession(sessionId);
          }}
        />
      )}

      {/* Settings Modal */}
      <Settings
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        onSave={handleSettingsSave}
      />
      {/* API Key Manager Modal */}
      <APIKeyManager
        isOpen={showAPIKeyManager}
        onClose={() => setShowAPIKeyManager(false)}
        onSave={handleSaveAPIKey}
      />
    </div>
  );
}
