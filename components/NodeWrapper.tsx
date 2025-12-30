import React, { useState, useCallback, ReactNode, useEffect } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { NodeResizer } from '@reactflow/node-resizer';
import type { NodeData } from '../types';
import '../styles/glassmorphism.css';

interface NodeWrapperProps {
  data: NodeData;
  id: string;
  selected: boolean;
  children: ReactNode;
  label: string;
  minWidth?: number;
  minHeight?: number;
  collapsedHeight?: number;
  onHandleClick?: () => void;
  showHandles?: boolean;
  handlePositions?: {
    target?: Position;
    source?: Position;
  };
  contentMinHeight?: number;  // A tartalom által igényelt minimális magasság
}

export default function NodeWrapper({
  data,
  id,
  selected,
  children,
  label,
  minWidth = 150,
  minHeight = 100,
  collapsedHeight = 50,
  onHandleClick,
  showHandles = true,
  handlePositions = { target: Position.Left, source: Position.Right },
  contentMinHeight
}: NodeWrapperProps) {
  const [collapsed, setCollapsed] = useState(data.collapsed || false);
  const [dynamicMinHeight, setDynamicMinHeight] = useState(minHeight);

  // Dinamikus minimum magasság kalkuláció
  useEffect(() => {
    if (contentMinHeight !== undefined) {
      setDynamicMinHeight(contentMinHeight);
    }
  }, [contentMinHeight]);

  const handleToggleCollapse = useCallback(() => {
    const newCollapsed = !collapsed;
    setCollapsed(newCollapsed);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { collapsed: newCollapsed });
    }
  }, [collapsed, id, data]);

  const handleDelete = useCallback(() => {
    if (data.onDelete) {
      data.onDelete(id);
    }
  }, [id, data]);

  return (
    <div
      className={`glass-node ${selected ? 'ring-2 ring-blue-500' : ''} ${collapsed ? 'glass-node-collapsed' : ''}`}
      style={{
        minWidth: `${minWidth}px`,
        padding: '0',
        width: data.width || 'auto',
        height: data.height || 'auto',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      <NodeResizer
        minWidth={minWidth}
        minHeight={collapsed ? collapsedHeight : minHeight}
        isVisible={selected}
        handleClassName="custom-resizer-handle nodrag"
        lineClassName="custom-resizer-line"
      />
      
      {/* Header */}
      <div className="glass-node-header">
        <div className="flex items-center gap-2">
          <button
            onClick={handleToggleCollapse}
            className="text-gray-400 hover:text-white transition-colors text-sm"
            title={collapsed ? 'Expand' : 'Collapse'}
          >
            {collapsed ? '▶' : '▼'}
          </button>
          <span className="text-white font-semibold text-sm">
            {label}
          </span>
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
        <div className="glass-node-content flex-grow">
          {children}
        </div>
      )}

      {/* Handles */}
      {showHandles && handlePositions.target && (
        <Handle
          type="target"
          position={handlePositions.target}
          className="glass-handle"
          onClick={onHandleClick}
        />
      )}
      {showHandles && handlePositions.source && (
        <Handle
          type="source"
          position={handlePositions.source}
          className="glass-handle"
          onClick={onHandleClick}
        />
      )}
    </div>
  );
}
