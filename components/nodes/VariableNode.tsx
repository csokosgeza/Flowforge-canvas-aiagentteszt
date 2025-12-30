import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import ResizableNodeWrapper from './ResizableNodeWrapper';
import { motion } from 'framer-motion';
import type { NodeData, VariableNodeData, FileData } from '../../types';
import '../../styles/glassmorphism.css';

export default function VariableNode({ data, id, selected }: NodeProps<VariableNodeData>) {
  const [variableName, setVariableName] = useState(data.variableName || '');
  const [variableType, setVariableType] = useState<'text' | 'image' | 'file' | 'json'>(
    data.variableType || 'text'
  );
  const [value, setValue] = useState<string>(typeof data.value === 'string' ? data.value : '');
  const [isGlobal, setIsGlobal] = useState(data.isGlobal !== false);
  const [description, setDescription] = useState(data.description || '');
  const [isEditingLabel, setIsEditingLabel] = useState(false);
  const [labelValue, setLabelValue] = useState(data.label || 'Variable');
  const [collapsed, setCollapsed] = useState(data.collapsed || false);
  const [contentMinHeight, setContentMinHeight] = useState(100);

  const inferredType = useMemo(() => {
    if (value.startsWith('data:image/')) return 'image';
    if (value.startsWith('data:application/pdf')) return 'file';
    if (value.startsWith('{') || value.startsWith('[')) return 'json';
    return 'text';
  }, [value]);

  const displayType = variableType === 'text' ? inferredType : variableType;

  // Calculate content minimum height
  const calculateContentMinHeight = useCallback(() => {
    if (collapsed) {
      return 45;
    }
    let minHeight = 45; // Header
    minHeight += 60; // Variable Name
    minHeight += 50; // Type
    minHeight += 30; // Global checkbox
    minHeight += 50; // Description
    minHeight += 160; // Value textarea
    if (displayType === 'image') minHeight += 50; // Image tip
    if (displayType === 'json') minHeight += 50; // JSON tip
    if (value && displayType === 'text' && value.length < 200) minHeight += 50; // Preview
    if (value && displayType === 'image') minHeight += 150; // Image preview
    minHeight += 32 + 4; // Padding + border
    return minHeight;
  }, [collapsed, displayType, value]);

  useEffect(() => {
    setContentMinHeight(calculateContentMinHeight());
  }, [collapsed, calculateContentMinHeight]);

  const handleVariableNameChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setVariableName(e.target.value);
  }, []);

  const handleVariableNameBlur = useCallback(() => {
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { 
        variableName,
        value: parseValue(value, displayType)
      } as Partial<VariableNodeData>);
    }
  }, [id, variableName, value, displayType, data]);

  const handleValueChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setValue(e.target.value);
  }, []);

  const handleValueBlur = useCallback(() => {
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { 
        value: parseValue(value, displayType)
      } as Partial<VariableNodeData>);
    }
  }, [id, value, displayType, data]);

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
        return val;
      default:
        return val;
    }
  };

  const handleTypeChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const newType = e.target.value as 'text' | 'image' | 'file' | 'json';
    setVariableType(newType);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { variableType: newType } as Partial<VariableNodeData>);
    }
  }, [id, data]);

  const handleGlobalToggle = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setIsGlobal(e.target.checked);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { isGlobal: e.target.checked } as Partial<VariableNodeData>);
    }
  }, [id, data]);

  const handleDescriptionChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setDescription(e.target.value);
  }, []);

  const handleDescriptionBlur = useCallback(() => {
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { description } as Partial<VariableNodeData>);
    }
  }, [id, description, data]);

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

  const handleDelete = useCallback(() => {
    if (data.onDelete) {
      data.onDelete(id);
    }
  }, [id, data]);

  const handleToggleCollapse = useCallback(() => {
    const newCollapsed = !collapsed;
    setCollapsed(newCollapsed);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { collapsed: newCollapsed } as Partial<VariableNodeData>);
    }
  }, [collapsed, id, data]);

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'text': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'image': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'file': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'json': return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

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
    <ResizableNodeWrapper
      nodeId={id}
      selected={selected}
      minWidth={150}
      minHeight={contentMinHeight}
      className={`react-flow__node-default glass-node ${selected ? 'selected' : ''} ${collapsed ? 'glass-node-collapsed' : ''}`}
      style={{
        minWidth: '380px',
        padding: '0',
        width: data.width || 'auto',
        height: data.height || 'auto',
        display: 'flex',
        flexDirection: 'column'
      }}
      contentMinHeight={contentMinHeight}
      onResize={(width, height, x, y) => {
        if (data.onDataUpdate) {
          data.onDataUpdate(id, { width, height });
        }
      }}
    >
      <div className="glass-node-header flex items-center justify-between px-4 py-2">
        <div className="flex items-center gap-2 flex-1">
          <button
            onClick={handleToggleCollapse}
            className="text-gray-400 hover:text-white transition-colors text-sm"
            title={collapsed ? 'Expand' : 'Collapse'}
          >
            {collapsed ? '▶' : '▼'}
          </button>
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

      {!collapsed && (
        <div className="glass-node-content p-4">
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
                Reference as: <code className="text-blue-400">{'{{'}{variableName}{'}'}</code>
              </div>
            )}
          </div>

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
      )}

      <Handle
        type="source"
        position={Position.Right}
        className="glass-handle source"
      />
    </ResizableNodeWrapper>
  );
}
