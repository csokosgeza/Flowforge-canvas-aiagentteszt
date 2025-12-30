# Phase 8-10: Advanced Nodes Implementation Guide

## Overview

This guide covers the implementation of three advanced nodes for the NeuroFlow Canvas application:

1. **VectorStoreNode (RAG)** - Semantic search using Voy vector store
2. **OCRNode (Tesseract.js)** - Optical Character Recognition for images
3. **MemoryNode** - Context storage for AI responses

---

## Phase 8: VectorStoreNode (RAG with Voy)

### Overview

The VectorStoreNode enables Retrieval-Augmented Generation (RAG) by storing text documents as vector embeddings and performing semantic search to retrieve relevant context for AI prompts.

### Architecture

```mermaid
graph TD
    A[Text Input] --> B[VectorStoreNode]
    B --> C[Voy Vector Store]
    B --> D[Embedding Service]
    C --> E[Semantic Search]
    E --> F[UniversalAINode]
    F --> G[AI Response with Context]
```

### Technology Stack

- **Voy**: WASM vector similarity search engine written in Rust
- **OpenAI Embeddings**: For converting text to vectors (requires API key)
- **LangChain.js**: Integration layer for Voy

### Installation

```bash
npm install voy-search @langchain/openai @langchain/community @langchain/core
```

### Type Definitions

Add to [`types.ts`](../types.ts):

```typescript
// VectorStoreNode types
export interface VectorStoreNodeData extends NodeData {
  documents: StoredDocument[]; // Stored documents
  topK: number; // Number of results to return
  query?: string; // Search query
  results?: SearchResult[]; // Search results
  loading?: boolean; // Loading state
  error?: string; // Error message
}

export interface StoredDocument {
  id: string;
  content: string;
  metadata?: {
    source?: string;
    timestamp?: number;
    [key: string]: any;
  };
}

export interface SearchResult {
  content: string;
  score: number;
  metadata?: {
    source?: string;
    timestamp?: number;
    [key: string]: any;
  };
}
```

### Service Implementation

Create [`services/vectorStoreService.ts`](../services/vectorStoreService.ts):

```typescript
import { Voy as VoyClient } from 'voy-search';
import { OpenAIEmbeddings } from '@langchain/openai';
import { secureStorageService } from './secureStorageService';
import type { StoredDocument, SearchResult } from '../types';

class VectorStoreService {
  private voyClient: VoyClient | null = null;
  private embeddings: OpenAIEmbeddings | null = null;
  private documents: Map<string, StoredDocument> = new Map();
  private initialized = false;

  async initialize() {
    if (this.initialized) return;

    try {
      // Initialize Voy client
      this.voyClient = new VoyClient();

      // Initialize OpenAI embeddings
      const apiKey = secureStorageService.getAPIKey('openai');
      if (!apiKey) {
        throw new Error('OpenAI API key not found. Please set it in API Key Manager.');
      }

      this.embeddings = new OpenAIEmbeddings({
        openAIApiKey: apiKey,
        modelName: 'text-embedding-3-small'
      });

      this.initialized = true;
    } catch (error) {
      console.error('Failed to initialize VectorStoreService:', error);
      throw error;
    }
  }

  async addDocument(content: string, metadata?: any): Promise<string> {
    if (!this.voyClient || !this.embeddings) {
      await this.initialize();
    }

    const id = `doc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const document: StoredDocument = {
      id,
      content,
      metadata: {
        ...metadata,
        timestamp: Date.now()
      }
    };

    // Generate embedding
    const embedding = await this.embeddings.embedQuery(content);

    // Add to Voy store
    this.voyClient.addVector(embedding, id);

    // Store document metadata
    this.documents.set(id, document);

    return id;
  }

  async addDocuments(documents: Array<{ content: string; metadata?: any }>): Promise<string[]> {
    const ids: string[] = [];
    for (const doc of documents) {
      const id = await this.addDocument(doc.content, doc.metadata);
      ids.push(id);
    }
    return ids;
  }

  async search(query: string, topK: number = 3): Promise<SearchResult[]> {
    if (!this.voyClient || !this.embeddings) {
      await this.initialize();
    }

    // Generate query embedding
    const queryEmbedding = await this.embeddings.embedQuery(query);

    // Perform similarity search
    const results = this.voyClient.search(queryEmbedding, topK);

    // Map results to SearchResult format
    return results.map(([id, score]: [string, number]) => {
      const doc = this.documents.get(id);
      if (!doc) {
        return {
          content: '',
          score: 0
        };
      }
      return {
        content: doc.content,
        score: 1 - score, // Convert distance to similarity score
        metadata: doc.metadata
      };
    }).filter(r => r.content.length > 0);
  }

  async deleteDocument(id: string): Promise<void> {
    this.documents.delete(id);
    // Note: Voy doesn't support deletion in current version
    // You would need to rebuild the index
  }

  async clearAll(): Promise<void> {
    this.documents.clear();
    this.voyClient = new VoyClient();
  }

  getDocumentCount(): number {
    return this.documents.size;
  }

  getDocuments(): StoredDocument[] {
    return Array.from(this.documents.values());
  }
}

export const vectorStoreService = new VectorStoreService();
```

### Node Implementation

Create [`components/nodes/VectorStoreNode.tsx`](../components/nodes/VectorStoreNode.tsx):

```typescript
import React, { useState, useCallback, useEffect } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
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
      data.onDataUpdate(id, { loading: true, error: '', results: [] });
    }

    try {
      const searchResults = await vectorStoreService.search(query, topK);
      setResults(searchResults);

      if (data.onDataUpdate) {
        data.onDataUpdate(id, {
          value: searchResults.map(r => r.content).join('\n\n'),
          results: searchResults,
          loading: false
        });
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
      data.onDataUpdate(id, { topK: value });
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

  return (
    <div
      className={`glass-node ${loading ? 'glass-node-loading' : ''} ${
        selected ? 'ring-2 ring-blue-500' : ''
      }`}
      style={{
        minWidth: '380px',
        maxWidth: '520px',
        padding: '0',
      }}
    >
      {/* Header */}
      <div className="glass-node-header relative">
        <span className="text-white font-semibold text-sm">Vector Store (RAG)</span>
        <button
          onClick={handleDelete}
          className="text-gray-400 hover:text-red-500 transition-colors ml-2 text-lg font-bold"
          title="Delete node"
        >
          ×
        </button>
      </div>

      {/* Content */}
      <div className="glass-node-content">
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
    </div>
  );
}
```

### Integration with App.tsx

Add to [`types.ts`](../types.ts):

```typescript
export type NodeType =
  | "textInput"
  | "fileInput"
  | "universalAI"
  | "textViewer"
  | "imageViewer"
  | "htmlViewer"
  | "docxComposer"
  | "condition"
  | "webhook"
  | "variable"
  | "vectorStore"; // Add this
```

Add to [`App.tsx`](../App.tsx):

```typescript
import VectorStoreNode from './components/nodes/VectorStoreNode';

const nodeTypes = {
  textInput: TextInputNode,
  fileInput: FileInputNode,
  universalAI: UniversalAINode,
  textViewer: TextViewerNode,
  imageViewer: ImageViewerNode,
  htmlViewer: HTMLViewerNode,
  docxComposer: DocxComposerNode,
  condition: ConditionNode,
  webhook: WebhookNode,
  variable: VariableNode,
  vectorStore: VectorStoreNode, // Add this
};
```

---

## Phase 9: OCRNode (Tesseract.js)

### Overview

The OCRNode enables Optical Character Recognition (OCR) for images, extracting text from images and making it available as string output for processing by other nodes.

### Architecture

```mermaid
graph TD
    A[FileInputNode] -->|Image Base64| B[OCRNode]
    B -->|Tesseract.js| C[Text Recognition]
    C -->|Extracted Text| D[UniversalAINode]
    D --> E[AI Processing]
```

### Technology Stack

- **Tesseract.js**: Pure JavaScript OCR engine supporting 100+ languages
- **WASM**: WebAssembly for browser-based OCR

### Installation

```bash
npm install tesseract.js
```

### Type Definitions

Add to [`types.ts`](../types.ts):

```typescript
// OCRNode types
export interface OCRNodeData extends NodeData {
  language: string; // OCR language (e.g., 'eng', 'hun', 'fra')
  confidence: number; // Minimum confidence threshold
  extractedText?: string; // Extracted text
  progress: number; // Recognition progress (0-100)
  loading?: boolean; // Loading state
  error?: string; // Error message
}
```

### Service Implementation

Create [`services/ocrService.ts`](../services/ocrService.ts):

```typescript
import Tesseract from 'tesseract.js';

export interface OCRResult {
  text: string;
  confidence: number;
}

class OCRService {
  private worker: Tesseract.Worker | null = null;

  async initializeWorker(language: string = 'eng'): Promise<void> {
    if (this.worker) {
      await this.worker.terminate();
    }

    this.worker = await Tesseract.createWorker(language);
  }

  async recognizeText(
    image: string,
    language: string = 'eng',
    onProgress?: (progress: number) => void
  ): Promise<OCRResult> {
    if (!this.worker || language !== this.worker.recognize) {
      await this.initializeWorker(language);
    }

    try {
      const result = await this.worker.recognize(image, {}, {
        logger: (m: any) => {
          if (m.status === 'recognizing text' && onProgress) {
            onProgress(Math.round(m.progress * 100));
          }
        }
      });

      return {
        text: result.data.text,
        confidence: result.data.confidence
      };
    } catch (error) {
      console.error('OCR recognition failed:', error);
      throw error;
    }
  }

  async terminate(): Promise<void> {
    if (this.worker) {
      await this.worker.terminate();
      this.worker = null;
    }
  }
}

export const ocrService = new OCRService();
```

### Node Implementation

Create [`components/nodes/OCRNode.tsx`](../components/nodes/OCRNode.tsx):

```typescript
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Handle, Position, NodeProps, useReactFlow, useEdges } from 'reactflow';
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
      data.onDataUpdate(id, { loading: true, error: '', progress: 0, extractedText: '' });
    }

    try {
      const result = await ocrService.recognizeText(
        connectedImage,
        language,
        (progress) => {
          setProgress(progress);
          if (data.onDataUpdate) {
            data.onDataUpdate(id, { progress });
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
          });
        }
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'OCR failed';
      setError(errorMessage);
      if (data.onDataUpdate) {
        data.onDataUpdate(id, { error: errorMessage, loading: false });
      }
    } finally {
      setLoading(false);
    }
  }, [connectedImage, language, confidence, id, data]);

  // Handle language change
  const handleLanguageChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    setLanguage(e.target.value);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { language: e.target.value });
    }
  }, [id, data]);

  // Handle confidence change
  const handleConfidenceChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value);
    setConfidence(value);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { confidence: value });
    }
  }, [id, data]);

  // Handle delete
  const handleDelete = useCallback(() => {
    if (data.onDelete) {
      data.onDelete(id);
    }
  }, [id, data]);

  return (
    <div
      className={`glass-node ${loading ? 'glass-node-loading' : ''} ${
        selected ? 'ring-2 ring-blue-500' : ''
      }`}
      style={{
        minWidth: '380px',
        maxWidth: '520px',
        padding: '0',
      }}
    >
      {/* Header */}
      <div className="glass-node-header relative">
        <span className="text-white font-semibold text-sm">OCR (Text Recognition)</span>
        <button
          onClick={handleDelete}
          className="text-gray-400 hover:text-red-500 transition-colors ml-2 text-lg font-bold"
          title="Delete node"
        >
          ×
        </button>
      </div>

      {/* Content */}
      <div className="glass-node-content">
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
    </div>
  );
}
```

### Integration with App.tsx

Add to [`types.ts`](../types.ts):

```typescript
export type NodeType =
  | "textInput"
  | "fileInput"
  | "universalAI"
  | "textViewer"
  | "imageViewer"
  | "htmlViewer"
  | "docxComposer"
  | "condition"
  | "webhook"
  | "variable"
  | "vectorStore"
  | "ocr"; // Add this
```

Add to [`App.tsx`](../App.tsx):

```typescript
import OCRNode from './components/nodes/OCRNode';

const nodeTypes = {
  textInput: TextInputNode,
  fileInput: FileInputNode,
  universalAI: UniversalAINode,
  textViewer: TextViewerNode,
  imageViewer: ImageViewerNode,
  htmlViewer: HTMLViewerNode,
  docxComposer: DocxComposerNode,
  condition: ConditionNode,
  webhook: WebhookNode,
  variable: VariableNode,
  vectorStore: VectorStoreNode,
  ocr: OCRNode, // Add this
};
```

---

## Phase 10: MemoryNode

### Overview

The MemoryNode stores AI responses in a list and provides them as context for subsequent AI generations, enabling conversational memory and context retention across multiple generations.

### Architecture

```mermaid
graph TD
    A[UniversalAINode] -->|AI Response| B[MemoryNode]
    B -->|Stored Context| C[UniversalAINode]
    C -->|Next Generation with Context| D[AI Response]
    D --> B
```

### Technology Stack

- **React State Management**: Local state for memory storage
- **IndexedDB**: Optional persistence for long-term storage

### Type Definitions

Add to [`types.ts`](../types.ts):

```typescript
// MemoryNode types
export interface MemoryNodeData extends NodeData {
  memories: MemoryEntry[]; // Stored memories
  maxMemories: number; // Maximum number of memories to store
  contextFormat: 'list' | 'paragraph' | 'json'; // Output format
  loading?: boolean; // Loading state
  error?: string; // Error message
}

export interface MemoryEntry {
  id: string;
  content: string;
  timestamp: number;
  metadata?: {
    source?: string;
    nodeType?: string;
    [key: string]: any;
  };
}
```

### Service Implementation

Create [`services/memoryService.ts`](../services/memoryService.ts):

```typescript
import type { MemoryEntry } from '../types';

class MemoryService {
  private memories: Map<string, MemoryEntry[]> = new Map();

  addMemory(nodeId: string, content: string, metadata?: any): void {
    const nodeMemories = this.memories.get(nodeId) || [];
    const entry: MemoryEntry = {
      id: `mem_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      content,
      timestamp: Date.now(),
      metadata
    };
    nodeMemories.push(entry);
    this.memories.set(nodeId, nodeMemories);
  }

  getMemories(nodeId: string): MemoryEntry[] {
    return this.memories.get(nodeId) || [];
  }

  getFormattedContext(
    nodeId: string,
    format: 'list' | 'paragraph' | 'json' = 'paragraph',
    maxMemories?: number
  ): string {
    const memories = this.getMemories(nodeId);
    const limitedMemories = maxMemories
      ? memories.slice(-maxMemories)
      : memories;

    switch (format) {
      case 'list':
        return limitedMemories
          .map((m, i) => `${i + 1}. ${m.content}`)
          .join('\n');
      case 'json':
        return JSON.stringify(limitedMemories.map(m => ({
          content: m.content,
          timestamp: m.timestamp
        })), null, 2);
      case 'paragraph':
      default:
        return limitedMemories.map(m => m.content).join('\n\n');
    }
  }

  clearMemories(nodeId: string): void {
    this.memories.set(nodeId, []);
  }

  deleteMemory(nodeId: string, memoryId: string): void {
    const nodeMemories = this.memories.get(nodeId) || [];
    const filtered = nodeMemories.filter(m => m.id !== memoryId);
    this.memories.set(nodeId, filtered);
  }

  setMaxMemories(nodeId: string, maxMemories: number): void {
    const nodeMemories = this.memories.get(nodeId) || [];
    if (nodeMemories.length > maxMemories) {
      const trimmed = nodeMemories.slice(-maxMemories);
      this.memories.set(nodeId, trimmed);
    }
  }
}

export const memoryService = new MemoryService();
```

### Node Implementation

Create [`components/nodes/MemoryNode.tsx`](../components/nodes/MemoryNode.tsx):

```typescript
import React, { useState, useCallback, useEffect } from 'react';
import { Handle, Position, NodeProps, useReactFlow, useEdges } from 'reactflow';
import type { MemoryNodeData, MemoryEntry, VariableMap } from '../../types';
import { resolveAllVariables } from '../../utils/variableResolver';
import { memoryService } from '../../services/memoryService';
import '../../styles/glassmorphism.css';

export default function MemoryNode({ data, id, selected }: NodeProps<MemoryNodeData>) {
  const [memories, setMemories] = useState<MemoryEntry[]>(data.memories || []);
  const [maxMemories, setMaxMemories] = useState(data.maxMemories || 10);
  const [contextFormat, setContextFormat] = useState<'list' | 'paragraph' | 'json'>(
    data.contextFormat || 'paragraph'
  );
  const [loading, setLoading] = useState(data.loading || false);
  const [error, setError] = useState(data.error || '');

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
    if (updatedMemories.length > maxMemories) {
      memoryService.setMaxMemories(id, maxMemories);
      const trimmedMemories = memoryService.getMemories(id);
      setMemories(trimmedMemories);
    }

    if (data.onDataUpdate) {
      data.onDataUpdate(id, {
        value: memoryService.getFormattedContext(id, contextFormat, maxMemories),
        memories: trimmedMemories || updatedMemories
      });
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
      });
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
      });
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
      });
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
      });
    }
  }, [id, maxMemories, data]);

  // Handle delete
  const handleDelete = useCallback(() => {
    if (data.onDelete) {
      data.onDelete(id);
    }
  }, [id, data]);

  // Format timestamp
  const formatTimestamp = (timestamp: number): string => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString();
  };

  return (
    <div
      className={`glass-node ${selected ? 'ring-2 ring-blue-500' : ''}`}
      style={{
        minWidth: '380px',
        maxWidth: '520px',
        padding: '0',
      }}
    >
      {/* Header */}
      <div className="glass-node-header relative">
        <span className="text-white font-semibold text-sm">Memory (Context)</span>
        <button
          onClick={handleDelete}
          className="text-gray-400 hover:text-red-500 transition-colors ml-2 text-lg font-bold"
          title="Delete node"
        >
          ×
        </button>
      </div>

      {/* Content */}
      <div className="glass-node-content">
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
    </div>
  );
}
```

### Integration with App.tsx

Add to [`types.ts`](../types.ts):

```typescript
export type NodeType =
  | "textInput"
  | "fileInput"
  | "universalAI"
  | "textViewer"
  | "imageViewer"
  | "htmlViewer"
  | "docxComposer"
  | "condition"
  | "webhook"
  | "variable"
  | "vectorStore"
  | "ocr"
  | "memory"; // Add this
```

Add to [`App.tsx`](../App.tsx):

```typescript
import MemoryNode from './components/nodes/MemoryNode';

const nodeTypes = {
  textInput: TextInputNode,
  fileInput: FileInputNode,
  universalAI: UniversalAINode,
  textViewer: TextViewerNode,
  imageViewer: ImageViewerNode,
  htmlViewer: HTMLViewerNode,
  docxComposer: DocxComposerNode,
  condition: ConditionNode,
  webhook: WebhookNode,
  variable: VariableNode,
  vectorStore: VectorStoreNode,
  ocr: OCRNode,
  memory: MemoryNode, // Add this
};
```

---

## Installation Commands

```bash
# Install Voy and dependencies for VectorStoreNode
npm install voy-search @langchain/openai @langchain/community @langchain/core

# Install Tesseract.js for OCRNode
npm install tesseract.js
```

---

## Usage Examples

### VectorStoreNode Example

```
TextInputNode → VectorStoreNode → UniversalAINode
```

1. Add text documents to VectorStoreNode (via connected nodes)
2. Enter search query
3. VectorStoreNode returns relevant documents
4. UniversalAINode uses retrieved documents as context

### OCRNode Example

```
FileInputNode → OCRNode → UniversalAINode
```

1. Upload image to FileInputNode
2. Connect to OCRNode
3. Select language and confidence threshold
4. Click "Extract Text"
5. OCRNode returns extracted text
6. UniversalAINode processes the text

### MemoryNode Example

```
UniversalAINode → MemoryNode → UniversalAINode
```

1. First UniversalAINode generates response
2. Connect output to MemoryNode
3. MemoryNode stores response
4. Connect MemoryNode to second UniversalAINode
5. Second generation uses stored context

---

## Summary

This guide provides complete implementation details for three advanced nodes:

| Node | Purpose | Key Features |
|------|---------|--------------|
| **VectorStoreNode** | RAG semantic search | Voy vector store, OpenAI embeddings, similarity search |
| **OCRNode** | Image text extraction | Tesseract.js, 100+ languages, confidence filtering |
| **MemoryNode** | Context retention | Memory storage, multiple formats, max memory limit |

All nodes follow the existing Glassmorphism UI pattern and integrate seamlessly with the NeuroFlow Canvas architecture.
