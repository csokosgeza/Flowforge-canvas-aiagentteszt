import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import ResizableNodeWrapper from './ResizableNodeWrapper';
import type { VectorStoreNodeData } from '../../types';
import { vectorStoreService } from '../../services/vectorStoreService';
import '../../styles/glassmorphism.css';

export default function VectorStoreNode({ data, id, selected }: NodeProps<VectorStoreNodeData>) {
  const [topK, setTopK] = useState(data.topK || 3);
  const [query, setQuery] = useState(data.query || '');
  const [results, setResults] = useState(data.results || []);
  const [documentCount, setDocumentCount] = useState(0);
  const [loading, setLoading] = useState(data.loading || false);
  const [error, setError] = useState(data.error || '');
  const [collapsed, setCollapsed] = useState(data.collapsed || false);
  const [contentMinHeight, setContentMinHeight] = useState(100);
  const [isEditingLabel, setIsEditingLabel] = useState(false);
  const [labelValue, setLabelValue] = useState(data.label || 'Vector Store (RAG)');

  // Calculate content minimum height
  const calculateContentMinHeight = useMemo(() => {
    if (collapsed) {
      return 45;
    }
    let minHeight = 45; // Header
    minHeight += 70; // Document Count
    minHeight += 50; // TopK Selector
    minHeight += 50; // Search Query
    minHeight += 50; // Search Button
    if (error) minHeight += 40; // Error
    if (results.length > 0 && !loading) minHeight += 300; // Results
    minHeight += 32 + 4; // Padding + border
    return minHeight;
  }, [collapsed, results.length, loading, error]);

  useEffect(() => {
    setContentMinHeight(calculateContentMinHeight);
  }, [calculateContentMinHeight]);

  // Load document count on mount
  useEffect(() => {
    loadDocumentCount();
  }, []);

  const loadDocumentCount = async () => {
    try {
      const count = vectorStoreService.getDocumentCount();
      setDocumentCount(count);
    } catch (error) {
      console.error('Failed to load document count:', error);
    }
  };

  // Handle search
  const handleSearch = useCallback(async () => {
    if (!query.trim()) return;

    setLoading(true);
    setError('');
    setResults([]);

    if (data.onDataUpdate) {
      data.onDataUpdate(id, { loading: true, error: '', results: [] } as any);
    }

    try {
      const searchResults = await vectorStoreService.search(query, topK);
      setResults(searchResults);

      if (data.onDataUpdate) {
        data.onDataUpdate(id, {
          value: searchResults.map(r => r.content).join('\n\n'),
          results: searchResults,
          loading: false
        } as any);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Search failed';
      setError(errorMessage);
      if (data.onDataUpdate) {
        data.onDataUpdate(id, { error: errorMessage, loading: false });
      }
    } finally {
      setLoading(false);
    }
  }, [query, topK, id, data]);

  // Handle topK change
  const handleTopKChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value);
    setTopK(value);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { topK: value } as any);
    }
  }, [id, data]);

  // Handle query change
  const handleQueryChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
  }, []);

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
      data.onDataUpdate(id, { label: labelValue } as any);
    }
  }, [id, labelValue, data]);

  const handleLabelKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleLabelBlur();
    }
  }, [handleLabelBlur]);

  return (
    <ResizableNodeWrapper
      nodeId={id}
      selected={selected}
      minWidth={150}
      minHeight={contentMinHeight}
      className={`glass-node ${loading ? 'glass-node-loading' : ''} ${
        selected ? 'ring-2 ring-blue-500' : ''
      } ${collapsed ? 'glass-node-collapsed' : ''}`}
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
              {data.label || 'Vector Store (RAG)'}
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
          {/* Document Count */}
          <div className="mb-3 p-3 bg-purple-500/10 border border-purple-500/30 rounded">
            <label className="text-xs text-gray-400 block mb-1">Stored Documents:</label>
            <div className="text-lg font-semibold text-purple-400">{documentCount}</div>
          </div>

          {/* TopK Selector */}
          <div className="mb-3">
            <label className="text-xs text-gray-400 block mb-1">Top K Results:</label>
            <input
              type="number"
              min="1"
              max="10"
              value={topK}
              onChange={handleTopKChange}
              className="glass-input w-full"
            />
          </div>

          {/* Search Query */}
          <div className="mb-3">
            <label className="text-xs text-gray-400 block mb-1">Search Query:</label>
            <input
              type="text"
              value={query}
              onChange={handleQueryChange}
              placeholder="Enter search query..."
              className="glass-input w-full"
            />
          </div>

          {/* Search Button */}
          <button
            onClick={handleSearch}
            disabled={loading || !query.trim()}
            className="glass-button w-full py-2 font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>

          {/* Error */}
          {error && (
            <div className="mt-3 p-2 bg-red-500/20 border border-red-500/50 rounded text-red-400 text-xs">
              {error}
            </div>
          )}

          {/* Results */}
          {results.length > 0 && !loading && (
            <div className="mt-3 pt-3 border-t border-gray-600">
              <label className="text-xs text-gray-400 block mb-2">Search Results:</label>
              <div className="max-h-48 overflow-y-auto space-y-2">
                {results.map((result, index) => (
                  <div
                    key={index}
                    className="p-2 bg-blue-500/10 border border-blue-500/30 rounded"
                  >
                    <div className="text-xs text-blue-400 mb-1">
                      Score: {result.score.toFixed(3)}
                    </div>
                    <div className="text-sm text-gray-300">{result.content}</div>
                  </div>
                ))}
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
