import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import ResizableNodeWrapper from './ResizableNodeWrapper';
import { WebhookNodeData } from '../../types';
import './WebhookNode.css';
import '../../styles/glassmorphism.css';

const WebhookNode: React.FC<NodeProps<WebhookNodeData>> = ({ id, data, selected }) => {
  const [url, setUrl] = useState(data.url || '');
  const [method, setMethod] = useState<'GET' | 'POST' | 'PUT' | 'DELETE'>(data.method || 'POST');
  const [headers, setHeaders] = useState<Record<string, string>>(data.headers || { 'Content-Type': 'application/json' });
  const [body, setBody] = useState(data.body || '{}');
  const [autoSend, setAutoSend] = useState(data.autoSend ?? false);
  const [response, setResponse] = useState(data.response || '');
  const [statusCode, setStatusCode] = useState<number | undefined>(data.statusCode);
  const [loading, setLoading] = useState(data.loading || false);
  const [error, setError] = useState<string>(data.error || '');
  const [collapsed, setCollapsed] = useState(data.collapsed || false);
  const [contentMinHeight, setContentMinHeight] = useState(100);
  const [isEditingLabel, setIsEditingLabel] = useState(false);
  const [labelValue, setLabelValue] = useState(data.label || 'Webhook');

  // Calculate content minimum height
  const calculateContentMinHeight = useMemo(() => {
    if (collapsed) {
      return 45;
    }
    let minHeight = 45; // Header
    minHeight += 60; // URL input
    minHeight += 50; // Method selector
    minHeight += 60 + (Object.keys(headers).length * 50); // Headers
    if (method === 'POST' || method === 'PUT') minHeight += 100; // Body
    minHeight += 30; // Auto-send toggle
    minHeight += 50; // Send button
    if (response) minHeight += 150; // Response display
    if (error) minHeight += 60; // Error display
    if (data.value) minHeight += 50; // Incoming data indicator
    minHeight += 32 + 4; // Padding + border
    return minHeight;
  }, [collapsed, headers, method, response, error, data.value]);

  useEffect(() => {
    setContentMinHeight(calculateContentMinHeight);
  }, [calculateContentMinHeight]);

  // Update data when values change
  useEffect(() => {
    if (data.onDataUpdate) {
      data.onDataUpdate(id, {
        url,
        method,
        headers,
        body,
        autoSend,
        response,
        statusCode,
        loading,
        error
      } as Partial<WebhookNodeData>);
    }
  }, [url, method, headers, body, autoSend, response, statusCode, loading, error, id, data.onDataUpdate]);

  // Auto-send when autoSend is enabled and data is received
  useEffect(() => {
    if (autoSend && url && data.value) {
      sendWebhook();
    }
  }, [data.value, autoSend]);

  const handleToggleCollapse = () => {
    const newCollapsed = !collapsed;
    setCollapsed(newCollapsed);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { collapsed: newCollapsed } as Partial<WebhookNodeData>);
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
      data.onDataUpdate(id, { label: labelValue } as Partial<WebhookNodeData>);
    }
  };

  const handleLabelKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleLabelBlur();
    }
  };

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUrl(e.target.value);
    setError('');
  };

  const handleMethodChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setMethod(e.target.value as 'GET' | 'POST' | 'PUT' | 'DELETE');
  };

  const handleHeaderChange = (key: string, value: string) => {
    setHeaders(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const addHeader = () => {
    setHeaders(prev => ({
      ...prev,
      [`header-${Object.keys(prev).length + 1}`]: ''
    }));
  };

  const removeHeader = (key: string) => {
    const newHeaders = { ...headers };
    delete newHeaders[key];
    setHeaders(newHeaders);
  };

  const handleBodyChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setBody(e.target.value);
  };

  const handleAutoSendToggle = () => {
    setAutoSend(!autoSend);
  };

  const sendWebhook = async () => {
    if (!url) {
      setError('URL is required');
      return;
    }

    setLoading(true);
    setError('');
    setResponse('');
    setStatusCode(undefined);

    try {
      // Prepare request options
      const requestOptions: RequestInit = {
        method,
        headers: headers,
      };

      // Add body for POST/PUT requests
      if ((method === 'POST' || method === 'PUT') && body) {
        try {
          // Try to parse as JSON and merge with incoming data
          const parsedBody = JSON.parse(body);
          const mergedBody = {
            ...parsedBody,
            data: data.value || data.files || null
          };
          requestOptions.body = JSON.stringify(mergedBody);
        } catch {
          // If not valid JSON, use as-is with data appended
          requestOptions.body = JSON.stringify({
            body: body,
            data: data.value || data.files || null
          });
        }
      }

      // Send request
      const response = await fetch(url, requestOptions);
      const statusCode = response.status;
      const responseText = await response.text();

      setResponse(responseText);
      setStatusCode(statusCode);

      if (!response.ok) {
        setError(`HTTP ${statusCode}: ${response.statusText}`);
      }

      // Update node data with response
      if (data.onDataUpdate) {
        data.onDataUpdate(id, {
          response: responseText,
          statusCode,
          loading: false,
          error: response.ok ? '' : `HTTP ${statusCode}: ${response.statusText}`
        } as Partial<WebhookNodeData>);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to send webhook';
      setError(errorMessage);
      setLoading(false);
      
      if (data.onDataUpdate) {
        data.onDataUpdate(id, {
          loading: false,
          error: errorMessage
        } as Partial<WebhookNodeData>);
      }
    }
  };

  const clearResponse = () => {
    setResponse('');
    setStatusCode(undefined);
    setError('');
  };

  return (
    <ResizableNodeWrapper
      nodeId={id}
      selected={selected}
      minWidth={150}
      minHeight={contentMinHeight}
      className={`glass-node ${selected ? 'ring-2 ring-blue-500' : ''} ${collapsed ? 'glass-node-collapsed' : ''}`}
      style={{
        minWidth: '400px',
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
              {data.label || 'Webhook'}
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
          {/* URL input */}
          <div className="mb-3">
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              URL
            </label>
            <input
              type="url"
              value={url}
              onChange={handleUrlChange}
              placeholder="https://api.example.com/webhook"
              className={`glass-input ${error ? 'border-red-500' : ''}`}
            />
          </div>

          {/* Method selector */}
          <div className="mb-3">
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Method
            </label>
            <select
              value={method}
              onChange={handleMethodChange}
              className="glass-input"
            >
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PUT">PUT</option>
              <option value="DELETE">DELETE</option>
            </select>
          </div>

          {/* Headers */}
          <div className="mb-3">
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Headers
            </label>
            <div className="space-y-2">
              {Object.entries(headers).map(([key, value]) => (
                <div key={key} className="flex gap-2">
                  <input
                    type="text"
                    value={key}
                    onChange={(e) => {
                      const newHeaders = { ...headers };
                      delete newHeaders[key];
                      newHeaders[e.target.value] = value;
                      setHeaders(newHeaders);
                    }}
                    placeholder="Header name"
                    className="glass-input flex-1"
                  />
                  <input
                    type="text"
                    value={value}
                    onChange={(e) => handleHeaderChange(key, e.target.value)}
                    placeholder="Value"
                    className="glass-input flex-1"
                  />
                  <button
                    onClick={() => removeHeader(key)}
                    className="glass-button text-red-400 hover:text-red-300 px-2"
                  >
                    ✕
                  </button>
                </div>
              ))}
              <button
                onClick={addHeader}
                className="glass-button text-xs w-full"
              >
                + Add Header
              </button>
            </div>
          </div>

          {/* Body (for POST/PUT) */}
          {(method === 'POST' || method === 'PUT') && (
            <div className="mb-3">
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Request Body (JSON)
              </label>
              <textarea
                value={body}
                onChange={handleBodyChange}
                placeholder='{"key": "value"}'
                className="glass-input"
                rows={3}
              />
              <p className="text-xs text-gray-400 mt-1">
                Incoming data will be merged into "data" field
              </p>
            </div>
          )}

          {/* Auto-send toggle */}
          <div className="mb-3 flex items-center gap-2">
            <input
              type="checkbox"
              id={`auto-send-${id}`}
              checked={autoSend}
              onChange={handleAutoSendToggle}
              className="w-4 h-4 rounded"
            />
            <label htmlFor={`auto-send-${id}`} className="text-xs text-gray-300">
              Auto-send on data update
            </label>
          </div>

          {/* Send button */}
          <button
            onClick={sendWebhook}
            disabled={loading || !url}
            className={`glass-button w-full ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {loading ? 'Sending...' : 'Send Webhook'}
          </button>

          {/* Response display */}
          {response && (
            <div className="mt-4 p-3 bg-black/20 rounded-lg border border-white/10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-gray-300">
                  Response
                </span>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-bold ${
                    statusCode && statusCode >= 200 && statusCode < 300 ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {statusCode}
                  </span>
                  <button
                    onClick={clearResponse}
                    className="text-xs text-gray-400 hover:text-gray-300"
                  >
                    Clear
                  </button>
                </div>
              </div>
              <pre className="text-xs text-gray-300 overflow-auto max-h-40 whitespace-pre-wrap">
                {response}
              </pre>
            </div>
          )}

          {/* Error display */}
          {error && (
            <div className="mt-3 p-3 bg-red-500/10 rounded-lg border border-red-500/30">
              <p className="text-xs text-red-400">{error}</p>
            </div>
          )}

          {/* Incoming data indicator */}
          {data.value && (
            <div className="mt-3 p-2 bg-blue-500/10 rounded-lg border border-blue-500/30">
              <p className="text-xs text-blue-400">
                ✓ Data received: {typeof data.value === 'string' ? data.value.substring(0, 50) + '...' : 'Object'}
              </p>
            </div>
          )}
        </div>
      )}

      <Handle
        type="source"
        position={Position.Right}
        className="glass-handle"
      />
    </ResizableNodeWrapper>
  );
};

export default WebhookNode;
