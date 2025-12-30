# Module 1: Glassmorphism UI & Animated Edges Implementation Guide

## Overview
This guide provides step-by-step instructions for implementing modern Glassmorphism styling and animated edge data flow in NeuroFlow Canvas.

## Prerequisites
- Existing NeuroFlow Canvas project
- Framer Motion already installed (v12.23.26)
- Tailwind CSS configured

---

## Part 1: Glassmorphism Node Styling

### Step 1: Create Base Styles File
Create `styles/glassmorphism.css`:

```css
/* Glassmorphism base styles */
.glass-node {
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  border-radius: 12px;
  transition: all 0.3s ease;
}

.glass-node:hover {
  border-color: rgba(255, 255, 255, 0.3);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.4);
}

.glass-node.selected {
  border-color: rgba(59, 130, 246, 0.8);
  box-shadow: 0 0 20px rgba(59, 130, 246, 0.3);
}

.glass-node.loading {
  animation: pulse-glow 2s ease-in-out infinite;
}

.glass-node-header {
  background: rgba(255, 255, 255, 0.15);
  border-bottom: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 12px 12px 0 0;
}

.glass-node-content {
  background: rgba(0, 0, 0, 0.2);
  border-radius: 0 0 12px 12px;
}

@keyframes pulse-glow {
  0%, 100% {
    box-shadow: 0 0 10px rgba(59, 130, 246, 0.3);
    border-color: rgba(59, 130, 246, 0.5);
  }
  50% {
    box-shadow: 0 0 25px rgba(59, 130, 246, 0.6);
    border-color: rgba(59, 130, 246, 0.8);
  }
}

/* Handle styling */
.glass-handle {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: rgba(59, 130, 246, 0.8);
  border: 2px solid rgba(255, 255, 255, 0.9);
  transition: all 0.2s ease;
}

.glass-handle:hover {
  transform: scale(1.3);
  background: rgba(59, 130, 246, 1);
}

.glass-handle.target {
  background: rgba(34, 197, 94, 0.8);
}

.glass-handle.source {
  background: rgba(59, 130, 246, 0.8);
}
```

### Step 2: Update UniversalAINode with Glassmorphism
Modify `components/nodes/UniversalAINode.tsx`:

```typescript
import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { Handle, Position, NodeProps, useReactFlow, useEdges } from 'reactflow';
import { marked } from 'marked';
import { motion } from 'framer-motion';
import {
  generateText,
  analyzeVision,
  generateImage
} from '../../services/geminiService';
import type {
  NodeData,
  AIMode,
  AspectRatio,
  FileData,
  VariableMap
} from '../../types';

// Import glassmorphism styles
import '../../styles/glassmorphism.css';

export default function UniversalAINode({ data, id, selected }: NodeProps<NodeData>) {
  const [mode, setMode] = useState<AIMode>((data.nodeType as AIMode) || 'text');
  const [prompt, setPrompt] = useState(data.prompt || '');
  const [isEditingLabel, setIsEditingLabel] = useState(false);
  const [labelValue, setLabelValue] = useState(data.label || 'AI Processor');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(data.aspectRatio || '1:1');
  const [useSearch, setUseSearch] = useState(data.useSearch || false);
  const [syncEnabled, setSyncEnabled] = useState(data.syncEnabled || false);
  const [loading, setLoading] = useState(data.loading || false);
  const [error, setError] = useState(data.error || '');
  const [preview, setPreview] = useState(data.value || '');
  const [sources, setSources] = useState(data.sources || []);
  const [insertPosition, setInsertPosition] = useState<number | null>(null);
  const promptRef = useRef<HTMLTextAreaElement>(null);

  const { getNodes, getEdges } = useReactFlow();
  const edges = useEdges();

  // Resolve variables from connected nodes
  const variables = useMemo<VariableMap>(() => {
    const incomingEdges = edges.filter(e => e.target === id);
    const vars: VariableMap = {};
    
    incomingEdges.forEach(edge => {
      const sourceNode = getNodes().find(n => n.id === edge.source);
      if (sourceNode && sourceNode.data.label) {
        const label = sourceNode.data.label;
        if (sourceNode.data.files && sourceNode.data.files.length > 0) {
          vars[label] = sourceNode.data.files;
        } else if (sourceNode.data.value) {
          vars[label] = sourceNode.data.value;
        }
      }
    });
    
    return vars;
  }, [id, edges, getNodes]);

  // Insert variable into prompt
  const handleInsertVariable = useCallback((label: string) => {
    if (promptRef.current) {
      const textarea = promptRef.current;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const text = prompt;
      const variable = `{{${label}}}`;
      
      const newPrompt = text.substring(0, start) + variable + text.substring(end);
      setPrompt(newPrompt);
      
      if (data.onDataUpdate) {
        data.onDataUpdate(id, { prompt: newPrompt });
      }
      
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start + variable.length, start + variable.length);
      }, 0);
    }
  }, [prompt, id, data]);

  // Resolve variables in prompt
  const resolvePrompt = useCallback((text: string): string => {
    return text.replace(/\{\{(\w+)\}\}/g, (match, label) => {
      const value = variables[label];
      if (typeof value === 'string') {
        return value;
      } else if (Array.isArray(value)) {
        return value.map(f => `[File: ${f.name}]`).join(', ');
      }
      return match;
    });
  }, [variables]);

  // Handle RUN
  const handleRun = useCallback(async () => {
    setLoading(true);
    setError('');
    setPreview('');
    setSources([]);

    if (data.onDataUpdate) {
      data.onDataUpdate(id, { loading: true, error: '', value: '', sources: [] });
    }

    try {
      const resolvedPrompt = resolvePrompt(prompt);

      switch (mode) {
        case 'text': {
          const result = await generateText(resolvedPrompt, { useSearch });
          setPreview(result.text);
          setSources(result.sources || []);
          if (data.onDataUpdate) {
            data.onDataUpdate(id, {
              value: result.text,
              sources: result.sources,
              loading: false
            });
          }
          break;
        }
        case 'vision': {
          const imageValue = Object.values(variables).find(v =>
            typeof v === 'string' && v.startsWith('data:image/')
          );
          
          if (!imageValue) {
            throw new Error('No image connected. Please connect a FileInput node with an image.');
          }
          
          const imageInput = Array.isArray(imageValue) ? imageValue[0] : imageValue;
          const result = await analyzeVision(imageInput, resolvedPrompt);
          setPreview(result.text);
          if (data.onDataUpdate) {
            data.onDataUpdate(id, { value: result.text, loading: false });
          }
          break;
        }
        case 'image': {
          const optionalImage = Object.values(variables).find(v => 
            typeof v === 'string' && v.startsWith('data:image/')
          ) as string | undefined;
          
          const result = await generateImage(resolvedPrompt, {
            aspectRatio,
            optionalImage,
            useSearch
          });
          setPreview(result.image);
          if (data.onDataUpdate) {
            data.onDataUpdate(id, { value: result.image, loading: false });
          }
          break;
        }
        default:
          throw new Error(`Mode ${mode} not implemented yet`);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      setError(errorMessage);
      if (data.onDataUpdate) {
        data.onDataUpdate(id, { error: errorMessage, loading: false });
      }
    } finally {
      setLoading(false);
    }
  }, [mode, prompt, aspectRatio, useSearch, variables, id, data, resolvePrompt]);

  // Handle label changes
  const handleLabelChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setLabelValue(e.target.value);
  }, []);

  const handleLabelBlur = useCallback(() => {
    setIsEditingLabel(false);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { label: labelValue });
    }
  }, [id, labelValue, data]);

  const handleLabelKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleLabelBlur();
    }
  }, [handleLabelBlur]);

  // Handle prompt changes
  const handlePromptChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setPrompt(e.target.value);
  }, []);

  const handlePromptBlur = useCallback(() => {
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { prompt });
    }
  }, [id, prompt, data]);

  // Handle delete
  const handleDelete = useCallback(() => {
    if (data.onDelete) {
      data.onDelete(id);
    }
  }, [id, data]);

  // Mode-specific UI
  const renderModeSpecificOptions = () => {
    switch (mode) {
      case 'text':
        return (
          <div className="flex items-center gap-2 mb-3">
            <input
              type="checkbox"
              id={`search-${id}`}
              checked={useSearch}
              onChange={(e) => {
                setUseSearch(e.target.checked);
                if (data.onDataUpdate) {
                  data.onDataUpdate(id, { useSearch: e.target.checked });
                }
              }}
              className="w-4 h-4 rounded"
            />
            <label htmlFor={`search-${id}`} className="text-sm text-gray-300">
              Web Search
            </label>
          </div>
        );
      case 'image':
        return (
          <div className="space-y-3 mb-3">
            <div>
              <label className="text-xs text-gray-400 block mb-1">Aspect Ratio:</label>
              <select
                value={aspectRatio}
                onChange={(e) => {
                  setAspectRatio(e.target.value as AspectRatio);
                  if (data.onDataUpdate) {
                    data.onDataUpdate(id, { aspectRatio: e.target.value as AspectRatio });
                  }
                }}
                className="w-full bg-black/30 text-gray-200 text-sm p-2 rounded border border-white/20 focus:border-blue-500 focus:outline-none"
              >
                <option value="1:1">1:1 (Square)</option>
                <option value="3:4">3:4 (Portrait)</option>
                <option value="4:3">4:3 (Landscape)</option>
                <option value="9:16">9:16 (Mobile Portrait)</option>
                <option value="16:9">16:9 (Widescreen)</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id={`image-search-${id}`}
                checked={useSearch}
                onChange={(e) => {
                  setUseSearch(e.target.checked);
                  if (data.onDataUpdate) {
                    data.onDataUpdate(id, { useSearch: e.target.checked });
                  }
                }}
                className="w-4 h-4 rounded"
              />
              <label htmlFor={`image-search-${id}`} className="text-sm text-gray-300">
                Web Search
              </label>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
      className={`react-flow__node-default glass-node ${selected ? 'selected' : ''} ${loading ? 'loading' : ''}`}
      style={{
        minWidth: '380px',
        maxWidth: '520px',
        padding: '0',
      }}
    >
      {/* Header */}
      <div className="glass-node-header flex items-center justify-between px-4 py-2">
        {isEditingLabel ? (
          <input
            type="text"
            value={labelValue}
            onChange={handleLabelChange}
            onBlur={handleLabelBlur}
            onKeyDown={handleLabelKeyDown}
            className="bg-transparent text-white font-semibold text-sm outline-none w-full"
            autoFocus
          />
        ) : (
          <span
            className="text-white font-semibold text-sm cursor-pointer hover:text-blue-400"
            onClick={() => setIsEditingLabel(true)}
          >
            {data.label || 'AI Processor'}
          </span>
        )}
        <button
          onClick={handleDelete}
          className="text-gray-400 hover:text-red-500 transition-colors ml-2 text-lg font-bold"
          title="Delete node"
        >
          ×
        </button>
      </div>

      {/* Content */}
      <div className="glass-node-content p-4">
        {/* Mode Selector */}
        <div className="mb-3">
          <label className="text-xs text-gray-400 block mb-1">Mode:</label>
          <select
            value={mode}
            onChange={(e) => {
              setMode(e.target.value as AIMode);
              if (data.onDataUpdate) {
                data.onDataUpdate(id, { nodeType: e.target.value as AIMode });
              }
            }}
            className="w-full bg-black/30 text-gray-200 text-sm p-2 rounded border border-white/20 focus:border-blue-500 focus:outline-none"
          >
            <option value="text">Text Generation</option>
            <option value="vision">Vision Analysis</option>
            <option value="image">Image Generation</option>
            <option value="docx" disabled>DOCX Generation (Coming Soon)</option>
            <option value="pdf" disabled>PDF Generation (Coming Soon)</option>
          </select>
        </div>

        {/* Auto-run */}
        <div className="flex items-center gap-2 mb-3">
          <input
            type="checkbox"
            id={`auto-run-${id}`}
            checked={syncEnabled}
            onChange={(e) => {
              setSyncEnabled(e.target.checked);
              if (data.onDataUpdate) {
                data.onDataUpdate(id, { syncEnabled: e.target.checked });
              }
            }}
            className="w-4 h-4 rounded"
          />
          <label htmlFor={`auto-run-${id}`} className="text-sm text-gray-300">
            Auto-run
          </label>
        </div>

        {/* Mode-specific options */}
        {renderModeSpecificOptions()}

        {/* Connected Variables */}
        {Object.keys(variables).length > 0 && (
          <div className="mb-3">
            <label className="text-xs text-gray-400 block mb-1">Connected Variables:</label>
            <div className="flex flex-wrap gap-2">
              {Object.keys(variables).map(label => (
                <button
                  key={label}
                  onClick={() => handleInsertVariable(label)}
                  className="bg-blue-500/20 text-blue-400 text-xs px-2 py-1 rounded hover:bg-blue-500/30 transition-colors border border-blue-500/30"
                  title={`Insert {{${label}}}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Prompt */}
        <div className="mb-3">
          <label className="text-xs text-gray-400 block mb-1">
            {mode === 'vision' ? 'Analysis Prompt:' : 'Prompt:'}
          </label>
          <textarea
            ref={promptRef}
            value={prompt}
            onChange={handlePromptChange}
            onBlur={handlePromptBlur}
            placeholder={mode === 'vision' ? 'Describe what to analyze...' : 'Enter your prompt...'}
            className="w-full h-24 bg-black/30 text-gray-200 text-sm p-3 rounded border border-white/20 focus:border-blue-500 focus:outline-none resize-y"
            style={{ fontFamily: 'Inter, sans-serif' }}
          />
        </div>

        {/* RUN Button */}
        <motion.button
          onClick={handleRun}
          disabled={loading || !prompt.trim()}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="w-full bg-blue-500/80 text-white py-2 rounded font-semibold text-sm hover:bg-blue-600/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors backdrop-blur-sm"
        >
          {loading ? 'Processing...' : 'RUN'}
        </motion.button>

        {/* Error */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-3 p-2 bg-red-500/20 border border-red-500/50 rounded text-red-400 text-xs backdrop-blur-sm"
          >
            {error}
          </motion.div>
        )}

        {/* Preview */}
        {preview && !loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-3 pt-3 border-t border-white/20"
          >
            <label className="text-xs text-gray-400 block mb-2">Preview:</label>
            {mode === 'image' ? (
              <div className="bg-black/30 rounded overflow-hidden">
                <img
                  src={preview}
                  alt="Generated preview"
                  className="w-full h-40 object-contain"
                />
              </div>
            ) : (
              <div className="max-h-48 overflow-y-auto bg-black/30 rounded p-3">
                <div
                  className="markdown-body text-sm"
                  dangerouslySetInnerHTML={{ __html: marked.parse(preview) as string }}
                />
              </div>
            )}
          </motion.div>
        )}

        {/* Sources */}
        {sources && sources.length > 0 && (
          <div className="mt-3 pt-3 border-t border-white/20">
            <label className="text-xs text-gray-400 block mb-2">Sources:</label>
            <div className="flex flex-wrap gap-2">
              {sources.map((source, index) => (
                <a
                  key={index}
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block bg-blue-500/20 text-blue-400 text-xs px-2 py-1 rounded hover:bg-blue-500/30 transition-colors border border-blue-500/30"
                >
                  {source.title}
                </a>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Handles */}
      <Handle
        type="target"
        position={Position.Left}
        className="glass-handle target"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="glass-handle source"
      />
    </motion.div>
  );
}
```

### Step 3: Update Other Nodes
Apply similar glassmorphism styling to:
- `TextInputNode.tsx`
- `FileInputNode.tsx`
- `DocxComposerNode.tsx`
- `ViewerNodes.tsx`

Key changes:
1. Import `glassmorphism.css`
2. Wrap node in `motion.div`
3. Replace `bg-[#2d2d2d]` with `glass-node` class
4. Replace `bg-[#3d3d3d]` header with `glass-node-header`
5. Replace content background with `glass-node-content`
6. Update input backgrounds to `bg-black/30`
7. Update borders to `border-white/20`
8. Add loading state animation

---

## Part 2: Animated Edge Data Flow

### Step 1: Create Animated Edge Component
Create `components/edges/AnimatedEdge.tsx`:

```typescript
import React, { memo, useCallback, useState, useEffect } from 'react';
import { EdgeProps, useReactFlow } from 'reactflow';
import { motion } from 'framer-motion';

interface AnimatedEdgeProps extends EdgeProps {
  isTransmitting?: boolean;
  transmissionProgress?: number;
}

export default memo(function AnimatedEdge({
  id,
  source,
  target,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  data,
  isTransmitting = false,
}: AnimatedEdgeProps) {
  const { deleteElements } = useReactFlow();
  const [progress, setProgress] = useState(0);

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  // Animate transmission progress
  useEffect(() => {
    if (isTransmitting) {
      setProgress(0);
      const interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 100) {
            return 0;
          }
          return prev + 2;
        });
      }, 20);
      return () => clearInterval(interval);
    } else {
      setProgress(0);
    }
  }, [isTransmitting]);

  const handleDelete = useCallback(() => {
    deleteElements({ edges: [{ id }] });
  }, [id, deleteElements]);

  return (
    <>
      {/* Base path */}
      <path
        id={id}
        style={{
          ...style,
          stroke: isTransmitting ? '#3b82f6' : '#6b7280',
          strokeWidth: 2,
          fill: 'none',
        }}
        className="react-flow__edge-path"
        d={edgePath}
      />

      {/* Animated particle */}
      {isTransmitting && (
        <motion.circle
          r={4}
          fill="#3b82f6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{
            filter: 'drop-shadow(0 0 4px rgba(59, 130, 246, 0.8))',
          }}
        >
          <animateMotion
            dur="1s"
            repeatCount="indefinite"
            path={edgePath}
          />
        </motion.circle>
      )}

      {/* Delete button */}
      <div
        style={{
          position: 'absolute',
          transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
          pointerEvents: 'all',
        }}
        className="nodrag nopan"
      >
        <motion.button
          onClick={handleDelete}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          className="bg-red-500/80 hover:bg-red-600/80 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold shadow-lg backdrop-blur-sm transition-colors"
          title="Delete edge"
        >
          ×
        </motion.button>
      </div>
    </>
  );
});

// Helper function to calculate bezier path
function getBezierPath({
  sourceX,
  sourceY,
  sourcePosition,
  targetX,
  targetY,
  targetPosition,
}: {
  sourceX: number;
  sourceY: number;
  sourcePosition: any;
  targetX: number;
  targetY: number;
  targetPosition: any;
}): [string, number, number] {
  const [sourceControlX, sourceControlY] = getControlPoint({
    x: sourceX,
    y: sourceY,
    position: sourcePosition,
  });
  const [targetControlX, targetControlY] = getControlPoint({
    x: targetX,
    y: targetY,
    position: targetPosition,
  });

  const d = `M ${sourceX},${sourceY} C ${sourceControlX},${sourceControlY} ${targetControlX},${targetControlY} ${targetX},${targetY}`;

  const labelX = (sourceX + targetX) / 2;
  const labelY = (sourceY + targetY) / 2;

  return [d, labelX, labelY];
}

function getControlPoint({
  x,
  y,
  position,
}: {
  x: number;
  y: number;
  position: any;
}): [number, number] {
  const offset = 50;
  
  switch (position) {
    case 'top':
      return [x, y - offset];
    case 'right':
      return [x + offset, y];
    case 'bottom':
      return [x, y + offset];
    case 'left':
      return [x - offset, y];
    default:
      return [x, y];
  }
}
```

### Step 2: Update App.tsx to Use Animated Edge
Modify `App.tsx`:

```typescript
// Import AnimatedEdge
import AnimatedEdge from './components/edges/AnimatedEdge';

// Update edgeTypes configuration
const edgeTypes = {
  button: AnimatedEdge,  // Use AnimatedEdge instead of ButtonEdge
};

// Add state for tracking transmitting edges
const [transmittingEdges, setTransmittingEdges] = useState<Set<string>>(new Set());

// Update onConnect to track transmission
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

// Update nodes to trigger edge animations
// In decorateNode function, modify onDataUpdate to trigger edge animations
const decorateNode = useCallback((node: Node): Node => {
  return {
    ...node,
    data: {
      ...node.data,
      onDataUpdate: (nodeId: string, data: Partial<NodeData>) => {
        // Find outgoing edges and trigger animation
        const outgoingEdges = edges.filter(e => e.source === nodeId);
        const edgeIds = new Set(outgoingEdges.map(e => e.id));
        setTransmittingEdges(edgeIds);

        // Stop animation after 1 second
        setTimeout(() => {
          setTransmittingEdges(new Set());
        }, 1000);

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
}, [setNodes, setEdges, edges]);

// Update ReactFlow component to pass transmitting state
<ReactFlow
  nodes={nodes}
  edges={edges.map(edge => ({
    ...edge,
    data: {
      ...edge.data,
      isTransmitting: transmittingEdges.has(edge.id)
    }
  }))}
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
```

---

## Testing Checklist

### Glassmorphism Styling
- [ ] Nodes have semi-transparent background
- [ ] Backdrop blur effect is visible
- [ ] Borders are subtle and semi-transparent
- [ ] Hover effects work smoothly
- [ ] Selected state shows blue glow
- [ ] Loading state shows pulsing animation
- [ ] Handles are styled correctly
- [ ] Inputs and selects have glassmorphism styling

### Animated Edges
- [ ] Edges are gray when idle
- [ ] Edges turn blue when transmitting
- [ ] Animated particle flows along the path
- [ ] Animation stops after transmission
- [ ] Delete button works correctly
- [ ] Multiple edges can animate simultaneously
- [ ] Performance is acceptable with many edges

### Cross-Browser Compatibility
- [ ] Works in Chrome/Edge
- [ ] Works in Firefox
- [ ] Works in Safari
- [ ] Backdrop filter has fallback for unsupported browsers

---

## Troubleshooting

### Issue: Backdrop blur not working in Firefox
**Solution**: Add `-webkit-backdrop-filter` and provide fallback styling without blur.

### Issue: Edge animation not triggering
**Solution**: Check that `isTransmitting` prop is being passed correctly and that the edge data is being updated.

### Issue: Performance issues with many nodes
**Solution**: 
- Use `React.memo` for node components
- Implement virtual scrolling if needed
- Debounce edge animations
- Use CSS transforms instead of layout changes

---

## Next Steps
After completing this module:
1. Test all existing nodes with new styling
2. Verify edge animations work correctly
3. Check performance with large workflows
4. Gather user feedback on visual design
5. Proceed to Module 2: Logic Nodes
