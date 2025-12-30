# Module 3: Advanced Variable Injection Implementation Guide

## Overview
This guide provides step-by-step instructions for implementing a global variable system that allows nodes to access variables from anywhere in the graph, not just direct upstream connections.

## Prerequisites
- Completed Module 1 (Glassmorphism UI)
- Completed Module 2 (Logic Nodes)
- Understanding of React hooks and context

---

## Part 1: VariableNode Component

### Step 1: Add Type Definitions
Update `types.ts`:

```typescript
// Add to existing types.ts

export interface VariableNodeData extends NodeData {
  variableName: string;     // Variable identifier
  variableType: 'text' | 'image' | 'file' | 'json';
  value: string | FileData | any;
  isGlobal: boolean;        // Whether accessible globally
  description?: string;     // Optional description
}

// Update NodeType union
export type NodeType = 
  | "textInput"
  | "fileInput"
  | "universalAI"
  | "textViewer"
  | "imageViewer"
  | "htmlViewer"
  | "docxComposer"
  | "condition"
  | "webhook"
  | "variable";
```

### Step 2: Create VariableNode Component
Create `components/nodes/VariableNode.tsx`:

```typescript
import React, { useState, useCallback, useMemo } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { motion } from 'framer-motion';
import type { NodeData, VariableNodeData, FileData } from '../../types';
import '../../styles/glassmorphism.css';

export default function VariableNode({ data, id, selected }: NodeProps<VariableNodeData>) {
  const [variableName, setVariableName] = useState(data.variableName || '');
  const [variableType, setVariableType] = useState<'text' | 'image' | 'file' | 'json'>(
    data.variableType || 'text'
  );
  const [value, setValue] = useState<string>(typeof data.value === 'string' ? data.value : '');
  const [isGlobal, setIsGlobal] = useState(data.isGlobal !== false); // Default to true
  const [description, setDescription] = useState(data.description || '');
  const [isEditingLabel, setIsEditingLabel] = useState(false);
  const [labelValue, setLabelValue] = useState(data.label || 'Variable');

  // Infer type from value if not explicitly set
  const inferredType = useMemo(() => {
    if (value.startsWith('data:image/')) return 'image';
    if (value.startsWith('data:application/pdf')) return 'file';
    if (value.startsWith('{') || value.startsWith('[')) return 'json';
    return 'text';
  }, [value]);

  const displayType = variableType === 'text' ? inferredType : variableType;

  // Handle variable name change
  const handleVariableNameChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setVariableName(e.target.value);
  }, []);

  const handleVariableNameBlur = useCallback(() => {
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { 
        variableName,
        value: parseValue(value, displayType)
      });
    }
  }, [id, variableName, value, displayType, data]);

  // Handle value change
  const handleValueChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setValue(e.target.value);
  }, []);

  const handleValueBlur = useCallback(() => {
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { 
        value: parseValue(value, displayType)
      });
    }
  }, [id, value, displayType, data]);

  // Parse value based on type
  const parseValue = (val: string, type: string): any => {
    switch (type) {
      case 'json':
        try {
          return JSON.parse(val);
        } catch {
          return val;
        }
      case 'image':
      case 'file':
        return val; // Keep as base64 string
      default:
        return val;
    }
  };

  // Handle type change
  const handleTypeChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const newType = e.target.value as 'text' | 'image' | 'file' | 'json';
    setVariableType(newType);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { variableType: newType });
    }
  }, [id, data]);

  // Handle global toggle
  const handleGlobalToggle = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setIsGlobal(e.target.checked);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { isGlobal: e.target.checked });
    }
  }, [id, data]);

  // Handle description change
  const handleDescriptionChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setDescription(e.target.value);
  }, []);

  const handleDescriptionBlur = useCallback(() => {
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { description });
    }
  }, [id, description, data]);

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

  // Get type color
  const getTypeColor = (type: string) => {
    switch (type) {
      case 'text': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'image': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'file': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'json': return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  // Get type icon
  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'text': return '📝';
      case 'image': return '🖼️';
      case 'file': return '📁';
      case 'json': return '{ }';
      default: return '?';
    }
  };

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
        <div className="flex items-center gap-2 flex-1">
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
              {data.label || 'Variable'}
            </span>
          )}
          {isGlobal && (
            <span className="text-xs bg-blue-500/30 text-blue-300 px-2 py-0.5 rounded border border-blue-500/50">
              Global
            </span>
          )}
        </div>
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
        {/* Variable Name */}
        <div className="mb-3">
          <label className="text-xs text-gray-400 block mb-1">Variable Name:</label>
          <input
            type="text"
            value={variableName}
            onChange={handleVariableNameChange}
            onBlur={handleVariableNameBlur}
            placeholder="myVariable"
            className="w-full bg-black/30 text-gray-200 text-sm p-2 rounded border border-white/20 focus:border-blue-500 focus:outline-none font-mono"
          />
          {variableName && (
            <div className="mt-1 text-xs text-gray-500">
              Reference as: <code className="text-blue-400">{{{{variableName}}}}</code>
            </div>
          )}
        </div>

        {/* Type Selection */}
        <div className="mb-3">
          <label className="text-xs text-gray-400 block mb-1">Type:</label>
          <select
            value={variableType}
            onChange={handleTypeChange}
            className="w-full bg-black/30 text-gray-200 text-sm p-2 rounded border border-white/20 focus:border-blue-500 focus:outline-none"
          >
            <option value="text">Text (Auto-detect)</option>
            <option value="image">Image (Base64)</option>
            <option value="file">File (Base64)</option>
            <option value="json">JSON Object</option>
          </select>
        </div>

        {/* Global Toggle */}
        <div className="flex items-center gap-2 mb-3">
          <input
            type="checkbox"
            id={`global-${id}`}
            checked={isGlobal}
            onChange={handleGlobalToggle}
            className="w-4 h-4 rounded"
          />
          <label htmlFor={`global-${id}`} className="text-sm text-gray-300">
            Accessible globally (from any node)
          </label>
        </div>

        {/* Description */}
        <div className="mb-3">
          <label className="text-xs text-gray-400 block mb-1">Description (optional):</label>
          <input
            type="text"
            value={description}
            onChange={handleDescriptionChange}
            onBlur={handleDescriptionBlur}
            placeholder="Brief description of this variable"
            className="w-full bg-black/30 text-gray-200 text-sm p-2 rounded border border-white/20 focus:border-blue-500 focus:outline-none"
          />
        </div>

        {/* Value */}
        <div className="mb-3">
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs text-gray-400">Value:</label>
            <span className={`text-xs px-2 py-0.5 rounded border ${getTypeColor(displayType)}`}>
              {getTypeIcon(displayType)} {displayType.toUpperCase()}
            </span>
          </div>
          <textarea
            value={value}
            onChange={handleValueChange}
            onBlur={handleValueBlur}
            placeholder={displayType === 'json' ? '{"key": "value"}' : 'Enter value...'}
            className="w-full h-32 bg-black/30 text-gray-200 text-sm p-3 rounded border border-white/20 focus:border-blue-500 focus:outline-none resize-y font-mono"
          />
        </div>

        {/* Type-specific hints */}
        {displayType === 'image' && (
          <div className="mb-3 p-2 bg-blue-500/10 border border-blue-500/30 rounded">
            <p className="text-xs text-gray-400">
              💡 Paste base64 image data (starts with <code className="text-blue-400">data:image/...</code>)
            </p>
          </div>
        )}
        {displayType === 'json' && (
          <div className="mb-3 p-2 bg-purple-500/10 border border-purple-500/30 rounded">
            <p className="text-xs text-gray-400">
              💡 Enter valid JSON. Will be parsed as object when used.
            </p>
          </div>
        )}

        {/* Preview */}
        {value && displayType === 'text' && value.length < 200 && (
          <div className="mb-3">
            <label className="text-xs text-gray-400 block mb-1">Preview:</label>
            <div className="bg-black/30 text-gray-300 text-sm p-3 rounded border border-white/20">
              {value}
            </div>
          </div>
        )}
        {value && displayType === 'image' && (
          <div className="mb-3">
            <label className="text-xs text-gray-400 block mb-1">Preview:</label>
            <div className="bg-black/30 rounded overflow-hidden">
              <img
                src={value}
                alt="Preview"
                className="w-full h-32 object-contain"
              />
            </div>
          </div>
        )}
      </div>

      {/* Handles */}
      <Handle
        type="source"
        position={Position.Right}
        className="glass-handle source"
      />
    </motion.div>
  );
}
```

### Step 3: Register VariableNode in App.tsx
Update `App.tsx`:

```typescript
// Import VariableNode
import VariableNode from './components/nodes/VariableNode';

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
  variable: VariableNode,
};

// Add handler for creating VariableNode
const handleAddVariable = useCallback(() => {
  createNode('variable', 'Variable', { x: 100, y: 400 });
}, [createNode]);

// Add button to toolbar
<button
  onClick={handleAddVariable}
  className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
  title="Add Variable"
>
  + Variable
</button>
```

---

## Part 2: Enhanced Variable Resolution

### Step 1: Create Variable Resolution Utility
Create `utils/variableResolver.ts`:

```typescript
import type { Node, Edge, NodeData, VariableMap, FileData } from '../types';

/**
 * Infer the type of a value
 */
export function inferType(value: any): string {
  if (typeof value === 'string') {
    if (value.startsWith('data:image/')) return 'Image';
    if (value.startsWith('data:application/pdf')) return 'PDF';
    return 'Text';
  }
  if (Array.isArray(value)) {
    if (value.length > 0 && value[0].mimeType) {
      return 'Files';
    }
    return 'Array';
  }
  if (typeof value === 'object' && value !== null) {
    return 'JSON';
  }
  return 'Unknown';
}

/**
 * Resolve all variables accessible to a node
 * Includes global VariableNodes and upstream connected nodes
 */
export function resolveAllVariables(
  nodeId: string,
  nodes: Node[],
  edges: Edge[]
): VariableMap {
  const variables: VariableMap = {};

  // 1. Collect all VariableNodes marked as global
  nodes
    .filter(n => n.type === 'variable' && n.data.isGlobal)
    .forEach(node => {
      const name = node.data.variableName;
      const type = inferType(node.data.value);
      variables[`${type}:${name}`] = node.data.value;
    });

  // 2. Collect from upstream connected nodes (existing logic)
  const incomingEdges = edges.filter(e => e.target === nodeId);
  incomingEdges.forEach(edge => {
    const sourceNode = nodes.find(n => n.id === edge.source);
    if (sourceNode && sourceNode.data.label) {
      const label = sourceNode.data.label;
      const type = inferType(sourceNode.data.value);
      variables[`${type}:${label}`] = sourceNode.data.value;
    }
  });

  return variables;
}

/**
 * Resolve variables in a template string
 * Replaces {{variableName}} or {{Type:variableName}} with actual values
 */
export function resolveTemplate(
  template: string,
  variables: VariableMap
): string {
  return template.replace(/\{\{([^}]+)\}\}/g, (match, variableRef) => {
    // Check for typed reference: {{Type:name}}
    const typedMatch = variableRef.match(/^(\w+):(.+)$/);
    if (typedMatch) {
      const [, type, name] = typedMatch;
      const typedKey = `${type}:${name}`;
      if (variables[typedKey] !== undefined) {
        return formatValue(variables[typedKey]);
      }
    }
    
    // Check for simple reference: {{name}}
    if (variables[variableRef] !== undefined) {
      return formatValue(variables[variableRef]);
    }
    
    // Check for typed reference without explicit type
    const foundKey = Object.keys(variables).find(key => key.endsWith(`:${variableRef}`));
    if (foundKey) {
      return formatValue(variables[foundKey]);
    }
    
    // Return original if not found
    return match;
  });
}

/**
 * Format a value for use in templates
 */
function formatValue(value: any): string {
  if (typeof value === 'string') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(v => formatValue(v)).join(', ');
  }
  if (typeof value === 'object' && value !== null) {
    return JSON.stringify(value, null, 2);
  }
  return String(value);
}

/**
 * Get all available variable names for a node
 */
export function getAvailableVariables(
  nodeId: string,
  nodes: Node[],
  edges: Edge[]
): Array<{ name: string; type: string; label: string }> {
  const variables = resolveAllVariables(nodeId, nodes, edges);
  
  return Object.entries(variables).map(([key, value]) => {
    const [type, name] = key.split(':');
    return {
      name,
      type,
      label: key
    };
  }).sort((a, b) => a.name.localeCompare(b.name));
}
```

### Step 2: Update UniversalAINode to Use Enhanced Resolution
Modify `components/nodes/UniversalAINode.tsx`:

```typescript
// Import the new resolver
import { resolveAllVariables, resolveTemplate, getAvailableVariables } from '../../utils/variableResolver';

// Replace the existing variables useMemo with:
const variables = useMemo<VariableMap>(() => {
  return resolveAllVariables(id, getNodes(), edges);
}, [id, edges, getNodes]);

// Update resolvePrompt to use the new resolver
const resolvePrompt = useCallback((text: string): string => {
  return resolveTemplate(text, variables);
}, [variables]);

// Update the Connected Variables section to show types
{Object.keys(variables).length > 0 && (
  <div className="mb-3">
    <label className="text-xs text-gray-400 block mb-1">Connected Variables:</label>
    <div className="flex flex-wrap gap-2">
      {Object.entries(variables).map(([key, value]) => {
        const [type, name] = key.split(':');
        const typeColor = getTypeColor(type);
        
        return (
          <button
            key={key}
            onClick={() => handleInsertVariable(name)}
            className={`${typeColor} text-xs px-2 py-1 rounded hover:opacity-80 transition-colors border`}
            title={`Insert {{${name}}}`}
          >
            {type}:{name}
          </button>
        );
      })}
    </div>
  </div>
)}

// Add helper function for type colors
function getTypeColor(type: string): string {
  switch (type) {
    case 'Text': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    case 'Image': return 'bg-green-500/20 text-green-400 border-green-500/30';
    case 'PDF': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
    case 'Files': return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
    case 'JSON': return 'bg-pink-500/20 text-pink-400 border-pink-500/30';
    default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
  }
}
```

### Step 3: Update Other Nodes to Use Enhanced Resolution
Apply similar changes to:
- `DocxComposerNode.tsx`
- `ConditionNode.tsx` (for condition evaluation)
- `WebhookNode.tsx` (for payload assembly)

---

## Part 3: Variable Picker UI Enhancement

### Step 1: Create VariablePicker Component
Create `components/VariablePicker.tsx`:

```typescript
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { VariableMap } from '../types';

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
          {/* Filter Input */}
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter variables..."
            className="w-full bg-black/30 text-gray-200 text-sm p-2 rounded border border-white/20 focus:border-blue-500 focus:outline-none mb-3"
          />

          {/* Variable List */}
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
```

### Step 2: Integrate VariablePicker into UniversalAINode
Modify `components/nodes/UniversalAINode.tsx`:

```typescript
import VariablePicker from '../VariablePicker';

// Add state for picker
const [showVariablePicker, setShowVariablePicker] = useState(false);
const [pickerPosition, setPickerPosition] = useState({ x: 0, y: 0 });

// Update handleInsertVariable to show picker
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

// Add handler to show picker
const handleShowPicker = useCallback((e: React.MouseEvent) => {
  const rect = e.currentTarget.getBoundingClientRect();
  setPickerPosition({
    x: rect.left,
    y: rect.bottom + 5
  });
  setShowVariablePicker(true);
}, []);

// Update Connected Variables section
{Object.keys(variables).length > 0 && (
  <div className="mb-3">
    <div className="flex items-center justify-between mb-1">
      <label className="text-xs text-gray-400">Connected Variables:</label>
      <button
        onClick={handleShowPicker}
        className="text-xs text-blue-400 hover:text-blue-300"
      >
        📋 Browse All
      </button>
    </div>
    <div className="flex flex-wrap gap-2">
      {Object.entries(variables).map(([key, value]) => {
        const [type, name] = key.split(':');
        const typeColor = getTypeColor(type);
        
        return (
          <button
            key={key}
            onClick={() => handleInsertVariable(name)}
            className={`${typeColor} text-xs px-2 py-1 rounded hover:opacity-80 transition-colors border`}
            title={`Insert {{${name}}}`}
          >
            {name}
          </button>
        );
      })}
    </div>
  </div>
)}

// Add VariablePicker at the end of component
{showVariablePicker && (
  <VariablePicker
    variables={variables}
    onSelect={(name) => {
      handleInsertVariable(name);
      setShowVariablePicker(false);
    }}
    onClose={() => setShowVariablePicker(false)}
    position={pickerPosition}
  />
)}
```

---

## Testing Checklist

### VariableNode
- [ ] Node renders correctly with glassmorphism styling
- [ ] Variable name can be set and saved
- [ ] Type can be selected (text, image, file, json)
- [ ] Global toggle works correctly
- [ ] Value can be entered for each type
- [ ] Preview displays correctly for text and images
- [ ] JSON values are parsed correctly
- [ ] Description can be added
- [ ] Node data persists correctly

### Variable Resolution
- [ ] Global variables are accessible from any node
- [ ] Typed references work ({{Type:name}})
- [ ] Simple references work ({{name}})
- [ ] Type inference works correctly
- [ ] Variable picker shows all available variables
- [ ] Filter in variable picker works
- [ ] Variables can be inserted into prompts
- [ ] JSON values are formatted correctly in templates

### Integration
- [ ] UniversalAINode uses enhanced resolution
- [ ] DocxComposerNode uses enhanced resolution
- [ ] ConditionNode uses enhanced resolution
- [ ] WebhookNode uses enhanced resolution
- [ ] Variable picker works in all nodes
- [ ] Type indicators display correctly
- [ ] Performance is acceptable with many variables

---

## Troubleshooting

### Issue: Variables not resolving
**Solution**: Check that VariableNode has `isGlobal` set to true and that variable name is not empty.

### Issue: Type inference incorrect
**Solution**: Explicitly set the type in VariableNode instead of relying on auto-detection.

### Issue: Variable picker not showing
**Solution**: Ensure picker position is calculated correctly and that z-index is high enough.

### Issue: JSON parsing errors
**Solution**: Validate JSON format before saving. Show error message for invalid JSON.

---

## Best Practices

1. **Naming Conventions**: Use camelCase for variable names (e.g., `myVariable`, `userEmail`)
2. **Type Selection**: Always explicitly set type for clarity, even though auto-detection works
3. **Global vs Local**: Mark variables as global only when needed for multiple nodes
4. **Descriptions**: Add descriptions to complex variables for better documentation
5. **Testing**: Test variable resolution in different node types to ensure consistency

---

## Next Steps

After completing this module:
1. Test variable resolution extensively
2. Create example workflows using global variables
3. Document common variable patterns
4. Add unit tests for variable resolution
5. Proceed to Module 4: Local Persistence
