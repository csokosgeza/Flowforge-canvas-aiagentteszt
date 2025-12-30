# NeuroFlow Canvas - Comprehensive Enhancement Plan

## Table of Contents
1. [Project Overview](#project-overview)
2. [Current Architecture](#current-architecture)
3. [Enhancement Modules](#enhancement-modules)
4. [Technical Specifications](#technical-specifications)
5. [Implementation Roadmap](#implementation-roadmap)
6. [Dependencies & Libraries](#dependencies--libraries)
7. [Development Guidelines](#development-guidelines)

---

## Project Overview

### Current State
NeuroFlow Canvas is a React-based visual workflow builder that allows users to create AI-powered processing pipelines using a node-based interface. The application currently supports:
- Text and file input nodes
- Universal AI processing (text, vision, image generation)
- Multiple viewer nodes (text, image, HTML)
- DOCX document composition
- Basic project save/load functionality

### Enhancement Goals
Transform NeuroFlow into a professional-grade workflow automation platform with:
1. **Modern UI/UX** - Glassmorphism design with animated feedback
2. **Advanced Logic** - Conditional branching and external API integration
3. **Enhanced Data Flow** - Global variable resolution across the graph
4. **Persistence** - Auto-save with IndexedDB and session recovery
5. **Multi-Modal Features** - Tables, table of contents, and enhanced document generation
6. **Multi-LLM Support** - Integration with Ollama (local) and LiteLLM (multi-provider)

---

## Current Architecture

### Technology Stack
- **Frontend Framework**: React 19.2.3
- **Build Tool**: Vite 5.4.21
- **UI Library**: React Flow 11.11.4 (node-based editor)
- **Styling**: Tailwind CSS (via CDN)
- **AI Services**: Google Gemini API (@google/genai)
- **Document Generation**: docx 9.5.1
- **Animations**: framer-motion 12.23.26
- **PDF Generation**: jspdf 3.0.4
- **Markdown**: marked 17.0.1

### File Structure
```
neuroflow/
├── App.tsx                          # Main application component
├── types.ts                         # TypeScript type definitions
├── index.tsx                        # Entry point
├── index.html                       # HTML template
├── vite.config.ts                   # Vite configuration
├── package.json                     # Dependencies
├── components/
│   ├── nodes/
│   │   ├── TextInputNode.tsx       # Text input node
│   │   ├── FileInputNode.tsx       # File upload node
│   │   ├── UniversalAINode.tsx     # AI processing node
│   │   ├── DocxComposerNode.tsx    # Document composer
│   │   └── ViewerNodes.tsx         # Text/Image/HTML viewers
│   └── edges/
│       └── ButtonEdge.tsx           # Custom edge with delete button
└── services/
    └── geminiService.ts             # Gemini API integration
```

### Key Design Patterns
1. **Node Component Pattern**: Each node is a self-contained React component with its own state
2. **Callback Decoration**: Nodes receive `onDataUpdate` and `onDelete` callbacks from parent
3. **Variable Resolution**: Nodes resolve `{{variable}}` syntax from connected upstream nodes
4. **Type Safety**: Strong TypeScript typing throughout the application

---

## Enhancement Modules

### Module 1: UI/UX Improvements (Glassmorphism & Animations)

#### 1.1 Glassmorphism Node Design
**Objective**: Apply modern glassmorphism styling to all nodes for a professional, translucent appearance.

**Design Specifications**:
- Background: Semi-transparent white (`bg-white/10` or `bg-white/20`)
- Backdrop blur: Medium blur effect (`backdrop-blur-md`)
- Border: Thin, semi-transparent border (`border border-white/20`)
- Shadow: Soft shadow for depth (`shadow-lg`)
- Header: Slightly darker background for contrast (`bg-white/15`)
- Accent: Neon glow effect on active/selected nodes

**Implementation Approach**:
```typescript
// Base node wrapper with glassmorphism
const glassNodeStyles = `
  bg-white/10 backdrop-blur-md border border-white/20 shadow-lg
  rounded-lg transition-all duration-300
`;
```

**Loading State Animation**:
- When `node.data.loading === true`, add pulsing border effect
- Use `ring-2 ring-blue-500 animate-pulse` or custom CSS animation
- Optional: Add subtle glow effect with `shadow-[0_0_20px_rgba(59,130,246,0.5)]`

#### 1.2 Animated Edge Data Flow
**Objective**: Visualize data transmission through edges using animated particles.

**Technical Approach**:
- Extend `ButtonEdge.tsx` to support animation
- Use `stroke-dasharray` and `stroke-dashoffset` for flowing line effect
- Trigger animation when source node updates (`onDataUpdate`)
- Use framer-motion for smooth, performant animations

**Animation States**:
1. **Idle**: Solid gray line
2. **Transmitting**: Animated dashed line with moving particle
3. **Error**: Red pulsing line
4. **Success**: Brief green flash, then return to idle

**Implementation Example**:
```typescript
// Animated edge with framer-motion
<motion.path
  d={edgePath}
  initial={{ pathLength: 0 }}
  animate={{ pathLength: isTransmitting ? 1 : 0 }}
  transition={{ duration: 1, repeat: Infinity }}
  strokeDasharray="10 10"
/>
```

---

### Module 2: Logic Nodes

#### 2.1 ConditionNode (Router)
**Objective**: Enable conditional branching in workflows based on string or boolean evaluations.

**Type Definition**:
```typescript
interface ConditionNodeData extends NodeData {
  condition: string;      // JavaScript expression, e.g., "value.includes('error')"
  result: boolean | null; // Evaluation result
  lastValue: string;      // Last evaluated value
}
```

**Features**:
- **Input**: Single target handle accepting any value
- **Output**: Two source handles:
  - `true` (green) - Activated when condition evaluates to true
  - `false` (red) - Activated when condition evaluates to false
- **Condition Editor**: Text input for JavaScript expression
- **Live Preview**: Show current evaluation result
- **Error Handling**: Display syntax errors in condition

**Supported Operations**:
- String operations: `includes()`, `startsWith()`, `endsWith()`, `length`
- Number comparisons: `>`, `<`, `>=`, `<=`, `===`, `!==`
- Boolean logic: `&&`, `||`, `!`
- Regex matching: `/pattern/.test(value)`

**Evaluation Logic**:
```typescript
function evaluateCondition(condition: string, value: any): boolean {
  try {
    // Safe evaluation using Function constructor
    const evaluate = new Function('value', `return ${condition}`);
    return evaluate(value);
  } catch (error) {
    console.error('Condition evaluation error:', error);
    return false;
  }
}
```

**UI Layout**:
```
┌─────────────────────────────────┐
│ Condition Router         [×]     │
├─────────────────────────────────┤
│ Condition:                      │
│ ┌───────────────────────────┐  │
│ │ value.includes('urgent')  │  │
│ └───────────────────────────┘  │
│                                 │
│ Result: ✓ TRUE                  │
│ Last Value: "urgent task"        │
│                                 │
│ [RUN]                           │
└─────────────────────────────────┘
  ○──┐
     │
     ├─TRUE (green handle)
     │
     └─FALSE (red handle)
```

#### 2.2 WebhookNode
**Objective**: Send processed data to external APIs via HTTP POST requests.

**Type Definition**:
```typescript
interface WebhookNodeData extends NodeData {
  url: string;              // Target URL
  method: 'GET' | 'POST';  // HTTP method
  headers: Record<string, string>; // Custom headers
  lastResponse: string;     // Last API response
  statusCode: number;       // Last HTTP status code
  loading: boolean;
  error?: string;
}
```

**Features**:
- **URL Configuration**: Input field for webhook URL
- **Method Selection**: Dropdown for GET/POST
- **Headers Editor**: Key-value pairs for custom headers
- **Payload Auto-Assembly**: Automatically packages connected node values as JSON
- **Response Display**: Show last response body and status code
- **Error Handling**: Display CORS errors, network errors, and API errors
- **Retry Mechanism**: Button to retry failed requests

**Payload Structure**:
```json
{
  "timestamp": "2024-01-01T12:00:00Z",
  "nodes": {
    "Node1": { "value": "text data" },
    "Node2": { "files": [...] }
  },
  "metadata": {
    "workflowId": "project-id",
    "nodeId": "webhook-node-id"
  }
}
```

**Security Considerations**:
- Validate URLs to prevent SSRF attacks
- Sanitize headers to remove sensitive data
- Implement timeout (default: 30 seconds)
- Handle CORS preflight requests

**UI Layout**:
```
┌─────────────────────────────────┐
│ Webhook Sender            [×]   │
├─────────────────────────────────┤
│ URL:                            │
│ ┌───────────────────────────┐  │
│ │ https://api.example.com  │  │
│ └───────────────────────────┘  │
│                                 │
│ Method: [POST ▼]               │
│                                 │
│ Headers:                        │
│ ┌───────────────────────────┐  │
│ │ Authorization: Bearer xxx │  │
│ └───────────────────────────┘  │
│ [+ Add Header]                 │
│                                 │
│ [SEND]                          │
│                                 │
│ Response (200):                 │
│ ┌───────────────────────────┐  │
│ │ {"status": "success"}    │  │
│ └───────────────────────────┘  │
└─────────────────────────────────┘
  ○──┐
     │
     └─(output handle)
```

---

### Module 3: Advanced Variable Injection

**Objective**: Extend variable resolution to work with any VariableNode in the graph, not just direct upstream neighbors.

**Current Limitation**:
- Variables only resolve from directly connected upstream nodes
- Cannot access data from nodes elsewhere in the graph

**Enhanced Approach**:
1. **Global Variable Registry**: Maintain a registry of all VariableNodes in the graph
2. **VariableNode Type**: Create a dedicated node type for defining variables
3. **Scoped Resolution**: Allow variables to be referenced by label from anywhere
4. **Type Indicators**: Show variable type in picker (e.g., `{{Text:MyVar}}`, `{{Image:MyImage}}`)

#### 3.1 VariableNode
**Type Definition**:
```typescript
interface VariableNodeData extends NodeData {
  variableName: string;     // Variable identifier
  variableType: 'text' | 'image' | 'file' | 'json';
  value: string | FileData | any;
  isGlobal: boolean;        // Whether accessible globally
}
```

**Features**:
- Define named variables with explicit types
- Mark as global or local scope
- Support for complex data types (JSON objects)
- Live preview of variable value

#### 3.2 Enhanced Variable Resolution
**Algorithm**:
```typescript
function resolveAllVariables(
  nodeId: string,
  nodes: Node[],
  edges: Edge[]
): VariableMap {
  const variables: VariableMap = {};

  // 1. Collect all VariableNodes marked as global
  nodes
    .filter(n => n.type === 'variableNode' && n.data.isGlobal)
    .forEach(node => {
      const name = node.data.variableName;
      const type = node.data.variableType;
      variables[`${type}:${name}`] = node.data.value;
    });

  // 2. Collect from upstream connected nodes (existing logic)
  const incomingEdges = edges.filter(e => e.target === nodeId);
  incomingEdges.forEach(edge => {
    const sourceNode = nodes.find(n => n.id === edge.source);
    if (sourceNode && sourceNode.data.label) {
      const label = sourceNode.data.label;
      const type = inferType(sourceNode.data.value);
      variables[`${type}:${label}`] = sourceNode.data.value;
    }
  });

  return variables;
}

function inferType(value: any): string {
  if (typeof value === 'string') {
    if (value.startsWith('data:image/')) return 'Image';
    if (value.startsWith('data:application/pdf')) return 'PDF';
    return 'Text';
  }
  if (Array.isArray(value)) return 'Files';
  if (typeof value === 'object') return 'JSON';
  return 'Unknown';
}
```

**UI Enhancement**:
- Variable picker shows type indicators
- Example: `{{Text:Input}}`, `{{Image:Screenshot}}`, `{{Files:Documents}}`
- Color-coded badges by type

---

### Module 4: Local Persistence (IndexedDB Auto-Save)

**Objective**: Implement automatic saving of workflow state to IndexedDB every 30 seconds with session recovery.

#### 4.1 IndexedDB Schema
```typescript
interface NeuroFlowDB {
  sessions: {
    key: string;           // Session ID
    value: {
      id: string;
      timestamp: number;
      nodes: Node[];
      edges: Edge[];
      autoRun: boolean;
      metadata: {
        name?: string;
        description?: string;
      };
    };
  };
}
```

#### 4.2 Auto-Save Service
**Features**:
- Save every 30 seconds (configurable)
- Debounce to avoid excessive writes
- Maintain last 5 sessions
- Show "Last saved: X seconds ago" indicator
- Manual save option

**Implementation**:
```typescript
// services/indexedDBService.ts
class IndexedDBService {
  private db: IDBDatabase | null = null;
  private readonly DB_NAME = 'NeuroFlowDB';
  private readonly DB_VERSION = 1;
  private readonly STORE_NAME = 'sessions';

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(this.STORE_NAME)) {
          const store = db.createObjectStore(this.STORE_NAME, { keyPath: 'id' });
          store.createIndex('timestamp', 'timestamp', { unique: false });
        }
      };
    });
  }

  async saveSession(session: ProjectState): Promise<void> {
    if (!this.db) await this.init();

    const sessionWithMeta = {
      id: 'current-session',
      timestamp: Date.now(),
      ...session
    };

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.STORE_NAME], 'readwrite');
      const store = transaction.objectStore(this.STORE_NAME);
      const request = store.put(sessionWithMeta);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async loadSession(): Promise<ProjectState | null> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.STORE_NAME], 'readonly');
      const store = transaction.objectStore(this.STORE_NAME);
      const request = store.get('current-session');

      request.onsuccess = () => {
        const session = request.result;
        if (session) {
          // Remove metadata before returning
          const { id, timestamp, ...data } = session;
          resolve(data as ProjectState);
        } else {
          resolve(null);
        }
      };
      request.onerror = () => reject(request.error);
    });
  }

  async clearOldSessions(): Promise<void> {
    // Keep only last 5 sessions
    // Implementation details...
  }
}
```

#### 4.3 Integration with App.tsx
```typescript
// In App.tsx
const dbService = new IndexedDBService();

useEffect(() => {
  // Initialize DB
  dbService.init();

  // Check for saved session on load
  dbService.loadSession().then(savedSession => {
    if (savedSession) {
      const shouldRestore = confirm(
        'Found a previous session. Would you like to restore it?'
      );
      if (shouldRestore) {
        const decoratedNodes = savedSession.nodes.map(n => decorateNode(n));
        setNodes(decoratedNodes);
        setEdges(savedSession.edges);
        setAutoRun(savedSession.autoRun);
      }
    }
  });

  // Auto-save every 30 seconds
  const saveInterval = setInterval(() => {
    const project: ProjectState = {
      nodes: nodes.map(n => ({...n, data: {...n.data, onDataUpdate: undefined, onDelete: undefined}})),
      edges,
      autoRun
    };
    dbService.saveSession(project);
    setLastSavedTime(Date.now());
  }, 30000);

  return () => clearInterval(saveInterval);
}, [nodes, edges, autoRun]);
```

**UI Components**:
- Status indicator in toolbar: "Auto-save: ON (Last saved: 15s ago)"
- Manual save button with "Save Now" option
- Clear session option in settings

---

### Module 5: Multi-Modal Enhancements

#### 5.1 Table Generation in DocxComposerNode
**Objective**: Support markdown table syntax in AI output and convert to DOCX tables.

**Supported Markdown Table Format**:
```markdown
| Header 1 | Header 2 | Header 3 |
|----------|----------|----------|
| Cell 1   | Cell 2   | Cell 3   |
| Cell 4   | Cell 5   | Cell 6   |
```

**Implementation**:
```typescript
function parseMarkdownTables(text: string): string {
  // Replace markdown tables with special markers
  return text.replace(/\|.*\|/g, (match) => {
    // Parse table structure
    const rows = match.split('\n').filter(row => row.trim());
    if (rows.length < 2) return match;

    // Extract headers and cells
    const headers = rows[0].split('|').filter(cell => cell.trim());
    const dataRows = rows.slice(2).map(row =>
      row.split('|').filter(cell => cell.trim())
    );

    // Return special marker for DOCX generation
    return `[[TABLE:${JSON.stringify({ headers, dataRows })}]]`;
  });
}

function convertToDocxTable(tableData: any): Table {
  const { headers, dataRows } = tableData;

  return new Table({
    rows: [
      // Header row
      new TableRow({
        children: headers.map(header =>
          new TableCell({
            children: [new Paragraph({ children: [new TextRun({ text: header, bold: true })] })],
            shading: { fill: '4F81BD' }
          })
        )
      }),
      // Data rows
      ...dataRows.map((row: string[]) =>
        new TableRow({
          children: row.map(cell =>
            new TableCell({
              children: [new Paragraph({ children: [new TextRun(cell)] })]
            })
          )
        })
      )
    ]
  });
}
```

#### 5.2 Automatic Table of Contents (TOC)
**Objective**: Generate TOC based on heading levels in the document.

**Heading Detection**:
```typescript
interface Heading {
  level: number;  // 1-6
  text: string;
  index: number;
}

function extractHeadings(text: string): Heading[] {
  const headings: Heading[] = [];
  const lines = text.split('\n');
  let index = 0;

  lines.forEach(line => {
    const match = line.match(/^(#{1,6})\s+(.+)$/);
    if (match) {
      const level = match[1].length;
      const text = match[2].trim();
      headings.push({ level, text, index });
    }
    index++;
  });

  return headings;
}

function generateTOC(headings: Heading[]): Paragraph[] {
  return [
    new Paragraph({
      text: 'Table of Contents',
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 400 }
    }),
    ...headings.map(heading => {
      const indent = (heading.level - 1) * 20;
      return new Paragraph({
        children: [
          new TextRun({
            text: heading.text,
            style: 'Hyperlink'
          })
        ],
        indent: { left: indent },
        spacing: { after: 200 }
      });
    })
  ];
}
```

**Integration with DocxComposerNode**:
1. Parse input text for markdown tables
2. Extract headings for TOC
3. Generate DOCX with TOC at the beginning
4. Convert markdown tables to DOCX tables
5. Add page numbers and cross-references

---

### Module 6: Multi-LLM Integration

**Objective**: Support multiple LLM providers including local Ollama and cloud-based providers via LiteLLM.

#### 6.1 Provider Architecture
```typescript
type LLMProvider = 'gemini' | 'ollama' | 'openai' | 'anthropic' | 'cohere';

interface LLMConfig {
  provider: LLMProvider;
  model: string;
  apiKey?: string;
  endpoint?: string;  // For custom endpoints
  parameters?: {
    temperature?: number;
    maxTokens?: number;
    topP?: number;
  };
}
```

#### 6.2 Ollama Integration
**Library**: `ollama-js` (official JavaScript client)

**Setup**:
```bash
npm install ollama-js
```

**Service Implementation**:
```typescript
// services/ollamaService.ts
import { Ollama } from 'ollama-js';

class OllamaService {
  private client: Ollama;

  constructor(endpoint: string = 'http://localhost:11434') {
    this.client = new Ollama({ host: endpoint });
  }

  async generateText(prompt: string, model: string = 'llama3'): Promise<string> {
    const response = await this.client.generate({
      model,
      prompt,
      stream: false
    });

    return response.response;
  }

  async listModels(): Promise<string[]> {
    const response = await this.client.list();
    return response.models.map((m: any) => m.name);
  }

  async isAvailable(): Promise<boolean> {
    try {
      await this.listModels();
      return true;
    } catch {
      return false;
    }
  }
}
```

**Node Integration**:
- Add provider selector to UniversalAINode
- Detect available Ollama models on startup
- Show connection status indicator
- Handle offline/local-only scenarios

#### 6.3 LiteLLM Integration
**Approach**: Since LiteLLM is primarily Python-based, we'll use a proxy server or direct API calls to LiteLLM endpoints.

**Alternative**: Use OpenAI-compatible API format that many providers support.

**Implementation Options**:
1. **Direct API Integration**: Implement individual provider clients
2. **LiteLLM Proxy**: Run LiteLLM as a backend service
3. **OpenAI-Compatible**: Use OpenAI SDK with different endpoints

**Recommended Approach**: Implement a unified service layer:
```typescript
// services/unifiedLLMService.ts
interface UnifiedLLMRequest {
  prompt: string;
  provider: LLMProvider;
  model: string;
  options?: {
    temperature?: number;
    maxTokens?: number;
    stream?: boolean;
  };
}

interface UnifiedLLMResponse {
  text: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

class UnifiedLLMService {
  private geminiService: GeminiService;
  private ollamaService: OllamaService;
  private openaiService?: OpenAIService;  // Optional

  async generate(request: UnifiedLLMRequest): Promise<UnifiedLLMResponse> {
    switch (request.provider) {
      case 'gemini':
        return this.geminiService.generateText(request.prompt, request.options);
      case 'ollama':
        return this.ollamaService.generateText(request.prompt, request.model);
      case 'openai':
        return this.openaiService?.generateText(request.prompt, request.model, request.options);
      default:
        throw new Error(`Unsupported provider: ${request.provider}`);
    }
  }

  async getAvailableModels(provider: LLMProvider): Promise<string[]> {
    switch (provider) {
      case 'gemini':
        return ['gemini-3-flash-preview', 'gemini-3-pro-preview'];
      case 'ollama':
        return this.ollamaService.listModels();
      case 'openai':
        return ['gpt-4', 'gpt-3.5-turbo'];
      default:
        return [];
    }
  }
}
```

#### 6.4 Provider Selection UI
**Enhanced UniversalAINode**:
- Provider dropdown: [Gemini ▼] | [Ollama ▼] | [OpenAI ▼]
- Model dropdown: Dynamically populated based on provider
- Connection status indicator
- API key management per provider
- Free tier indicators for cloud providers

---

## Technical Specifications

### Type Definitions
```typescript
// types.ts extensions

// Condition Node
export interface ConditionNodeData extends NodeData {
  condition: string;
  result: boolean | null;
  lastValue: string;
}

// Webhook Node
export interface WebhookNodeData extends NodeData {
  url: string;
  method: 'GET' | 'POST';
  headers: Record<string, string>;
  lastResponse: string;
  statusCode: number;
  loading: boolean;
  error?: string;
}

// Variable Node
export interface VariableNodeData extends NodeData {
  variableName: string;
  variableType: 'text' | 'image' | 'file' | 'json';
  value: any;
  isGlobal: boolean;
}

// OCR Node
export interface OCRNodeData extends NodeData {
  language: string;  // e.g., 'eng', 'hun', 'deu'
  confidence: number;
  extractedText: string;
}

// Vector Store Node (RAG)
export interface VectorStoreNodeData extends NodeData {
  documents: string[];
  embeddingModel: string;
  topK: number;
  searchResults: Array<{
    text: string;
    score: number;
  }>;
}

// Memory Node
export interface MemoryNodeData extends NodeData {
  memories: Array<{
    timestamp: number;
    content: string;
    metadata?: any;
  }>;
  maxMemories: number;
}

// LLM Provider Types
export type LLMProvider = 'gemini' | 'ollama' | 'openai' | 'anthropic' | 'cohere';

export interface LLMConfig {
  provider: LLMProvider;
  model: string;
  apiKey?: string;
  endpoint?: string;
  parameters?: {
    temperature?: number;
    maxTokens?: number;
    topP?: number;
  };
}

// IndexedDB Types
export interface NeuroFlowSession {
  id: string;
  timestamp: number;
  nodes: Node[];
  edges: Edge[];
  autoRun: boolean;
  metadata?: {
    name?: string;
    description?: string;
  };
}
```

### Component Architecture

#### Node Component Base Class
```typescript
// components/nodes/BaseNode.tsx
interface BaseNodeProps {
  data: NodeData;
  id: string;
  selected: boolean;
}

function BaseNode({ data, id, selected, children }: BaseNodeProps & { children: React.ReactNode }) {
  const glassStyles = `
    bg-white/10 backdrop-blur-md border border-white/20 shadow-lg
    rounded-lg transition-all duration-300
    ${selected ? 'ring-2 ring-blue-500' : ''}
    ${data.loading ? 'ring-2 ring-blue-500 animate-pulse' : ''}
  `;

  return (
    <div className={`react-flow__node-default ${glassStyles}`}>
      {children}
    </div>
  );
}
```

---

## Implementation Roadmap

### Phase 1: Foundation & UI (Week 1-2)
- [ ] Set up glassmorphism base styles
- [ ] Create BaseNode component
- [ ] Implement loading state animations
- [ ] Update existing nodes to use new base component
- [ ] Add animated edge component

### Phase 2: Logic Nodes (Week 3)
- [ ] Create ConditionNode component
- [ ] Implement condition evaluation logic
- [ ] Create WebhookNode component
- [ ] Implement HTTP request handling
- [ ] Add error handling and retry logic

### Phase 3: Advanced Variables (Week 4)
- [ ] Create VariableNode component
- [ ] Implement global variable registry
- [ ] Update variable resolution logic
- [ ] Add type indicators to variable picker

### Phase 4: Persistence (Week 5)
- [ ] Implement IndexedDB service
- [ ] Add auto-save functionality
- [ ] Create session recovery UI
- [ ] Add manual save/load options

### Phase 5: Multi-Modal Enhancements (Week 6)
- [ ] Implement markdown table parsing
- [ ] Add DOCX table generation
- [ ] Create TOC generation
- [ ] Update DocxComposerNode with new features

### Phase 6: Multi-LLM Integration (Week 7-8)
- [ ] Set up Ollama service
- [ ] Create unified LLM service
- [ ] Add provider selection UI
- [ ] Implement model detection
- [ ] Add API key management

### Phase 7: Additional Nodes (Week 9-10)
- [ ] Create OCRNode with Tesseract.js
- [ ] Create VectorStoreNode for RAG
- [ ] Create MemoryNode for context management
- [ ] Test and integrate all new nodes

### Phase 8: Testing & Polish (Week 11-12)
- [ ] Comprehensive testing
- [ ] Performance optimization
- [ ] Documentation updates
- [ ] Bug fixes and refinements

---

## Dependencies & Libraries

### Required New Dependencies
```json
{
  "dependencies": {
    "ollama-js": "^1.0.0",           // Ollama integration
    "tesseract.js": "^5.0.0",        // OCR functionality
    "idb": "^8.0.0",                 // IndexedDB wrapper
    "dexie": "^4.0.0",               // Alternative IndexedDB wrapper
    "openai": "^4.0.0",              // OpenAI API client
    "@anthropic-ai/sdk": "^0.20.0",   // Anthropic API client
    "cohere-ai": "^7.0.0"            // Cohere API client
  },
  "devDependencies": {
    "@types/tesseract.js": "^2.0.0"
  }
}
```

### Optional Dependencies
```json
{
  "dependencies": {
    "voy-search": "^1.0.0",          // Vector search (alternative to custom implementation)
    "faiss-node": "^0.5.0"           // Vector similarity search
  }
}
```

### Library Documentation References
- **Framer Motion**: `/grx7/framer-motion` - Animation library
- **Ollama JS**: https://github.com/ollama/ollama-js - Local LLM integration
- **IndexedDB**: MDN Web Docs - Browser database API
- **Tesseract.js**: https://github.com/naptha/tesseract.js - OCR library
- **docx**: Already installed - DOCX generation

---

## Development Guidelines

### Code Style
- Follow existing TypeScript patterns
- Use functional components with hooks
- Implement proper error boundaries
- Add JSDoc comments for complex functions
- Use descriptive variable and function names

### Testing Strategy
- Unit tests for utility functions
- Integration tests for node interactions
- E2E tests for critical workflows
- Manual testing for visual components

### Performance Considerations
- Debounce auto-save operations
- Lazy load heavy libraries (Tesseract, vector search)
- Use React.memo for expensive components
- Implement virtual scrolling for large lists
- Optimize edge animations with requestAnimationFrame

### Security Best Practices
- Sanitize all user inputs
- Validate URLs before making requests
- Store API keys securely (localStorage with encryption)
- Implement CORS handling
- Add rate limiting for webhook calls

### Accessibility
- Ensure keyboard navigation works
- Add ARIA labels to interactive elements
- Provide color contrast ratios > 4.5:1
- Support screen readers
- Add focus indicators

---

## Next Steps

1. **Review this plan** with the development team
2. **Prioritize modules** based on business requirements
3. **Set up development environment** with new dependencies
4. **Create feature branches** for each module
5. **Implement incrementally** with regular testing
6. **Gather feedback** from users during development
7. **Iterate and refine** based on usage patterns

---

## Appendix: Quick Reference

### Glassmorphism Tailwind Classes
```css
bg-white/10           /* 10% opacity white background */
backdrop-blur-md      /* Medium backdrop blur */
border-white/20       /* 20% opacity white border */
shadow-lg             /* Large shadow */
rounded-lg            /* Rounded corners */
```

### Animation Classes
```css
animate-pulse         /* Pulsing effect */
ring-2 ring-blue-500  /* Blue ring border */
transition-all        /* Smooth transitions */
duration-300         /* 300ms transition duration */
```

### Node Type Identifiers
```typescript
'textInput'      // Text input node
'fileInput'      // File upload node
'universalAI'    // AI processing node
'condition'      // Condition/router node
'webhook'        // Webhook sender node
'variable'       // Variable definition node
'ocr'            // OCR processing node
'vectorStore'    // RAG vector store node
'memory'         // Memory/context node
'textViewer'     // Text viewer node
'imageViewer'    // Image viewer node
'htmlViewer'     // HTML viewer node
'docxComposer'   // DOCX composer node
```

### Variable Syntax
```typescript
{{variableName}}           // Simple variable
{{Type:variableName}}      // Typed variable
{{variableName.property}}   // Property access (future enhancement)
```

---

**Document Version**: 1.0
**Last Updated**: 2024-12-28
**Author**: NeuroFlow Development Team
