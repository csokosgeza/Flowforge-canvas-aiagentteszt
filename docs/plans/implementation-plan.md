# NeuroFlow Canvas - Implementation Plan

## Project Overview
A React Flow-based visual workflow editor with infinite canvas support, enabling users to create AI-powered data pipelines by connecting nodes. Data flows from left to right through the system.

## Technology Stack
- **React 19.2.3** - UI framework
- **React Flow 11.11.4** - Canvas and node/edge system
- **@google/genai 1.34.0** - Gemini AI API client
- **marked 15.0.0** - Markdown rendering
- **docx 9.1.0** - DOCX document generation
- **jspdf 3.0.4** - PDF generation
- **file-saver 2.0.5** - File download handling
- **Tailwind CSS** - UI styling
- **framer-motion** - Animations

## Project Structure
```
neuroflow/
├── index.html                      # Import map / ESM dependencies
├── index.tsx                       # App bootstrap
├── App.tsx                         # React Flow state, node registry, toolbar
├── types.ts                        # Common types (NodeData, NodeType, edge/node models)
├── services/
│   └── geminiService.ts           # Gemini client + models + helper functions
└── components/
    ├── nodes/
    │   ├── TextInputNode.tsx       # Text input node
    │   ├── FileInputNode.tsx       # File input with multi-file support
    │   ├── UniversalAINode.tsx     # AI processor (Text/Vision/Image/Docx/PDF modes)
    │   ├── ViewerNodes.tsx         # TextViewer, ImageViewer, HTMLViewer
    │   └── DocxComposerNode.tsx    # DOCX export node
    └── edges/
        └── ButtonEdge.tsx          # Edge with delete button
```

## Core Features

### 1. Node Types

#### Input Nodes
- **TextInputNode**: User text input, outputs `data.value: string`
- **FileInputNode**: Multi-file upload (PDF, images, txt), outputs `data.files[]`

#### Processor Node
- **UniversalAINode**: Unified AI processor with modes:
  - **Text**: Text generation with optional web search grounding
  - **Vision**: Image/PDF analysis
  - **Image**: Text-to-image or image-to-image with aspect ratio support
  - **Docx**: Document generation
  - **PDF**: PDF generation (optional)

#### Viewer Nodes
- **TextViewer**: Displays text with markdown rendering
- **ImageViewer**: Displays base64 images
- **HTMLViewer**: Displays AI-generated HTML (sandboxed)

#### Export Node
- **DocxComposerNode**: Collects workflow outputs, AI composition, DOCX export

### 2. Key Features

#### Connected Variables
- Reference upstream node values using `{{Node Label}}` syntax
- UI shows "Connected Variables" pills for quick insertion
- Automatic updates when connections change

#### Auto-Run System
- Global master toggle for auto-run
- Node-level `syncEnabled` checkbox
- Cascading execution through the chain
- Smart queue with pending state handling
- Debounce (400-1000ms) to prevent API spam

#### Web Search Grounding
- Optional in Text and Image modes
- Returns sources with citations
- Viewer displays source pills with links

#### Aspect Ratio Support
- Available in Image mode
- Supported ratios: 1:1, 3:4, 4:3, 9:16, 16:9
- Persists across save/load

#### Inline Label Editing
- All nodes have editable labels
- Click header to edit
- Updates `data.label` field
- Variable references update automatically

#### Markdown Rendering
- Uses `marked` library
- Global `.markdown-body` styles for dark UI
- Applied to TextViewer and AI previews

### 3. Data Flow Model

#### Viewer "Pull" Model
- Viewer nodes don't store their own data
- They pull data from connected upstream source nodes
- Ensures viewers always show latest upstream data
- Eliminates redundant push replicas

#### Data Types
- `data.value`: string (text or base64)
- `data.mimeType`: string (for files/images)
- `data.files`: Array of file objects
- `data.prompt`: string (for composer instructions)
- `data.label`: string (node name)
- `data.aspectRatio`: string (image generation)
- `data.useSearch`: boolean (web search toggle)
- `data.sources`: Array (web search sources)
- `data.syncEnabled`: boolean (auto-run participation)
- `data.nodeType`: string (logical type)

### 4. Project Persistence

#### Save Functionality
- Serializes nodes and edges to JSON
- Downloads as `.json` file
- Preserves all node data and connections

#### Load Functionality
- File selection dialog
- JSON parsing and validation
- State restoration with callback decoration
- Drag & Drop support: drop JSON onto canvas

### 5. Edge Management

#### ButtonEdge
- Delete button (×) in the middle of the edge
- Keyboard delete support (Delete/Backspace)
- Automatic cleanup when nodes are deleted

### 6. AI Integration

#### Gemini Models
- `gemini-3-flash-preview`: Text, Vision, internal logic
- `gemini-2.5-flash-image`: Fast image generation
- `gemini-3-pro-image-preview`: High-quality image with search grounding

#### Multimodal Support
- Handles text + images + PDFs simultaneously
- Uses `inlineData` parts instead of embedding in prompt
- Protects against token limit overflow

#### Service Methods
- `generateText(prompt, options)`: Text generation
- `analyzeVision(image, prompt)`: Image/PDF analysis
- `generateImage(prompt, options)`: Image generation
- Supports web search grounding
- Supports aspect ratio selection

### 7. Workflow Examples

#### Text → AI → Text Viewer
1. TextInput → UniversalAINode (Text mode) → TextViewer
2. RUN on the AI node

#### Image Edit (Image-to-Image)
1. FileInput (image) → UniversalAINode (Image mode) + instruction → ImageViewer
2. RUN on the image generator

#### HTML → DOCX
1. FileInput (HTML) or TextInput (HTML) → DocxComposer (instruction) → DOCX download
2. RUN on the Composer node

## Implementation Order

1. **Project Setup**
   - Create directory structure
   - Set up index.html with import map
   - Configure all ESM dependencies

2. **Core Types**
   - Define NodeData interface
   - Define edge/node models
   - Create shared types

3. **AI Service**
   - Implement Gemini client initialization
   - Create service methods for all AI operations
   - Add multimodal support with inlineData
   - Implement web search grounding

4. **Main App**
   - Set up React Flow canvas
   - Create node registry
   - Implement toolbar with node creation
   - Add Save/Load functionality
   - Add Drag & Drop support
   - Implement global auto-run toggle

5. **Input Nodes**
   - TextInputNode with inline label editing
   - FileInputNode with multi-file support
   - Both with delete buttons

6. **Universal AI Node**
   - Mode selector (Text/Vision/Image/Docx/PDF)
   - Connected Variables UI
   - Aspect Ratio selector (Image mode)
   - Web Search toggle (Text/Image modes)
   - Auto-run sync checkbox
   - RUN button
   - Inline label editing
   - Markdown preview for text output

7. **Viewer Nodes**
   - TextViewer with markdown rendering
   - ImageViewer for base64 images
   - HTMLViewer (sandboxed)
   - Pull model implementation
   - Source display for web search results

8. **Composer Node**
   - DocxComposer with instruction field
   - Multi-source collection
   - AI composition pipeline
   - DOCX export with file-saver
   - Image embedding in DOCX

9. **Edge Component**
   - ButtonEdge with delete button
   - Keyboard delete support

10. **Testing & QA**
    - Test all workflow examples
    - Verify Save/Load persistence
    - Test auto-run cascading
    - Verify variable references
    - Test web search grounding
    - Verify aspect ratio persistence
    - Test multi-file flows
    - Verify drag & drop loading

## Known Limitations

1. **jsPDF**: Cannot render complex HTML/CSS pixel-perfectly like a browser
2. **Viewer Pull Model**: Multi-hop chains (A→B→C) require additional logic for deep tracing
3. **ESM Import Map**: Sensitive to version mismatches
4. **Token Limits**: Large files must be sent as inlineData parts, not embedded in prompts

## Security Considerations

- HTML Viewer should use iframe sandbox
- File inputs should validate MIME types
- API keys should be stored securely (not in code)
- Consider rate limiting for API calls

## Performance Optimizations

- Debounce auto-run to prevent API spam
- Smart queue for pending updates
- useMemo for variable resolution
- Lazy loading of large content

## Future Enhancements

1. Graph execution mode (topological run, dependency-aware)
2. Safe HTML sandbox (strict iframe)
3. Advanced HTML→PDF rendering (external render engine)
4. Asset pipeline with URL/binary handling and deduplication
5. More export formats (PPTX, Excel, etc.)
6. Node templates library
7. Collaboration features
