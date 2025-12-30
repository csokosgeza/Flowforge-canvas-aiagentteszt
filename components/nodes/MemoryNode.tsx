import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Handle, Position, NodeProps, useReactFlow, useEdges } from 'reactflow';
import type { MemoryNodeData, MemoryEntry, VariableMap } from '../../types';
import { resolveAllVariables } from '../../utils/variableResolver';
import { memoryService } from '../../services/memoryService';
import ResizableNodeWrapper from './ResizableNodeWrapper';
import '../../styles/glassmorphism.css';

export default function MemoryNode({ data, id, selected }: NodeProps<MemoryNodeData>) {
  const [memories, setMemories] = useState<MemoryEntry[]>(data.memories || []);
  const [maxMemories, setMaxMemories] = useState(data.maxMemories || 10);
  const [contextFormat, setContextFormat] = useState<'list' | 'paragraph' | 'json'>(
    data.contextFormat || 'paragraph'
  );
  const [loading, setLoading] = useState(data.loading || false);
  const [error, setError] = useState(data.error || '');
  const [collapsed, setCollapsed] = useState(data.collapsed || false);
  const [contentMinHeight, setContentMinHeight] = useState(100);
  const [isEditingLabel, setIsEditingLabel] = useState(false);
  const [labelValue, setLabelValue] = useState(data.label || 'Memory (Context)');

  const { getNodes } = useReactFlow();
  const edges = useEdges();

  // Resolve variables from connected nodes
  const variables = useMemo<VariableMap>(() => {
    return resolveAllVariables(id, getNodes() as any, edges as any);
  }, [id, edges, getNodes]);

  // Load memories from service on mount
  useEffect(() => {
    const loadedMemories = memoryService.getMemories(id);
    setMemories(loadedMemories);
  }, [id]);

  // Add new memory from connected variable
  const handleAddMemory = useCallback(() => {
    const variableValues = Object.values(variables);
    if (variableValues.length === 0) {
      setError('No content connected to store as memory.');
      return;
    }

    const content = variableValues
      .map(v => typeof v === 'string' ? v : JSON.stringify(v))
      .join('\n\n');

    memoryService.addMemory(id, content, {
      source: 'connected_nodes'
    });

    const updatedMemories = memoryService.getMemories(id);
    setMemories(updatedMemories);

    // Trim to max memories
    let finalMemories = updatedMemories;
    if (updatedMemories.length > maxMemories) {
      memoryService.setMaxMemories(id, maxMemories);
      finalMemories = memoryService.getMemories(id);
      setMemories(finalMemories);
    }

    if (data.onDataUpdate) {
      data.onDataUpdate(id, {
        value: memoryService.getFormattedContext(id, contextFormat, maxMemories),
        memories: finalMemories
      } as any);
    }

    setError('');
  }, [variables, id, maxMemories, contextFormat, data]);

  // Clear all memories
  const handleClearMemories = useCallback(() => {
    memoryService.clearMemories(id);
    setMemories([]);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, {
        value: '',
        memories: []
      } as any);
    }
  }, [id, data]);

  // Delete specific memory
  const handleDeleteMemory = useCallback((memoryId: string) => {
    memoryService.deleteMemory(id, memoryId);
    const updatedMemories = memoryService.getMemories(id);
    setMemories(updatedMemories);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, {
        value: memoryService.getFormattedContext(id, contextFormat, maxMemories),
        memories: updatedMemories
      } as any);
    }
  }, [id, contextFormat, maxMemories, data]);

  // Handle max memories change
  const handleMaxMemoriesChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value);
    setMaxMemories(value);
    memoryService.setMaxMemories(id, value);
    const updatedMemories = memoryService.getMemories(id);
    setMemories(updatedMemories);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, {
        maxMemories: value,
        memories: updatedMemories
      } as any);
    }
  }, [id, data]);

  // Handle context format change
  const handleContextFormatChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value as 'list' | 'paragraph' | 'json';
    setContextFormat(value);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, {
        value: memoryService.getFormattedContext(id, value, maxMemories),
        contextFormat: value
      } as any);
    }
  }, [id, maxMemories, data]);

  // Handle delete
  const handleDelete = useCallback(() => {
    if (data.onDelete) {
      data.onDelete(id);
    }
  }, [id, data]);

  const handleToggleCollapse = useCallback(() => {
    const newCollapsed = !collapsed;
    setCollapsed(newCollapsed);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { collapsed: newCollapsed } as any);
    }
  }, [collapsed, id, data]);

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

  // Kiszámoljuk a tartalom minimális magasságát
  const calculateContentMinHeight = useCallback(() => {
    if (collapsed) {
      // Ha összecsukva, csak a header magassága (~45px)
      return 45;
    }

    let minHeight = 0;

    // Header: ~45px
    minHeight += 45;

    // Memory Count: ~50px
    minHeight += 50;

    // Max Memories: ~40px
    minHeight += 40;

    // Context Format: ~40px
    minHeight += 40;

    // Add Memory Button: ~40px
    minHeight += 40;

    // Clear Button: ~40px (ha vannak emlékek)
    if (memories.length > 0) {
      minHeight += 40;
    }

    // Error: ~30px (ha van hiba)
    if (error) {
      minHeight += 30;
    }

    // Memory List: ~200px (ha vannak emlékek)
    if (memories.length > 0) {
      minHeight += 200;
    }

    // Empty State: ~40px (ha nincsenek emlékek)
    if (memories.length === 0) {
      minHeight += 40;
    }

    // Content padding: 32px (16px * 2)
    minHeight += 32;

    // Border/box-shadow: ~4px
    minHeight += 4;

    return minHeight;
  }, [collapsed, memories.length, error]);

  // Frissítjük a tartalom minimális magasságát, amikor a releváns állapotok változnak
  useEffect(() => {
    setContentMinHeight(calculateContentMinHeight());
  }, [collapsed, memories.length, error, calculateContentMinHeight]);

  // Format timestamp
  const formatTimestamp = (timestamp: number): string => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString();
  };

  return (
    <ResizableNodeWrapper
      nodeId={id}
      selected={selected}
      minWidth={380}
      minHeight={contentMinHeight}
      className={`glass-node ${selected ? 'ring-2 ring-blue-500' : ''} ${collapsed ? 'glass-node-collapsed' : ''}`}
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
      {/* Header */}
      <div className="glass-node-header flex items-center justify-between px-4 py-2">
        <div className="flex items-center gap-2">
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
              {data.label || 'Memory (Context)'}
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
      {!collapsed && (
        <div className="glass-node-content p-4">
          {/* Memory Count */}
          <div className="mb-3 p-3 bg-green-500/10 border border-green-500/30 rounded">
            <label className="text-xs text-gray-400 block mb-1">Stored Memories:</label>
            <div className="text-lg font-semibold text-green-400">
              {memories.length} / {maxMemories}
            </div>
          </div>

          {/* Max Memories */}
          <div className="mb-3">
            <label className="text-xs text-gray-400 block mb-1">Max Memories:</label>
            <input
              type="number"
              min="1"
              max="100"
              value={maxMemories}
              onChange={handleMaxMemoriesChange}
              className="glass-input w-full"
            />
          </div>

          {/* Context Format */}
          <div className="mb-3">
            <label className="text-xs text-gray-400 block mb-1">Context Format:</label>
            <select
              value={contextFormat}
              onChange={handleContextFormatChange}
              className="glass-input w-full"
            >
              <option value="paragraph">Paragraph</option>
              <option value="list">Numbered List</option>
              <option value="json">JSON</option>
            </select>
          </div>

          {/* Add Memory Button */}
          <button
            onClick={handleAddMemory}
            className="glass-button w-full py-2 font-semibold text-sm mb-3"
          >
            Add Memory from Connected Nodes
          </button>

          {/* Clear Button */}
          {memories.length > 0 && (
            <button
              onClick={handleClearMemories}
              className="glass-button w-full py-2 font-semibold text-sm mb-3 bg-red-500/20 hover:bg-red-500/30"
            >
              Clear All Memories
            </button>
          )}

          {/* Error */}
          {error && (
            <div className="mb-3 p-2 bg-red-500/20 border border-red-500/50 rounded text-red-400 text-xs">
              {error}
            </div>
          )}

          {/* Memory List */}
          {memories.length > 0 && (
            <div className="pt-3 border-t border-gray-600">
              <label className="text-xs text-gray-400 block mb-2">Memories:</label>
              <div className="max-h-48 overflow-y-auto space-y-2">
                {memories.map((memory, index) => (
                  <div
                    key={memory.id}
                    className="p-2 bg-blue-500/10 border border-blue-500/30 rounded relative"
                  >
                    <button
                      onClick={() => handleDeleteMemory(memory.id)}
                      className="absolute top-1 right-1 text-gray-400 hover:text-red-500 text-xs"
                      title="Delete memory"
                    >
                      ×
                    </button>
                    <div className="text-xs text-blue-400 mb-1 pr-4">
                      {formatTimestamp(memory.timestamp)}
                    </div>
                    <div className="text-sm text-gray-300 line-clamp-3">
                      {memory.content}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Empty State */}
          {memories.length === 0 && (
            <div className="pt-3 border-t border-gray-600">
              <div className="text-center text-gray-400 text-sm">
                No memories stored yet. Connect nodes and click "Add Memory".
              </div>
            </div>
          )}
        </div>
      )}

      {/* Handles */}
      <Handle
        type="target"
        position={Position.Left}
        className="glass-handle"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="glass-handle"
      />
    </ResizableNodeWrapper>
  );
}
