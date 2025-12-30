// Core type definitions for NeuroFlow Canvas

export interface NodeData {
  // Basic node properties
  label?: string;
  value?: string;
  mimeType?: string;
  
  // Multi-file support
  files?: FileData[];
  
  // AI and processor properties
  prompt?: string;
  nodeType?: string;
  
  // Image generation
  aspectRatio?: AspectRatio;
  
  // Web search
  useSearch?: boolean;
  sources?: Source[];
  
  // Auto-run
  syncEnabled?: boolean;
  
  // State
  loading?: boolean;
  error?: string;
  
  // Collapsible state
  collapsed?: boolean;
  
  // Resizable properties
  width?: number;
  height?: number;
  resizable?: boolean;
  lockAspectRatio?: boolean;
  
  // Callbacks (added dynamically by App.tsx)
  onDataUpdate?: (nodeId: string, data: Partial<NodeData>) => void;
  onResize?: (nodeId: string, params: { x: number; y: number; width: number; height: number }) => void;
  onDelete?: (nodeId: string) => void;
}

export interface FileData {
  name: string;
  base64: string;
  mimeType: string;
}

export type AspectRatio = "1:1" | "3:4" | "4:3" | "9:16" | "16:9";

export interface Source {
  title: string;
  url: string;
  snippet?: string;
}

// React Flow types
export type NodeType =
  | "textInput"
  | "fileInput"
  | "universalAI"
  | "textViewer"
  | "imageViewer"
  | "htmlViewer"
  | "promptViewer"
  | "docxComposer"
  | "condition"
  | "webhook"
  | "variable"
  | "vectorStore"
  | "ocr"
  | "memory";

export type AIMode = "text" | "vision" | "image" | "docx" | "pdf";

export interface Node {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: NodeData;
}

export interface Edge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
}

// Project state for save/load
export interface ProjectState {
  nodes: Node[];
  edges: Edge[];
  autoRun: boolean;
}

// Callback types
export type OnDataUpdate = (nodeId: string, data: Partial<NodeData>) => void;
export type OnDelete = (nodeId: string) => void;

// Variable resolution
export interface VariableMap {
  [label: string]: string | FileData | FileData[];
}

// AI service types
export interface GenerateTextOptions {
  useSearch?: boolean;
  context?: string;
}

export interface GenerateTextResult {
  text: string;
  sources?: Source[];
}

export interface AnalyzeVisionOptions {
  prompt: string;
}

export interface AnalyzeVisionResult {
  text: string;
}

export interface GenerateImageOptions {
  aspectRatio?: AspectRatio;
  optionalImage?: string;
  useSearch?: boolean;
}

export interface GenerateImageResult {
  image: string;
}

export interface GenerateDocxOptions {
  text?: string;
  images?: FileData[];
  pdfs?: FileData[];
}

export interface GenerateDocxResult {
  docx: Uint8Array;
}

// Logic node types
export interface ConditionNodeData extends NodeData {
  condition: string; // JavaScript expression to evaluate
  result: boolean | null; // Evaluation result
  inputValue?: string; // Current input value for testing
  lastEvaluated?: string; // Last evaluated expression
}

export interface WebhookNodeData extends NodeData {
  url: string; // Webhook URL
  method: 'GET' | 'POST' | 'PUT' | 'DELETE'; // HTTP method
  headers: Record<string, string>; // HTTP headers
  body?: string; // Request body for POST/PUT
  response?: string; // Last response
  statusCode?: number; // Last status code
  loading?: boolean; // Loading state
  error?: string; // Error message
  autoSend?: boolean; // Auto-send on data update
}

export interface UniversalAINodeData extends NodeData {
  provider?: LLMProvider; // LLM provider (gemini, ollama, openai, anthropic, cohere, litellm)
  model?: string; // Model name
  temperature?: number; // Temperature for generation (0-2)
  maxTokens?: number; // Maximum tokens to generate
  // LiteLLM specific fields
  litellmApiUrl?: string; // Custom LiteLLM proxy URL
  litellmApiKey?: string; // LiteLLM API key
}

export interface VariableNodeData extends NodeData {
  variableName: string; // Variable identifier
  variableType: 'text' | 'image' | 'file' | 'json'; // Variable type
  value: string | FileData | any; // Variable value
  isGlobal: boolean; // Whether accessible globally
  description?: string; // Optional description
}

// IndexedDB session types
export interface NeuroFlowSession {
  id: string;
  timestamp: number;
  nodes: Node[];
  edges: Edge[];
  autoRun: boolean;
  metadata?: {
    name?: string;
    description?: string;
    version?: string;
  };
}

export interface SessionMetadata {
  id: string;
  timestamp: number;
  name?: string;
  description?: string;
  nodeCount: number;
  edgeCount: number;
}

// LLM Provider types for multi-LLM integration
export type LLMProvider = 'gemini' | 'ollama' | 'openai' | 'anthropic' | 'cohere' | 'litellm';

export interface LLMConfig {
  provider: LLMProvider;
  model: string;
  apiKey?: string;
  endpoint?: string;  // For custom endpoints
  parameters?: {
    temperature?: number;
    maxTokens?: number;
    topP?: number;
    topK?: number;
    frequencyPenalty?: number;
    presencePenalty?: number;
  };
}

export interface LLMResponse {
  text: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  model: string;
  provider: LLMProvider;
}

export interface LLMModel {
  id: string;
  name: string;
  provider: LLMProvider;
  contextLength?: number;
  description?: string;
  isFree?: boolean;
}

// VectorStoreNode types
export interface VectorStoreNodeData extends NodeData {
  documents: StoredDocument[];
  topK: number;
  query?: string;
  results?: SearchResult[];
  loading?: boolean;
  error?: string;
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

// OCRNode types
export interface OCRNodeData extends NodeData {
  language: string;
  confidence: number;
  extractedText?: string;
  progress: number;
  loading?: boolean;
  error?: string;
}

// MemoryNode types
export interface MemoryNodeData extends NodeData {
  memories: MemoryEntry[];
  maxMemories: number;
  contextFormat: 'list' | 'paragraph' | 'json';
  loading?: boolean;
  error?: string;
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

// Context menu state
export interface ContextMenuState {
  show: boolean;
  x: number;
  y: number;
}
