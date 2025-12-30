import React, { useState, useCallback, useMemo } from 'react';
import { NodeProps, useReactFlow, useEdges } from 'reactflow';
import NodeWrapper from '../NodeWrapper';
import type { NodeData } from '../../types';
import '../../styles/glassmorphism.css';

export default function PromptViewer({ data, id, selected }: NodeProps<NodeData>) {
  const [copied, setCopied] = useState(false);
  const { getNodes } = useReactFlow();
  const edges = useEdges();

  // Get prompt from connected AI node
  const promptContent = useMemo(() => {
    // First, try to use the prompt from data (if manually set)
    if (data.prompt) {
      return data.prompt;
    }

    // Otherwise, find the connected AI node and get its prompt
    const incomingEdges = edges.filter(e => e.target === id);
    if (incomingEdges.length > 0) {
      const sourceNodeId = incomingEdges[0].source;
      const nodes = getNodes() as any[];
      const sourceNode = nodes.find(n => n.id === sourceNodeId);
      
      // Check if it's an AI node and has a prompt
      if (sourceNode && sourceNode.type === 'universalAI' && sourceNode.data.prompt) {
        return sourceNode.data.prompt;
      }
    }

    return '';
  }, [data.prompt, id, edges, getNodes]);

  const handleCopy = useCallback(async () => {
    if (promptContent) {
      await navigator.clipboard.writeText(promptContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [promptContent]);

  return (
    <NodeWrapper
      data={data}
      id={id}
      selected={selected}
      label={data.label || 'Prompt Viewer'}
      minWidth={350}
      minHeight={200}
    >
      {promptContent ? (
        <div className="overflow-y-auto" style={{ maxHeight: '200px' }}>
          <pre className="text-sm text-gray-300 whitespace-pre-wrap break-words font-mono">
            {promptContent}
          </pre>
        </div>
      ) : (
        <div className="text-gray-500 text-sm text-center py-8">
          No prompt to display. Connect an AI node to view its prompt.
        </div>
      )}

      {/* Footer */}
      <div className="px-4 py-2 border-t border-gray-600 mt-2 flex items-center justify-between">
        <span className="text-xs text-gray-400">
          {promptContent.length} characters
        </span>
        <button
          onClick={handleCopy}
          disabled={!promptContent}
          className="text-xs text-gray-300 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {copied ? '✓ Copied!' : 'Copy to Clipboard'}
        </button>
      </div>
    </NodeWrapper>
  );
}
