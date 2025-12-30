# NeuroFlow Canvas - Component Specifications

## Core Type Definitions (types.ts)

```typescript
// NodeData interface - minimal schema for all nodes
interface NodeData {
  label?: string;                          // Node name (editable inline)
  value?: string;                          // Text or base64 content
  mimeType?: string;                       // For files/images
  files?: Array<FileData>;                 // Multi-file support
  prompt?: string;                         // Instruction for composer/AI
  nodeType?: string;                       // Logical type (imageGenerator, etc.)
  aspectRatio?: AspectRatio;               // Image generation ratio
  useSearch?: boolean;                     // Web search toggle
  sources?: Source[];                      // Web search results
  syncEnabled?: boolean;                   // Auto-run participation
  loading?: boolean;                       // Processing state
  error?: string;                          // Error message
}

interface FileData {
  name: string;
  base64: string;
  mimeType: string;
}

type AspectRatio = "1:1" | "3:4" | "4:3" | "9:16" | "16:9";

interface Source {
  title: string;
  url: string;
  snippet?: string;
}

// React Flow types
type Node = {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: NodeData;
};

type Edge = {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
};
```

## 1. TextInputNode Component

**Purpose**: User text input for AI processing

**Props**:
- `id`: string (node ID)
- `data`: NodeData
- `selected`: boolean
- `onDataUpdate`: (id: string, data: Partial<NodeData>) => void

**Features**:
- Inline editable label in header
- Textarea for input
- Character count display
- Clear button
- Delete button (×) in top-right
- Auto-save on blur

**Data Structure**:
```typescript
{
  label: "Text Input",
  value: "User entered text...",
}
```

**UI Layout**:
```
┌─────────────────────────────┐
│ [Editable Label]        [×] │
├─────────────────────────────┤
│                             │
│  [Textarea]                 │
│  User enters text here...    │
│                             │
│  Characters: 123             │
│  [Clear]                    │
└─────────────────────────────┘
```

## 2. FileInputNode Component

**Purpose**: Multi-file upload (PDF, images, txt, etc.)

**Props**:
- `id`: string
- `data`: NodeData
- `selected`: boolean
- `onDataUpdate`: (id: string, data: Partial<NodeData>) => void

**Features**:
- Inline editable label
- File input with multiple selection
- File list display with:
  - File name
  - File type icon
  - File size
  - Delete button per file
- Drag & drop zone
- Delete button (×) in top-right
- MIME type validation

**Data Structure**:
```typescript
{
  label: "File Input",
  files: [
    { name: "document.pdf", base64: "...", mimeType: "application/pdf" },
    { name: "image.png", base64: "...", mimeType: "image/png" }
  ],
  // Single file fallback
  value: "base64...",
  mimeType: "image/png"
}
```

**UI Layout**:
```
┌─────────────────────────────┐
│ [Editable Label]        [×] │
├─────────────────────────────┤
│                             │
│  [Drop files here or click]│
│  to upload                  │
│                             │
│  File List:                 │
│  📄 document.pdf [×] 2.5MB │
│  🖼️ image.png     [×] 1.2MB │
│                             │
└─────────────────────────────┘
```

## 3. UniversalAINode Component

**Purpose**: Unified AI processor with multiple modes

**Props**:
- `id`: string
- `data`: NodeData
- `selected`: boolean
- `onDataUpdate`: (id: string, data: Partial<NodeData>) => void

**Modes**:
1. **Text Mode**: Text generation with optional web search
2. **Vision Mode**: Image/PDF analysis
3. **Image Mode**: Text-to-image or image-to-image
4. **Docx Mode**: Document generation
5. **PDF Mode**: PDF generation

**Features**:
- Mode selector dropdown
- Inline editable label
- Prompt textarea
- Connected Variables panel with {{Label}} pills
- Aspect Ratio selector (Image mode only)
- Web Search toggle (Text/Image modes only)
- Auto-run sync checkbox
- RUN button
- Loading state indicator
- Error display
- Markdown preview (Text mode)
- Image preview (Image mode)
- Delete button (×) in top-right

**Mode-Specific UI**:

**Text Mode**:
```
┌─────────────────────────────┐
│ [Label]               [×]   │
├─────────────────────────────┤
│ Mode: [Text ▼]              │
│ ☐ Auto-run                  │
│ ☑ Web Search                │
├─────────────────────────────┤
│ Connected Variables:        │
│ [{{TextInput}}] [{{File}}]  │
├─────────────────────────────┤
│ Prompt:                     │
│ [Textarea]                  │
├─────────────────────────────┤
│ [RUN]                       │
│ Preview:                    │
│ [Markdown rendered output]  │
│ Sources:                    │
│ [Source 1] [Source 2]       │
└─────────────────────────────┘
```

**Image Mode**:
```
┌─────────────────────────────┐
│ [Label]               [×]   │
├─────────────────────────────┤
│ Mode: [Image ▼]             │
│ Ratio: [1:1 ▼]              │
│ ☐ Auto-run                  │
│ ☑ Web Search                │
├─────────────────────────────┤
│ Connected Variables:        │
│ [{{FileInput}}]             │
├─────────────────────────────┤
│ Prompt:                     │
│ [Textarea]                  │
├─────────────────────────────┤
│ [RUN]                       │
│ Preview:                    │
│ [Generated Image]           │
└─────────────────────────────┘
```

**Vision Mode**:
```
┌─────────────────────────────┐
│ [Label]               [×]   │
├─────────────────────────────┤
│ Mode: [Vision ▼]            │
│ ☐ Auto-run                  │
├─────────────────────────────┤
│ Connected Variables:        │
│ [{{ImageFile}}]             │
├─────────────────────────────┤
│ Prompt:                     │
│ [Textarea]                  │
├─────────────────────────────┤
│ [RUN]                       │
│ Preview:                    │
│ [Analysis Result]           │
└─────────────────────────────┘
```

**Docx Mode**:
```
┌─────────────────────────────┐
│ [Label]               [×]   │
├─────────────────────────────┤
│ Mode: [Docx ▼]              │
│ ☐ Auto-run                  │
├─────────────────────────────┤
│ Connected Variables:        │
│ [{{Text}}] [{{Image}}]      │
├─────────────────────────────┤
│ Instruction:                │
│ [Textarea]                  │
├─────────────────────────────┤
│ [RUN & DOWNLOAD DOCX]       │
└─────────────────────────────┘
```

**Data Structure**:
```typescript
{
  label: "AI Processor",
  nodeType: "textProcessor", // or "visionProcessor", "imageGenerator", etc.
  prompt: "Generate content about...",
  aspectRatio: "1:1",
  useSearch: true,
  syncEnabled: false,
  loading: false,
  value: "Generated content or base64 image",
  sources: [/* web search results */]
}
```

## 4. ViewerNodes Component

**Purpose**: Display outputs from upstream nodes

**Components**:
- TextViewer
- ImageViewer
- HTMLViewer

### TextViewer

**Features**:
- Pull model: reads from connected source node
- Markdown rendering with marked
- Copy to clipboard button
- Source display (if web search used)
- Delete button (×) in top-right

**UI Layout**:
```
┌─────────────────────────────┐
│ Text Viewer            [×] │
├─────────────────────────────┤
│                             │
│ [Markdown rendered content] │
│                             │
│ Sources:                    │
│ [Link 1] [Link 2]           │
│                             │
│ [Copy to Clipboard]         │
└─────────────────────────────┘
```

### ImageViewer

**Features**:
- Pull model: reads from connected source node
- Display base64 images
- Zoom controls (+/-)
- Download button
- Full-screen toggle
- Delete button (×) in top-right

**UI Layout**:
```
┌─────────────────────────────┐
│ Image Viewer           [×] │
├─────────────────────────────┤
│                             │
│   [Displayed Image]         │
│                             │
│   [+] [-] [⛶] [⬇]          │
└─────────────────────────────┘
```

### HTMLViewer

**Features**:
- Pull model: reads from connected source node
- Sandbox iframe for security
- Full-screen toggle
- Delete button (×) in top-right

**UI Layout**:
```
┌─────────────────────────────┐
│ HTML Viewer            [×] │
├─────────────────────────────┤
│                             │
│  ┌─────────────────────┐    │
│  │                     │    │
│  │  [Sandboxed HTML]   │    │
│  │                     │    │
│  └─────────────────────┘    │
│                             │
│ [Full Screen]               │
└─────────────────────────────┘
```

## 5. DocxComposerNode Component

**Purpose**: Generate DOCX documents from workflow outputs

**Props**:
- `id`: string
- `data`: NodeData
- `selected`: boolean
- `onDataUpdate`: (id: string, data: Partial<NodeData>) => void

**Features**:
- Inline editable label
- Instruction textarea (persists)
- Connected Variables panel
- Auto-run sync checkbox
- RUN & DOWNLOAD button
- Multi-source collection:
  - Text nodes
  - AI outputs
  - Files (images, PDFs, etc.)
- AI composition pipeline
- Image embedding in DOCX
- Delete button (×) in top-right

**Data Structure**:
```typescript
{
  label: "DOCX Composer",
  prompt: "Create a report about...",
  syncEnabled: false,
  loading: false
}
```

**UI Layout**:
```
┌─────────────────────────────┐
│ [Label]               [×]   │
├─────────────────────────────┤
│ ☐ Auto-run                  │
├─────────────────────────────┤
│ Connected Variables:        │
│ [{{Text1}}] [{{AIOutput}}]  │
│ [{{ImageFile}}]             │
├─────────────────────────────┤
│ Instruction:                │
│ [Textarea]                  │
│ "Create a professional      │
│  report with these sources" │
├─────────────────────────────┤
│ [RUN & DOWNLOAD DOCX]       │
└─────────────────────────────┘
```

## 6. ButtonEdge Component

**Purpose**: Edge with delete button for easy removal

**Props**:
- `id`: string
- `source`: string
- `target`: string
- `sourceX`, `sourceY`: number
- `targetX`, `targetY`: number
- `selected`: boolean
- `markerEnd`: string

**Features**:
- Visual line connecting nodes
- Delete button (×) in the middle of the edge
- Hover effect on button
- Keyboard delete support (Delete/Backspace)

**UI Layout**:
```
Source Node ─────[×]─────── Target Node
```

## 7. App Component

**Purpose**: Main application container with React Flow canvas

**State**:
```typescript
{
  nodes: Node[];
  edges: Edge[];
  autoRun: boolean;           // Global auto-run toggle
  loading: boolean;            // Global loading state
}
```

**Features**:
- React Flow canvas with infinite pan/zoom
- Toolbar with node creation buttons:
  - Add Text Input
  - Add File Input
  - Add AI Processor
  - Add Text Viewer
  - Add Image Viewer
  - Add HTML Viewer
  - Add DOCX Composer
- Global Auto-Run toggle
- Save Project button (downloads JSON)
- Load Project button (file picker)
- Clear Canvas button
- Drag & Drop zone for JSON files
- Node registry for custom node types
- Edge registry for custom edge types

**UI Layout**:
```
┌─────────────────────────────────────────────────────┐
│ [Toolbar]                                            │
│ [Text] [File] [AI] [TextView] [ImageView] [DOCX]    │
│ [☑ Auto-Run] [Save] [Load] [Clear]                  │
├─────────────────────────────────────────────────────┤
│                                                     │
│              [Infinite Canvas]                      │
│                                                     │
│  ┌─────────┐      ┌─────────┐      ┌─────────┐    │
│  │  Input  │─────→│    AI   │─────→│  Viewer │    │
│  └─────────┘      └─────────┘      └─────────┘    │
│                                                     │
│  (Drag & Drop JSON here to load)                   │
│                                                     │
└─────────────────────────────────────────────────────┘
```

## 8. GeminiService

**Purpose**: AI service for all Gemini API interactions

**Methods**:

### `generateText(prompt, options)`
- **Parameters**:
  - `prompt`: string
  - `options`: `{ useSearch?: boolean, context?: string }`
- **Returns**: `{ text: string, sources?: Source[] }`
- **Model**: `gemini-3-flash-preview`
- **Features**:
  - Text generation
  - Web search grounding (optional)
  - Source extraction

### `analyzeVision(image, prompt)`
- **Parameters**:
  - `image`: base64 string or FileData
  - `prompt`: string
- **Returns**: `{ text: string }`
- **Model**: `gemini-3-flash-preview`
- **Features**:
  - Image analysis
  - PDF analysis
  - Multimodal understanding

### `generateImage(prompt, options)`
- **Parameters**:
  - `prompt`: string
  - `options`: `{ 
      aspectRatio?: AspectRatio,
      optionalImage?: base64 string,
      useSearch?: boolean
    }`
- **Returns**: `{ image: string (base64) }`
- **Models**:
  - `gemini-2.5-flash-image` (fast, no search)
  - `gemini-3-pro-image-preview` (high quality, with search)
- **Features**:
  - Text-to-image
  - Image-to-image
  - Aspect ratio support
  - Web search grounding (optional)

### `generateDocx(prompt, sources)`
- **Parameters**:
  - `prompt`: string
  - `sources`: `{ text: string, images: FileData[], pdfs: FileData[] }`
- **Returns**: `{ docx: Uint8Array }`
- **Model**: `gemini-3-flash-preview`
- **Features**:
  - Document structure generation
  - Section organization
  - Image embedding
  - Markdown formatting

**Multimodal Support**:
- Uses `inlineData` parts for images/PDFs
- Protects against token limits
- Handles text + binary content separately

## 9. Variable Resolution System

**Purpose**: Resolve {{Label}} references in prompts

**Function**:
```typescript
function resolveVariables(
  prompt: string,
  nodeId: string,
  nodes: Node[],
  edges: Edge[]
): string
```

**Logic**:
1. Find all incoming edges to the node
2. Get source node for each edge
3. Create map: `label → value`
4. Replace `{{Label}}` in prompt with corresponding value
5. Handle multimodal references (files, images)

**Connected Variables UI**:
- Display list of available variables
- Click to insert `{{Label}}` into prompt
- Update automatically when:
  - Connections change
  - Labels change
  - Node values change

## 10. Auto-Run Controller

**Purpose**: Manage cascading auto-run execution

**Logic**:
1. When a node's data changes:
   - Check if `autoRun` is enabled globally
   - Check if node has `syncEnabled: true`
   - If both true, trigger downstream nodes

2. For each downstream node:
   - Check if `syncEnabled: true`
   - Check if currently `loading`
   - If loading, queue the update
   - If not loading, debounce (400-1000ms) then run

3. Smart Queue:
   - Track pending updates
   - When loading becomes false, auto-run pending updates
   - Prevent duplicate runs

4. Debounce:
   - Prevent API spam during typing
   - Configurable delay (400-1000ms)

## 11. Project Manager

**Purpose**: Save and load project state

### Save Flow:
1. Serialize nodes and edges to JSON
2. Include all NodeData fields
3. Download as `.json` file

### Load Flow:
1. Parse JSON file
2. Validate schema (nodes array, edges array)
3. Restore nodes and edges
4. Decorate with callbacks (onDataUpdate, onDelete)
5. Restore global state (autoRun)

### Drag & Drop Flow:
1. Global drop zone on canvas
2. Detect JSON file drop
3. Parse and validate
4. Restore state
5. Show visual feedback ("Drop to Load Project")

## 12. ButtonEdge Component Details

**Purpose**: Custom edge with delete button

**Implementation**:
- Use React Flow's `EdgeLabelRenderer`
- Position button at midpoint of edge
- Show on hover
- Delete edge on click
- Support keyboard delete (Delete/Backspace)

## Styling Guidelines

**Color Scheme** (Dark UI):
- Background: `#1e1e1e`
- Node background: `#2d2d2d`
- Text: `#e0e0e0`
- Accent: `#3b82f6` (blue)
- Success: `#10b981` (green)
- Error: `#ef4444` (red)
- Warning: `#f59e0b` (yellow)

**Typography**:
- Font: Inter or system-ui
- Headers: 14px bold
- Body: 13px regular
- Code: 12px monospace

**Spacing**:
- Padding: 12px
- Gap: 8px
- Border radius: 8px

**Markdown Styles** (`.markdown-body`):
- Headings: larger, bold
- Code blocks: dark background
- Lists: proper indentation
- Links: blue, underlined on hover

## Performance Considerations

1. **Memoization**: Use `useMemo` for variable resolution
2. **Debounce**: Auto-run with 400-1000ms delay
3. **Lazy Loading**: Load large content on demand
4. **Smart Queue**: Queue pending updates during loading
5. **Virtual Scrolling**: For large file lists

## Accessibility

1. **Keyboard Navigation**: All buttons accessible via Tab
2. **ARIA Labels**: Proper labels for screen readers
3. **Focus States**: Visible focus indicators
4. **Color Contrast**: WCAG AA compliant
5. **Error Messages**: Clear, descriptive error text

## Browser Compatibility

- **Chrome**: Full support
- **Firefox**: Full support
- **Safari**: Full support
- **Edge**: Full support

**Required Features**:
- ES Modules (import map)
- File API
- Drag & Drop API
- Canvas API
- Blob API

## Security Considerations

1. **XSS Prevention**: Sanitize all user inputs
2. **HTML Sandbox**: Use iframe for HTML viewer
3. **File Validation**: Check MIME types
4. **API Keys**: Store securely, not in code
5. **Rate Limiting**: Implement API rate limits
6. **Content Security**: CSP headers in production

## Testing Checklist

### Unit Tests:
- [ ] Node component rendering
- [ ] Service layer functions
- [ ] Variable resolution
- [ ] Type validation

### Integration Tests:
- [ ] Node connection flow
- [ ] Data propagation
- [ ] Auto-run cascade
- [ ] Save/load functionality

### E2E Tests:
- [ ] Text → AI → Viewer workflow
- [ ] Image edit workflow
- [ ] HTML → DOCX workflow
- [ ] Multi-file processing
- [ ] Drag & drop loading
- [ ] Web search grounding

### Manual QA:
- [ ] All node types work correctly
- [ ] Edge creation/deletion
- [ ] Variable references update
- [ ] Auto-run cascade works
- [ ] Save/load preserves state
- [ ] Drag & drop works
- [ ] Web search returns sources
- [ ] Aspect ratio persists
- [ ] Markdown renders correctly
- [ ] Images display properly
- [ ] DOCX downloads correctly
