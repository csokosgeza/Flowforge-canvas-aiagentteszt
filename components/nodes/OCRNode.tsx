import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Handle, Position, NodeProps, useReactFlow, useEdges } from 'reactflow';
import ResizableNodeWrapper from './ResizableNodeWrapper';
import type { OCRNodeData, FileData, VariableMap } from '../../types';
import { resolveAllVariables } from '../../utils/variableResolver';
import { ocrService } from '../../services/ocrService';
import '../../styles/glassmorphism.css';

const SUPPORTED_LANGUAGES = [
  { code: 'eng', name: 'English' },
  { code: 'hun', name: 'Hungarian' },
  { code: 'deu', name: 'German' },
  { code: 'fra', name: 'French' },
  { code: 'spa', name: 'Spanish' },
  { code: 'ita', name: 'Italian' },
  { code: 'por', name: 'Portuguese' },
  { code: 'rus', name: 'Russian' },
  { code: 'chi_sim', name: 'Chinese (Simplified)' },
  { code: 'jpn', name: 'Japanese' },
  { code: 'kor', name: 'Korean' },
];

export default function OCRNode({ data, id, selected }: NodeProps<OCRNodeData>) {
  const [language, setLanguage] = useState(data.language || 'eng');
  const [confidence, setConfidence] = useState(data.confidence || 50);
  const [extractedText, setExtractedText] = useState(data.extractedText || '');
  const [progress, setProgress] = useState(data.progress || 0);
  const [loading, setLoading] = useState(data.loading || false);
  const [error, setError] = useState(data.error || '');
  const [connectedImage, setConnectedImage] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(data.collapsed || false);
  const [contentMinHeight, setContentMinHeight] = useState(100);
  const [isEditingLabel, setIsEditingLabel] = useState(false);
  const [labelValue, setLabelValue] = useState(data.label || 'OCR (Text Recognition)');

  // Calculate content minimum height
  const calculateContentMinHeight = useCallback(() => {
    if (collapsed) {
      return 45;
    }
    let minHeight = 45; // Header
    if (connectedImage) minHeight += 150; // Connected Image Preview
    else minHeight += 60; // No image warning
    minHeight += 50; // Language Selector
    minHeight += 50; // Confidence Threshold
    minHeight += 50; // OCR Button
    if (loading) minHeight += 50; // Progress
    if (error) minHeight += 40; // Error
    if (extractedText && !loading) minHeight += 200; // Extracted Text
    minHeight += 32 + 4; // Padding + border
    return minHeight;
  }, [collapsed, connectedImage, loading, error, extractedText]);

  useEffect(() => {
    setContentMinHeight(calculateContentMinHeight());
  }, [collapsed, calculateContentMinHeight]);

  const { getNodes } = useReactFlow();
  const edges = useEdges();

  // Resolve variables from connected nodes
  const variables = useMemo<VariableMap>(() => {
    return resolveAllVariables(id, getNodes() as any, edges as any);
  }, [id, edges, getNodes]);

  // Find connected image
  useEffect(() => {
    const imageValue = Object.values(variables).find(v =>
      typeof v === 'string' && v.startsWith('data:image/')
    );
    setConnectedImage(imageValue as string || null);
  }, [variables]);

  // Handle OCR
  const handleOCR = useCallback(async () => {
    if (!connectedImage) {
      setError('No image connected. Please connect a FileInput node with an image.');
      return;
    }

    setLoading(true);
    setError('');
    setProgress(0);
    setExtractedText('');

    if (data.onDataUpdate) {
      data.onDataUpdate(id, { loading: true, error: '', progress: 0, extractedText: '' } as any);
    }

    try {
      const result = await ocrService.recognizeText(
        connectedImage,
        language,
        (progress) => {
          setProgress(progress);
          if (data.onDataUpdate) {
            data.onDataUpdate(id, { progress } as any);
          }
        }
      );

      // Filter by confidence
      if (result.confidence < confidence) {
        setError(`Low confidence (${result.confidence.toFixed(1)}%). Try a clearer image.`);
      } else {
        setExtractedText(result.text);
        if (data.onDataUpdate) {
          data.onDataUpdate(id, {
            value: result.text,
            extractedText: result.text,
            loading: false
          } as any);
        }
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'OCR failed';
      setError(errorMessage);
      if (data.onDataUpdate) {
        data.onDataUpdate(id, { error: errorMessage, loading: false } as any);
      }
    } finally {
      setLoading(false);
    }
  }, [connectedImage, language, confidence, id, data]);

  // Handle language change
  const handleLanguageChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    setLanguage(e.target.value);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { language: e.target.value } as any);
    }
  }, [id, data]);

  // Handle confidence change
  const handleConfidenceChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value);
    setConfidence(value);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { confidence: value } as any);
    }
  }, [id, data]);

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
              {data.label || 'OCR (Text Recognition)'}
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
          {/* Connected Image Preview */}
          {connectedImage && (
            <div className="mb-3">
              <label className="text-xs text-gray-400 block mb-1">Connected Image:</label>
              <img
                src={connectedImage}
                alt="Preview"
                className="w-full h-32 object-contain rounded border border-gray-600"
              />
            </div>
          )}

          {!connectedImage && (
            <div className="mb-3 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded">
              <p className="text-xs text-yellow-400">
                ⚠️ No image connected. Connect a FileInput node with an image.
              </p>
            </div>
          )}

          {/* Language Selector */}
          <div className="mb-3">
            <label className="text-xs text-gray-400 block mb-1">Language:</label>
            <select
              value={language}
              onChange={handleLanguageChange}
              className="glass-input w-full"
            >
              {SUPPORTED_LANGUAGES.map(lang => (
                <option key={lang.code} value={lang.code}>
                  {lang.name}
                </option>
              ))}
            </select>
          </div>

          {/* Confidence Threshold */}
          <div className="mb-3">
            <label className="text-xs text-gray-400 block mb-1">
              Min Confidence: {confidence}%
            </label>
            <input
              type="range"
              min="0"
              max="100"
              value={confidence}
              onChange={handleConfidenceChange}
              className="w-full"
            />
          </div>

          {/* OCR Button */}
          <button
            onClick={handleOCR}
            disabled={loading || !connectedImage}
            className="glass-button w-full py-2 font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Recognizing...' : 'Extract Text'}
          </button>

          {/* Progress */}
          {loading && (
            <div className="mt-3">
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>Progress</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full bg-gray-700 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="mt-3 p-2 bg-red-500/20 border border-red-500/50 rounded text-red-400 text-xs">
              {error}
            </div>
          )}

          {/* Extracted Text */}
          {extractedText && !loading && (
            <div className="mt-3 pt-3 border-t border-gray-600">
              <label className="text-xs text-gray-400 block mb-2">Extracted Text:</label>
              <div className="max-h-48 overflow-y-auto glass-node-content rounded p-3">
                <pre className="text-sm text-gray-300 whitespace-pre-wrap">{extractedText}</pre>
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
