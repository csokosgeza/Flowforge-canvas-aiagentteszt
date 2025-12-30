import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import type { NodeData } from '../../types';
import ResizableNodeWrapper from './ResizableNodeWrapper';
import '../../styles/glassmorphism.css';

export default function TextInputNode({ data, id, selected }: NodeProps<NodeData>) {
  const [isEditingLabel, setIsEditingLabel] = useState(false);
  const [labelValue, setLabelValue] = useState(data.label || 'Text Input');
  const [textValue, setTextValue] = useState(data.value || '');
  const [collapsed, setCollapsed] = useState(data.collapsed || false);
  const [contentMinHeight, setContentMinHeight] = useState(150);
  const nodeRef = useRef<HTMLDivElement>(null);

  // Kiszámoljuk a tartalom minimális magasságát
  const calculateContentMinHeight = useCallback(() => {
    if (collapsed) {
      // Ha összecsukva, csak a header magassága (~45px)
      return 45;
    }

    // Ha kinyitva:
    // Header: ~45px (padding + szöveg + gombok)
    // Textarea: 128px (h-32 = 8 * 16px)
    // Footer: ~25px (karakterszámláló + Clear gomb)
    // Content padding: 32px (16px * 2)
    // Border/box-shadow: ~4px
    return 45 + 128 + 25 + 32 + 4; // Összesen: ~234px
  }, [collapsed]);

  // Frissítjük a tartalom minimális magasságát, amikor a collapsed állapot változik
  useEffect(() => {
    setContentMinHeight(calculateContentMinHeight());
  }, [collapsed, calculateContentMinHeight]);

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

  const handleToggleCollapse = useCallback(() => {
    const newState = !collapsed;
    setCollapsed(newState);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { collapsed: newState });
    }
  }, [collapsed, id, data]);

  const handleTextChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setTextValue(e.target.value);
  }, []);

  const handleTextBlur = useCallback(() => {
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { value: textValue });
    }
  }, [id, textValue, data]);

  const handleClear = useCallback(() => {
    setTextValue('');
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { value: '' });
    }
  }, [id, data]);

  const handleDelete = useCallback(() => {
    if (data.onDelete) {
      data.onDelete(id);
    }
  }, [id, data]);

  return (
    <ResizableNodeWrapper
      nodeId={id}
      selected={selected}
      minWidth={300}
      minHeight={contentMinHeight}
      className={`glass-node ${selected ? 'ring-2 ring-blue-500' : ''} ${collapsed ? 'glass-node-collapsed' : ''}`}
      style={{
        minWidth: '300px',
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
              {data.label || 'Text Input'}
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
          <textarea
            value={textValue}
            onChange={handleTextChange}
            onBlur={handleTextBlur}
            placeholder="Enter text here..."
            className="glass-input w-full h-32 resize-none"
            style={{ fontFamily: 'Inter, sans-serif' }}
          />
          <div className="flex items-center justify-between mt-3">
            <span className="text-xs text-gray-500">
              {textValue.length} character{textValue.length !== 1 ? 's' : ''}
            </span>
            <button
              onClick={handleClear}
              className="text-xs text-gray-400 hover:text-white transition-colors"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Output Handle */}
      <Handle
        type="source"
        position={Position.Right}
        className="glass-handle"
      />
    </ResizableNodeWrapper>
  );
}
