import React, { useState, useCallback, useMemo } from 'react';
import { NodeProps } from 'reactflow';
import { marked } from 'marked';
import NodeWrapper from '../NodeWrapper';
import type { NodeData, Source } from '../../types';
import '../../styles/glassmorphism.css';

// TextViewer Component
export function TextViewer({ data, id, selected }: NodeProps<NodeData>) {
  const [copied, setCopied] = useState(false);

  const sourceData = useMemo(() => {
    return data.value || '';
  }, [data.value]);

  const content = useMemo(() => {
    if (typeof sourceData === 'string') {
      return marked.parse(sourceData) as string;
    }
    return '';
  }, [sourceData]);

  const handleCopy = useCallback(async () => {
    if (typeof sourceData === 'string') {
      await navigator.clipboard.writeText(sourceData);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [sourceData]);

  return (
    <NodeWrapper
      data={data}
      id={id}
      selected={selected}
      label={data.label || 'Text Viewer'}
      minWidth={350}
      minHeight={200}
    >
      {content ? (
        <div className="overflow-y-auto" style={{ maxHeight: '200px' }}>
          <div
            className="markdown-body"
            dangerouslySetInnerHTML={{ __html: content }}
          />
        </div>
      ) : (
        <div className="text-gray-500 text-sm text-center py-8">
          No content to display
        </div>
      )}

      {/* Sources */}
      {data.sources && data.sources.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-600">
          <p className="text-xs text-gray-400 mb-2">Sources:</p>
          <div className="flex flex-wrap gap-2">
            {data.sources.map((source: Source, index: number) => (
              <a
                key={index}
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-badge hover:bg-blue-500/30 transition-colors"
              >
                {source.title}
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="px-4 py-2 border-t border-gray-600 mt-2">
        <button
          onClick={handleCopy}
          className="text-xs text-gray-300 hover:text-white transition-colors"
        >
          {copied ? '✓ Copied!' : 'Copy to Clipboard'}
        </button>
      </div>
    </NodeWrapper>
  );
}

// ImageViewer Component
export function ImageViewer({ data, id, selected }: NodeProps<NodeData>) {
  const [zoom, setZoom] = useState(100);
  const [fullscreen, setFullscreen] = useState(false);

  const imageData = useMemo(() => {
    return data.value || '';
  }, [data.value]);

  const handleZoomIn = useCallback(() => {
    setZoom(prev => Math.min(prev + 25, 200));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom(prev => Math.max(prev - 25, 50));
  }, []);

  const handleResetZoom = useCallback(() => {
    setZoom(100);
  }, []);

  const handleDownload = useCallback(() => {
    if (imageData) {
      const link = document.createElement('a');
      link.href = imageData;
      link.download = `generated-image-${Date.now()}.png`;
      link.click();
    }
  }, [imageData]);

  return (
    <NodeWrapper
      data={data}
      id={id}
      selected={selected}
      label={data.label || 'Image Viewer'}
      minWidth={320}
      minHeight={300}
    >
      {imageData ? (
        <div 
          className={`relative glass-node-content rounded overflow-hidden ${
            fullscreen ? 'fixed inset-0 z-50 m-0 rounded-none' : 'h-64'
          }`}
        >
          <img
            src={imageData}
            alt="Generated"
            className="w-full h-full object-contain"
            style={{ transform: `scale(${zoom / 100})` }}
          />
          {fullscreen && (
            <button
              onClick={() => setFullscreen(false)}
              className="absolute top-4 right-4 bg-black/50 text-white px-3 py-1 rounded hover:bg-black/70"
            >
              Close Fullscreen
            </button>
          )}
        </div>
      ) : (
        <div className="glass-node-content rounded h-64 flex items-center justify-center">
          <div className="text-gray-500 text-sm text-center">
            No image to display
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex items-center justify-between mt-3">
        <div className="flex items-center gap-2">
          <button
            onClick={handleZoomOut}
            disabled={zoom <= 50}
            className="glass-button px-2 py-1 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
          >
            −
          </button>
          <span className="text-xs text-gray-300 w-12 text-center">{zoom}%</span>
          <button
            onClick={handleZoomIn}
            disabled={zoom >= 200}
            className="glass-button px-2 py-1 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
          >
            +
          </button>
          <button
            onClick={handleResetZoom}
            className="glass-button px-2 py-1 text-xs"
          >
            Reset
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFullscreen(!fullscreen)}
            className="glass-button px-2 py-1 text-xs"
            title="Toggle fullscreen"
          >
            ⛶
          </button>
          <button
            onClick={handleDownload}
            disabled={!imageData}
            className="glass-button px-3 py-1 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
            title="Download image"
          >
            ⬇
          </button>
        </div>
      </div>
    </NodeWrapper>
  );
}

// HTMLViewer Component
export function HTMLViewer({ data, id, selected }: NodeProps<NodeData>) {
  const [fullscreen, setFullscreen] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const iframeRef = React.useRef<HTMLIFrameElement>(null);

  const htmlContent = useMemo(() => {
    const value = data.value || '';
    console.log('[HTMLViewer] Received data.value:', value ? `(${value.length} chars)` : 'empty');
    if (typeof value !== 'string') {
      console.log('[HTMLViewer] data.value is not a string:', typeof value);
      return '';
    }

    // Try to extract HTML from markdown code blocks (```html ... ```)
    const htmlCodeBlockMatch = value.match(/```html\s*([\s\S]*?)```/i);
    if (htmlCodeBlockMatch && htmlCodeBlockMatch[1]) {
      return htmlCodeBlockMatch[1].trim();
    }

    // Try to extract HTML from any code block (``` ... ```)
    const anyCodeBlockMatch = value.match(/```\s*([\s\S]*?)```/);
    if (anyCodeBlockMatch && anyCodeBlockMatch[1]) {
      const content = anyCodeBlockMatch[1].trim();
      // Check if it looks like HTML by looking for common HTML tags
      const htmlTags = ['<!DOCTYPE', '<html', '<head', '<body', '<div', '<h1', '<h2', '<h3', '<p', '<span', '<a', '<img', '<button', '<form', '<input', '<table', '<ul', '<ol', '<li'];
      if (htmlTags.some(tag => content.toLowerCase().startsWith(tag.toLowerCase()))) {
        return content;
      }
    }

    // Try to extract HTML content between tags
    const htmlMatch = value.match(/<[^>]+>[\s\S]*<\/[^>]+>/);
    if (htmlMatch) {
      return htmlMatch[0];
    }

    // If the whole value looks like HTML (starts with < and ends with >), use it
    if (value.trim().startsWith('<') && value.trim().endsWith('>')) {
      return value.trim();
    }

    // If no HTML found, try to find any HTML-like content
    const allHtmlMatches = value.match(/<[\w\s="'-\/]+>/g);
    if (allHtmlMatches && allHtmlMatches.length > 3) {
      // If there are multiple HTML tags, assume the whole content is HTML
      return value.trim();
    }

    // Otherwise return the whole value (will display as text in iframe)
    return value;
  }, [data.value]);

  // Update iframe content when htmlContent changes
  React.useEffect(() => {
    if (iframeRef.current && htmlContent) {
      const iframe = iframeRef.current;
      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (doc) {
        try {
          doc.open();
          doc.write(htmlContent);
          doc.close();
          console.log('[HTMLViewer] Updated iframe content, length:', htmlContent.length);
        } catch (error) {
          console.error('[HTMLViewer] Failed to update iframe:', error);
        }
      }
    }
  }, [htmlContent]);

  // Check if content looks like valid HTML
  const isValidHTML = useMemo(() => {
    if (!htmlContent) return false;
    const trimmed = htmlContent.trim();
    return trimmed.startsWith('<') && trimmed.endsWith('>') &&
           (trimmed.includes('</') || trimmed.includes('/>'));
  }, [htmlContent]);

  return (
    <NodeWrapper
      data={data}
      id={id}
      selected={selected}
      label={data.label || 'HTML Viewer'}
      minWidth={400}
      minHeight={350}
    >
      {htmlContent ? (
        <>
          {!isValidHTML && (
            <div className="mb-2 p-2 bg-yellow-500/20 border border-yellow-500/50 rounded text-xs text-yellow-400">
              ⚠️ No valid HTML detected. Showing raw content.
            </div>
          )}
          <div
            className={`relative bg-white rounded overflow-hidden ${
              fullscreen ? 'fixed inset-0 z-50 m-0 rounded-none' : 'h-64'
            }`}
          >
            <iframe
              ref={iframeRef}
              sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-modals"
              className="w-full h-full border-0"
              title="HTML Preview"
            />
            {fullscreen && (
              <button
                onClick={() => setFullscreen(false)}
                className="absolute top-4 right-4 bg-black/50 text-white px-3 py-1 rounded hover:bg-black/70 z-10"
              >
                Close Fullscreen
              </button>
            )}
          </div>
        </>
      ) : (
        <div className="bg-white rounded h-64 flex items-center justify-center">
          <div className="text-gray-500 text-sm text-center">
            No HTML to display
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex items-center justify-between mt-3">
        <button
          onClick={() => setShowDebug(!showDebug)}
          disabled={!htmlContent}
          className="glass-button px-3 py-1 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
          title="Toggle debug view"
        >
          {showDebug ? '🔼 Hide Debug' : '🔽 Show Debug'}
        </button>
        <button
          onClick={() => setFullscreen(!fullscreen)}
          disabled={!htmlContent}
          className="glass-button px-3 py-1 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
          title="Toggle fullscreen"
        >
          {fullscreen ? 'Close Fullscreen' : 'Full Screen'}
        </button>
      </div>

      {/* Debug View */}
      {showDebug && htmlContent && (
        <div className="mt-3 p-3 bg-gray-800 border border-gray-600 rounded">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-gray-400 font-semibold">Debug Info:</span>
            <span className={`text-xs px-2 py-1 rounded ${isValidHTML ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
              {isValidHTML ? 'Valid HTML' : 'Invalid HTML'}
            </span>
          </div>
          <div className="mb-2">
            <span className="text-xs text-gray-400">Content Length: {htmlContent.length} chars</span>
          </div>
          <div className="mb-2">
            <span className="text-xs text-gray-400">First 200 chars:</span>
            <pre className="text-xs text-green-400 mt-1 overflow-x-auto">
              {htmlContent.substring(0, 200)}
              {htmlContent.length > 200 ? '...' : ''}
            </pre>
          </div>
          <div>
            <span className="text-xs text-gray-400">Raw Value:</span>
            <pre className="text-xs text-blue-400 mt-1 overflow-x-auto max-h-32 overflow-y-auto">
              {typeof data.value === 'string' ? data.value.substring(0, 500) : 'N/A'}
              {typeof data.value === 'string' && data.value.length > 500 ? '...' : ''}
            </pre>
          </div>
        </div>
      )}
    </NodeWrapper>
  );
}
