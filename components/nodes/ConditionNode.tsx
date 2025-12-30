import React, { useState, useEffect, useCallback } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import ResizableNodeWrapper from './ResizableNodeWrapper';
import { ConditionNodeData } from '../../types';
import './ConditionNode.css';
import '../../styles/glassmorphism.css';

const ConditionNode: React.FC<NodeProps<ConditionNodeData>> = ({ id, data, selected }) => {
  const [condition, setCondition] = useState(data.condition || 'value.length > 0');
  const [inputValue, setInputValue] = useState(data.inputValue || '');
  const [result, setResult] = useState<boolean | null>(data.result ?? null);
  const [error, setError] = useState<string>('');
  const [collapsed, setCollapsed] = useState(data.collapsed || false);
  const [contentMinHeight, setContentMinHeight] = useState(100);
  const [isEditingLabel, setIsEditingLabel] = useState(false);
  const [labelValue, setLabelValue] = useState(data.label || 'Condition');

  // Calculate content minimum height
  const calculateContentMinHeight = useCallback(() => {
    if (collapsed) {
      return 45;
    }
    let minHeight = 45; // Header
    minHeight += 60; // Test Input Value
    minHeight += 60; // Condition Expression
    minHeight += 50; // Quick Examples
    minHeight += 50; // Result display
    minHeight += 32 + 4; // Padding + border
    return minHeight;
  }, [collapsed]);

  useEffect(() => {
    setContentMinHeight(calculateContentMinHeight());
  }, [collapsed, calculateContentMinHeight]);

  // Evaluate condition when input or condition changes
  useEffect(() => {
    if (inputValue !== undefined && inputValue !== null) {
      evaluateCondition();
    }
  }, [inputValue, condition]);

  // Update data when condition changes
  useEffect(() => {
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { condition } as Partial<ConditionNodeData>);
    }
  }, [condition, id, data.onDataUpdate]);

  const handleToggleCollapse = () => {
    const newCollapsed = !collapsed;
    setCollapsed(newCollapsed);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { collapsed: newCollapsed } as Partial<ConditionNodeData>);
    }
  };

  const handleDelete = () => {
    if (data.onDelete) {
      data.onDelete(id);
    }
  };

  const handleLabelChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLabelValue(e.target.value);
  };

  const handleLabelBlur = () => {
    setIsEditingLabel(false);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { label: labelValue } as Partial<ConditionNodeData>);
    }
  };

  const handleLabelKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleLabelBlur();
    }
  };

  const evaluateCondition = () => {
    try {
      // Create a safe evaluation context
      const value = inputValue;
      
      // Evaluate condition
      const evalResult = new Function('value', `return ${condition}`)(value);
      
      setResult(evalResult);
      setError('');
      
      // Update node data with result
      if (data.onDataUpdate) {
        data.onDataUpdate(id, {
          result: evalResult,
          inputValue,
          lastEvaluated: condition
        } as Partial<ConditionNodeData>);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid condition');
      setResult(null);
    }
  };

  const handleConditionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCondition(e.target.value);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  };

  const handleExampleCondition = (example: string) => {
    setCondition(example);
  };

  const quickExamples = [
    { label: 'Not Empty', condition: 'value && value.length > 0' },
    { label: 'Contains Error', condition: 'value && value.toLowerCase().includes("error")' },
    { label: 'Length > 100', condition: 'value && value.length > 100' },
    { label: 'Is True', condition: 'value === true || value === "true"' },
  ];

  return (
    <ResizableNodeWrapper
      nodeId={id}
      selected={selected}
      minWidth={150}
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
      <Handle
        type="target"
        position={Position.Left}
        className="glass-handle"
      />
      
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
              {data.label || 'Condition'}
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
        <div className="glass-node-content">
          {/* Input field for testing */}
          <div className="mb-4">
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Test Input Value
            </label>
            <input
              type="text"
              value={inputValue}
              onChange={handleInputChange}
              placeholder="Enter value to test..."
              className="glass-input"
            />
          </div>

          {/* Condition expression */}
          <div className="mb-4">
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Condition Expression
            </label>
            <input
              type="text"
              value={condition}
              onChange={handleConditionChange}
              placeholder="e.g., value.includes('error')"
              className={`glass-input ${error ? 'border-red-500' : ''}`}
            />
            {error && (
              <p className="text-xs text-red-400 mt-1">{error}</p>
            )}
          </div>

          {/* Quick examples */}
          <div className="mb-4">
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Quick Examples
            </label>
            <div className="flex flex-wrap gap-2">
              {quickExamples.map((example) => (
                <button
                  key={example.label}
                  onClick={() => handleExampleCondition(example.condition)}
                  className="glass-button text-xs px-2 py-1"
                >
                  {example.label}
                </button>
              ))}
            </div>
          </div>

          {/* Result display */}
          <div className="mt-4 p-3 bg-black/20 rounded-lg border border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-400">Result:</span>
              <span
                className={`text-sm font-bold ${
                  result === true ? 'text-green-400' : result === false ? 'text-red-400' : 'text-gray-400'
                }`}
              >
                {result === true ? 'TRUE' : result === false ? 'FALSE' : 'Not Evaluated'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* TRUE output handle */}
      <Handle
        type="source"
        position={Position.Right}
        id="true"
        className="glass-handle glass-handle-true"
        style={{ top: collapsed ? '50%' : '40%' }}
      />
      
      {/* FALSE output handle */}
      <Handle
        type="source"
        position={Position.Right}
        id="false"
        className="glass-handle glass-handle-false"
        style={{ top: collapsed ? '50%' : '60%' }}
      />
    </ResizableNodeWrapper>
  );
};

export default ConditionNode;
