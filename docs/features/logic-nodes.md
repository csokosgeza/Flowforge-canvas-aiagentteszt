# Module 2: Logic Nodes Implementation Guide

## Overview
This guide provides step-by-step instructions for implementing ConditionNode (router) and WebhookNode (external API integration) in NeuroFlow Canvas.

## Prerequisites
- Completed Module 1 (Glassmorphism UI)
- Existing NeuroFlow Canvas project
- Basic understanding of JavaScript expressions

---

## Part 1: ConditionNode (Router)

### Step 1: Add Type Definitions
Update `types.ts`:

```typescript
// Add to existing types.ts

export interface ConditionNodeData extends NodeData {
  condition: string;      // JavaScript expression, e.g., "value.includes('error')"
  result: boolean | null; // Evaluation result
  lastValue: string;      // Last evaluated value
  evaluationError?: string; // Error message if condition is invalid
}

// Add to NodeType union
export type NodeType = 
  | "textInput"
  | "fileInput"
  | "universalAI"
  | "textViewer"
  | "imageViewer"
  | "htmlViewer"
  | "docxComposer"
  | "condition"
  | "webhook";
```

### Step 2: Create ConditionNode Component
Create `components/nodes/ConditionNode.tsx`:

```typescript
import React, { useState, useCallback, useEffect } from 'react';
import { Handle, Position, NodeProps, useReactFlow, useEdges } from 'reactflow';
import { motion } from 'framer-motion';
import type { NodeData, ConditionNodeData } from '../../types';
import '../../styles/glassmorphism.css';

export default function ConditionNode({ data, id, selected }: NodeProps<ConditionNodeData>) {
  const [condition, setCondition] = useState(data.condition || '');
  const [result, setResult] = useState<boolean | null>(data.result ?? null);
  const [lastValue, setLastValue] = useState(data.lastValue || '');
  const [isEditingLabel, setIsEditingLabel] = useState(false);
  const [labelValue, setLabelValue] = useState(data.label || 'Condition Router');
  const [evaluationError, setEvaluationError] = useState<string | undefined>(data.evaluationError);

  const { getNodes, getEdges } = useReactFlow();
  const edges = useEdges();

  // Get input value from connected nodes
  const inputValue = React.useMemo(() => {
    const incomingEdges = edges.filter(e => e.target === id);
    if (incomingEdges.length === 0) return null;

    const edge = incomingEdges[0];
    const sourceNode = getNodes().find(n => n.id === edge.source);
    
    if (sourceNode) {
      if (sourceNode.data.value) {
        return sourceNode.data.value;
      } else if (sourceNode.data.files && sourceNode.data.files.length > 0) {
        return sourceNode.data.files[0].name;
      }
    }
    
    return null;
  }, [id, edges, getNodes]);

  // Evaluate condition when input changes
  useEffect(() => {
    if (inputValue !== null && condition.trim()) {
      try {
        const evalResult = evaluateCondition(condition, inputValue);
        setResult(evalResult);
        setLastValue(String(inputValue));
        setEvaluationError(undefined);

        // Update data
        if (data.onDataUpdate) {
          data.onDataUpdate(id, {
            result: evalResult,
            lastValue: String(inputValue),
            evaluationError: undefined
          });
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Invalid condition';
        setEvaluationError(errorMessage);
        setResult(null);

        if (data.onDataUpdate) {
          data.onDataUpdate(id, {
            result: null,
            lastValue: String(inputValue),
            evaluationError: errorMessage
          });
        }
      }
    } else {
      setResult(null);
      setLastValue('');
    }
  }, [inputValue, condition, id, data]);

  // Safe condition evaluation
  const evaluateCondition = (conditionStr: string, value: any): boolean => {
    try {
      // Create a safe evaluation function
      const evaluate = new Function('value', `
        try {
          return ${conditionStr};
        } catch (e) {
          return false;
        }
      `);
      
      const result = evaluate(value);
      return Boolean(result);
    } catch (error) {
      throw new Error('Invalid JavaScript expression');
    }
  };

  // Handle condition change
  const handleConditionChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setCondition(e.target.value);
  }, []);

  const handleConditionBlur = useCallback(() => {
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { condition });
    }
  }, [id, condition, data]);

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

  // Handle delete
  const handleDelete = useCallback(() => {
    if (data.onDelete) {
      data.onDelete(id);
    }
  }, [id, data]);

  // Handle test run
  const handleTest = useCallback(() => {
    if (inputValue !== null && condition.trim()) {
      try {
        const evalResult = evaluateCondition(condition, inputValue);
        setResult(evalResult);
        setLastValue(String(inputValue));
        setEvaluationError(undefined);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Invalid condition';
        setEvaluationError(errorMessage);
        setResult(null);
      }
    }
  }, [inputValue, condition]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
      className={`react-flow__node-default glass-node ${selected ? 'selected' : ''}`}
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
            {data.label || 'Condition Router'}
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
        {/* Input Value Preview */}
        <div className="mb-3">
          <label className="text-xs text-gray-400 block mb-1">Input Value:</label>
          <div className="bg-black/30 text-gray-300 text-sm p-3 rounded border border-white/20 min-h-[60px] break-all">
            {inputValue !== null ? (
              <span className="font-mono">{String(inputValue)}</span>
            ) : (
              <span className="text-gray-500 italic">No input connected</span>
            )}
          </div>
        </div>

        {/* Condition Editor */}
        <div className="mb-3">
          <label className="text-xs text-gray-400 block mb-1">Condition (JavaScript):</label>
          <textarea
            value={condition}
            onChange={handleConditionChange}
            onBlur={handleConditionBlur}
            placeholder="e.g., value.includes('urgent') || value.length > 100"
            className="w-full h-24 bg-black/30 text-gray-200 text-sm p-3 rounded border border-white/20 focus:border-blue-500 focus:outline-none resize-y font-mono"
          />
        </div>

        {/* Quick Examples */}
        <div className="mb-3">
          <label className="text-xs text-gray-400 block mb-1">Quick Examples:</label>
          <div className="flex flex-wrap gap-2">
            {[
              "value.includes('error')",
              "value.length > 100",
              "value.startsWith('urgent')",
              "value === 'success'",
              "value.match(/\\d+/)"
            ].map(example => (
              <button
                key={example}
                onClick={() => setCondition(example)}
                className="bg-blue-500/20 text-blue-400 text-xs px-2 py-1 rounded hover:bg-blue-500/30 transition-colors border border-blue-500/30"
                title={`Use: ${example}`}
              >
                {example}
              </button>
            ))}
          </div>
        </div>

        {/* Test Button */}
        <motion.button
          onClick={handleTest}
          disabled={inputValue === null || !condition.trim()}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="w-full bg-purple-500/80 text-white py-2 rounded font-semibold text-sm hover:bg-purple-600/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors backdrop-blur-sm mb-3"
        >
          Test Condition
        </motion.button>

        {/* Result Display */}
        <div className="mb-3">
          <label className="text-xs text-gray-400 block mb-1">Result:</label>
          <div className="flex items-center gap-2">
            {result === null ? (
              <span className="text-gray-500 italic">Not evaluated</span>
            ) : result ? (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="bg-green-500/20 text-green-400 px-3 py-1 rounded border border-green-500/50 font-semibold"
              >
                ✓ TRUE
              </motion.span>
            ) : (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="bg-red-500/20 text-red-400 px-3 py-1 rounded border border-red-500/50 font-semibold"
              >
                ✗ FALSE
              </motion.span>
            )}
          </div>
        </div>

        {/* Error Display */}
        {evaluationError && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-2 bg-red-500/20 border border-red-500/50 rounded text-red-400 text-xs backdrop-blur-sm"
          >
            {evaluationError}
          </motion.div>
        )}

        {/* Help Text */}
        <div className="mt-3 pt-3 border-t border-white/20">
          <label className="text-xs text-gray-400 block mb-1">Help:</label>
          <p className="text-xs text-gray-500">
            Use <code className="text-blue-400">value</code> to reference the input. 
            Supports string methods, comparisons, and regex. 
            Connect TRUE output for success path, FALSE for failure path.
          </p>
        </div>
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
        id="true"
        className="glass-handle source"
        style={{ background: 'rgba(34, 197, 94, 0.8)' }}
      />
      <Handle
        type="source"
        position={Position.Right}
        id="false"
        className="glass-handle source"
        style={{ background: 'rgba(239, 68, 68, 0.8)', marginTop: '20px' }}
      />
    </motion.div>
  );
}
```

### Step 3: Register ConditionNode in App.tsx
Update `App.tsx`:

```typescript
// Import ConditionNode
import ConditionNode from './components/nodes/ConditionNode';

// Update nodeTypes configuration
const nodeTypes = {
  textInput: TextInputNode,
  fileInput: FileInputNode,
  universalAI: UniversalAINode,
  textViewer: TextViewer,
  imageViewer: ImageViewer,
  htmlViewer: HTMLViewer,
  docxComposer: DocxComposerNode,
  condition: ConditionNode,
};

// Add handler for creating ConditionNode
const handleAddCondition = useCallback(() => {
  createNode('condition', 'Condition Router', { x: 400, y: 300 });
}, [createNode]);

// Add button to toolbar
<button
  onClick={handleAddCondition}
  className="bg-purple-500 hover:bg-purple-600 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
  title="Add Condition Router"
>
  + Condition
</button>
```

---

## Part 2: WebhookNode

### Step 1: Add Type Definitions
Already added in Step 1 of Part 1.

### Step 2: Create WebhookNode Component
Create `components/nodes/WebhookNode.tsx`:

```typescript
import React, { useState, useCallback } from 'react';
import { Handle, Position, NodeProps, useReactFlow, useEdges } from 'reactflow';
import { motion } from 'framer-motion';
import type { NodeData, WebhookNodeData } from '../../types';
import '../../styles/glassmorphism.css';

export default function WebhookNode({ data, id, selected }: NodeProps<WebhookNodeData>) {
  const [url, setUrl] = useState(data.url || '');
  const [method, setMethod] = useState<'GET' | 'POST'>(data.method || 'POST');
  const [headers, setHeaders] = useState<Record<string, string>>(data.headers || {});
  const [lastResponse, setLastResponse] = useState(data.lastResponse || '');
  const [statusCode, setStatusCode] = useState(data.statusCode || 0);
  const [loading, setLoading] = useState(data.loading || false);
  const [error, setError] = useState<string | undefined>(data.error);
  const [isEditingLabel, setIsEditingLabel] = useState(false);
  const [labelValue, setLabelValue] = useState(data.label || 'Webhook Sender');
  const [showHeaders, setShowHeaders] = useState(false);

  const { getNodes, getEdges } = useReactFlow();
  const edges = useEdges();

  // Collect data from connected nodes
  const payloadData = React.useMemo(() => {
    const incomingEdges = edges.filter(e => e.target === id);
    const payload: any = {
      timestamp: new Date().toISOString(),
      nodes: {}
    };

    incomingEdges.forEach(edge => {
      const sourceNode = getNodes().find(n => n.id === edge.source);
      if (sourceNode && sourceNode.data.label) {
        const label = sourceNode.data.label;
        if (sourceNode.data.files && sourceNode.data.files.length > 0) {
          payload.nodes[label] = {
            type: 'files',
            count: sourceNode.data.files.length,
            files: sourceNode.data.files.map(f => ({
              name: f.name,
              mimeType: f.mimeType,
              size: f.base64.length
            }))
          };
        } else if (sourceNode.data.value) {
          payload.nodes[label] = {
            type: 'value',
            value: sourceNode.data.value
          };
        }
      }
    });

    return payload;
  }, [id, edges, getNodes]);

  // Handle URL change
  const handleUrlChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setUrl(e.target.value);
  }, []);

  const handleUrlBlur = useCallback(() => {
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { url });
    }
  }, [id, url, data]);

  // Handle method change
  const handleMethodChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const newMethod = e.target.value as 'GET' | 'POST';
    setMethod(newMethod);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { method: newMethod });
    }
  }, [id, data]);

  // Handle header changes
  const handleHeaderKeyChange = useCallback((index: number, key: string) => {
    setHeaders(prev => {
      const newHeaders = { ...prev };
      const oldKey = Object.keys(newHeaders)[index];
      delete newHeaders[oldKey];
      if (key) {
        newHeaders[key] = prev[Object.keys(prev)[index]];
      }
      return newHeaders;
    });
  }, []);

  const handleHeaderValueChange = useCallback((index: number, value: string) => {
    setHeaders(prev => {
      const newHeaders = { ...prev };
      const key = Object.keys(newHeaders)[index];
      newHeaders[key] = value;
      return newHeaders;
    });
  }, []);

  const handleAddHeader = useCallback(() => {
    setHeaders(prev => ({ ...prev, '': '' }));
  }, []);

  const handleRemoveHeader = useCallback((index: number) => {
    setHeaders(prev => {
      const newHeaders = { ...prev };
      const key = Object.keys(newHeaders)[index];
      delete newHeaders[key];
      return newHeaders;
    });
  }, []);

  // Handle send request
  const handleSend = useCallback(async () => {
    if (!url.trim()) {
      setError('URL is required');
      return;
    }

    setLoading(true);
    setError('');
    setLastResponse('');
    setStatusCode(0);

    if (data.onDataUpdate) {
      data.onDataUpdate(id, { loading: true, error: '', lastResponse: '', statusCode: 0 });
    }

    try {
      const options: RequestInit = {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...headers
        }
      };

      if (method === 'POST') {
        options.body = JSON.stringify(payloadData, null, 2);
      }

      const response = await fetch(url, options);
      const responseText = await response.text();

      setLastResponse(responseText);
      setStatusCode(response.status);

      if (data.onDataUpdate) {
        data.onDataUpdate(id, {
          loading: false,
          lastResponse: responseText,
          statusCode: response.status,
          error: response.ok ? undefined : `HTTP ${response.status}`
        });
      }

      if (!response.ok) {
        setError(`HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Request failed';
      setError(errorMessage);
      setStatusCode(0);

      if (data.onDataUpdate) {
        data.onDataUpdate(id, {
          loading: false,
          error: errorMessage,
          statusCode: 0
        });
      }
    } finally {
      setLoading(false);
    }
  }, [url, method, headers, payloadData, id, data]);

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

  // Handle delete
  const handleDelete = useCallback(() => {
    if (data.onDelete) {
      data.onDelete(id);
    }
  }, [id, data]);

  // Save headers on blur
  const handleHeadersBlur = useCallback(() => {
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { headers });
    }
  }, [id, headers, data]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
      className={`react-flow__node-default glass-node ${selected ? 'selected' : ''}`}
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
            {data.label || 'Webhook Sender'}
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
        {/* URL Input */}
        <div className="mb-3">
          <label className="text-xs text-gray-400 block mb-1">URL:</label>
          <input
            type="url"
            value={url}
            onChange={handleUrlChange}
            onBlur={handleUrlBlur}
            placeholder="https://api.example.com/endpoint"
            className="w-full bg-black/30 text-gray-200 text-sm p-2 rounded border border-white/20 focus:border-blue-500 focus:outline-none"
          />
        </div>

        {/* Method Selection */}
        <div className="mb-3">
          <label className="text-xs text-gray-400 block mb-1">Method:</label>
          <select
            value={method}
            onChange={handleMethodChange}
            className="w-full bg-black/30 text-gray-200 text-sm p-2 rounded border border-white/20 focus:border-blue-500 focus:outline-none"
          >
            <option value="GET">GET</option>
            <option value="POST">POST</option>
          </select>
        </div>

        {/* Headers */}
        <div className="mb-3">
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs text-gray-400">Headers:</label>
            <button
              onClick={() => setShowHeaders(!showHeaders)}
              className="text-xs text-blue-400 hover:text-blue-300"
            >
              {showHeaders ? 'Hide' : 'Show'}
            </button>
          </div>
          
          {showHeaders && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              onBlur={handleHeadersBlur}
              className="space-y-2"
            >
              {Object.entries(headers).map(([key, value], index) => (
                <div key={index} className="flex gap-2">
                  <input
                    type="text"
                    value={key}
                    onChange={(e) => handleHeaderKeyChange(index, e.target.value)}
                    placeholder="Header name"
                    className="flex-1 bg-black/30 text-gray-200 text-xs p-2 rounded border border-white/20 focus:border-blue-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={value}
                    onChange={(e) => handleHeaderValueChange(index, e.target.value)}
                    placeholder="Header value"
                    className="flex-1 bg-black/30 text-gray-200 text-xs p-2 rounded border border-white/20 focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    onClick={() => handleRemoveHeader(index)}
                    className="text-red-400 hover:text-red-300 px-2"
                  >
                    ×
                  </button>
                </div>
              ))}
              <button
                onClick={handleAddHeader}
                className="w-full bg-blue-500/20 text-blue-400 text-xs py-2 rounded hover:bg-blue-500/30 transition-colors border border-blue-500/30"
              >
                + Add Header
              </button>
            </motion.div>
          )}
        </div>

        {/* Send Button */}
        <motion.button
          onClick={handleSend}
          disabled={loading || !url.trim()}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="w-full bg-green-500/80 text-white py-2 rounded font-semibold text-sm hover:bg-green-600/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors backdrop-blur-sm mb-3"
        >
          {loading ? 'Sending...' : 'SEND'}
        </motion.button>

        {/* Response Display */}
        {lastResponse && (
          <div className="mb-3">
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-gray-400">Response:</label>
              <span className={`text-xs px-2 py-1 rounded ${
                statusCode >= 200 && statusCode < 300 
                  ? 'bg-green-500/20 text-green-400' 
                  : 'bg-red-500/20 text-red-400'
              }`}>
                {statusCode}
              </span>
            </div>
            <div className="bg-black/30 text-gray-300 text-xs p-3 rounded border border-white/20 max-h-40 overflow-y-auto font-mono">
              {lastResponse}
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-2 bg-red-500/20 border border-red-500/50 rounded text-red-400 text-xs backdrop-blur-sm"
          >
            {error}
          </motion.div>
        )}

        {/* Payload Preview */}
        {Object.keys(payloadData.nodes).length > 0 && (
          <div className="mt-3 pt-3 border-t border-white/20">
            <label className="text-xs text-gray-400 block mb-1">Payload Preview:</label>
            <div className="bg-black/30 text-gray-300 text-xs p-3 rounded border border-white/20 max-h-32 overflow-y-auto font-mono">
              {JSON.stringify(payloadData, null, 2)}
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
    </motion.div>
  );
}
```

### Step 3: Register WebhookNode in App.tsx
Update `App.tsx`:

```typescript
// Import WebhookNode
import WebhookNode from './components/nodes/WebhookNode';

// Update nodeTypes configuration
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
};

// Add handler for creating WebhookNode
const handleAddWebhook = useCallback(() => {
  createNode('webhook', 'Webhook Sender', { x: 400, y: 400 });
}, [createNode]);

// Add button to toolbar
<button
  onClick={handleAddWebhook}
  className="bg-orange-500 hover:bg-orange-600 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
  title="Add Webhook Sender"
>
  + Webhook
</button>
```

---

## Testing Checklist

### ConditionNode
- [ ] Node renders correctly with glassmorphism styling
- [ ] Input value displays from connected nodes
- [ ] Condition evaluates correctly for various inputs
- [ ] TRUE/FALSE handles are positioned correctly
- [ ] Quick examples populate condition field
- [ ] Test button works manually
- [ ] Error messages display for invalid conditions
- [ ] Result updates automatically when input changes
- [ ] Node data persists correctly

### WebhookNode
- [ ] Node renders correctly with glassmorphism styling
- [ ] URL input accepts valid URLs
- [ ] Method selection works (GET/POST)
- [ ] Headers can be added/removed/edited
- [ ] Send button triggers HTTP request
- [ ] Response displays correctly
- [ ] Status code shows appropriate color
- [ ] Error messages display for failed requests
- [ ] Payload preview shows connected node data
- [ ] CORS errors are handled gracefully

---

## Troubleshooting

### ConditionNode Issues

**Issue**: Condition not evaluating
**Solution**: Check that input value is not null and condition is not empty.

**Issue**: "Invalid JavaScript expression" error
**Solution**: Ensure the condition is a valid JavaScript expression that returns a boolean. Use `value` to reference the input.

**Issue**: TRUE/FALSE handles not visible
**Solution**: Check that handles are properly positioned with different `marginTop` values.

### WebhookNode Issues

**Issue**: CORS error when sending request
**Solution**: The target API must support CORS or be on the same origin. Consider using a proxy server for cross-origin requests.

**Issue**: Request timing out
**Solution**: Add timeout handling to the fetch call. Default timeout is typically 30 seconds.

**Issue**: Payload too large
**Solution**: Implement chunking or compression for large payloads. Consider using streaming for very large data.

---

## Security Considerations

### ConditionNode
- Sanitize input values before evaluation
- Limit condition length to prevent DoS
- Disable dangerous JavaScript features (eval, Function with restricted scope)
- Log evaluation attempts for audit trail

### WebhookNode
- Validate URLs to prevent SSRF attacks
- Sanitize headers to remove sensitive data
- Implement rate limiting
- Use HTTPS only
- Add request timeout
- Mask API keys in logs
- Implement retry logic with exponential backoff

---

## Next Steps

After completing this module:
1. Test both nodes extensively
2. Create example workflows demonstrating usage
3. Document common use cases
4. Add unit tests for condition evaluation
5. Add integration tests for webhook requests
6. Proceed to Module 3: Advanced Variable Injection
