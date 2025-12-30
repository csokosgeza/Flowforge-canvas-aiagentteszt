# Node Reference

Complete reference for all available nodes in NeuroFlow Canvas.

## Input Nodes

### Text Input Node

**Purpose**: Enter text for AI processing

**Features**:
- Multi-line text input
- Real-time value updates
- Can be referenced using `{{Node Label}}` syntax

**Use Cases**:
- Providing prompts to AI nodes
- Inputting text for analysis
- Creating template text

**Configuration**: None required - just enter text in the text area

---

### File Input Node

**Purpose**: Upload files for processing

**Supported File Types**:
- Images (PNG, JPG, GIF, WebP)
- PDF documents
- Text files (.txt, .md)
- HTML files
- JSON files

**Features**:
- Multiple file upload
- Drag and drop support
- File preview
- Base64 encoding for images

**Use Cases**:
- Image analysis with AI
- Document processing
- Data extraction from files

**Configuration**: Click "Upload Files" button or drag files onto the node

---

## Processor Nodes

### Universal AI Node

**Purpose**: Unified AI processor with multiple modes

**Modes**:

#### Text Mode
- Generate text based on prompts
- Support for connected variables
- Optional web search grounding
- Auto-run capability

**Configuration**:
- Mode: Text
- Prompt: Enter your AI prompt
- Web Search: Enable/disable for additional context
- Auto-run: Enable for automatic execution

**Use Cases**:
- Text generation
- Summarization
- Translation
- Question answering

#### Vision Mode
- Analyze images and PDFs
- Multi-file input support
- Custom prompts for analysis

**Configuration**:
- Mode: Vision
- Prompt: Describe what you want to analyze
- Connect File Input node for images/PDFs

**Use Cases**:
- Image description
- Document analysis
- OCR with AI
- Visual question answering

#### Image Mode
- Text-to-image generation
- Image-to-image editing
- Multiple aspect ratios

**Configuration**:
- Mode: Image
- Prompt: Describe the image you want
- Aspect Ratio: 1:1, 3:4, 4:3, 9:16, 16:9
- Web Search: Enable for additional context
- Connect File Input for image-to-image editing

**Use Cases**:
- Image generation
- Image editing
- Style transfer
- Creating visual content

#### DOCX Mode
- Generate Word documents
- Collect content from connected nodes
- Include instruction and summary

**Configuration**:
- Mode: DOCX
- Instruction: Describe document structure
- Connect nodes with content to include

**Use Cases**:
- Report generation
- Document creation
- Content compilation

#### PDF Mode
- Generate PDF documents
- Similar to DOCX mode
- Export as PDF format

**Configuration**:
- Mode: PDF
- Instruction: Describe document structure
- Connect nodes with content to include

**Use Cases**:
- Report generation
- Document creation
- Print-ready documents

---

### Memory Node

**Purpose**: Store and retrieve conversation history

**Features**:
- Persistent conversation memory
- Context-aware responses
- Session-based storage

**Configuration**:
- Memory Key: Unique identifier for memory
- Connect to AI node for context

**Use Cases**:
- Chat applications
- Context-aware conversations
- Multi-turn dialogues

---

### OCR Node

**Purpose**: Extract text from images using Tesseract.js

**Features**:
- Multiple language support
- Image preprocessing
- Text extraction confidence

**Configuration**:
- Language: Select language(s) for OCR
- Connect File Input with images

**Use Cases**:
- Digitizing scanned documents
- Extracting text from images
- Automated data entry

---

### Vector Store Node

**Purpose**: Semantic search and retrieval

**Features**:
- Vector embeddings
- Similarity search
- Context retrieval

**Configuration**:
- Connect nodes with text content
- Set similarity threshold

**Use Cases**:
- RAG (Retrieval-Augmented Generation)
- Document search
- Knowledge base queries

---

### Condition Node

**Purpose**: Conditional logic in workflows

**Features**:
- Boolean conditions
- Branching logic
- Variable comparisons

**Configuration**:
- Condition: Define your condition
- Connect nodes for true/false branches

**Use Cases**:
- Workflow branching
- Conditional processing
- Error handling

---

### Variable Node

**Purpose**: Define and manage variables

**Features**:
- Variable storage
- Type definitions
- Default values

**Configuration**:
- Variable Name: Unique identifier
- Variable Value: Default value
- Variable Type: Text, Number, Boolean

**Use Cases**:
- Configuration values
- Workflow parameters
- Data transformation

---

### Webhook Node

**Purpose**: HTTP request handling

**Features**:
- GET/POST/PUT/DELETE methods
- Request/response handling
- Header configuration

**Configuration**:
- URL: Endpoint URL
- Method: HTTP method
- Headers: Custom headers
- Body: Request body

**Use Cases**:
- API integration
- External service calls
- Data synchronization

---

## Viewer Nodes

### Text Viewer Node

**Purpose**: Display text with markdown rendering

**Features**:
- Markdown rendering
- Syntax highlighting
- Copy to clipboard
- Web search source display

**Configuration**: None - displays connected node output

**Use Cases**:
- Viewing AI-generated text
- Displaying markdown content
- Code snippet display

---

### Image Viewer Node

**Purpose**: Display base64 images

**Features**:
- Image display
- Zoom in/out
- Fullscreen mode
- Download image
- Pan functionality

**Configuration**: None - displays connected node output

**Use Cases**:
- Viewing AI-generated images
- Image preview
- Image comparison

---

### HTML Viewer Node

**Purpose**: Display HTML content securely

**Features**:
- Sandboxed iframe
- Fullscreen mode
- Secure rendering
- Interactive HTML

**Configuration**: None - displays connected node output

**Use Cases**:
- Viewing AI-generated HTML
- Web page preview
- Interactive content display

---

### Prompt Viewer Node

**Purpose**: Display prompts and instructions

**Features**:
- Text display
- Read-only view
- Prompt reference

**Configuration**: None - displays connected node output

**Use Cases**:
- Viewing prompt history
- Debugging workflows
- Prompt management

---

## Export Nodes

### DOCX Composer Node

**Purpose**: Generate Word documents from workflow outputs

**Features**:
- Multi-node content collection
- Instruction-based generation
- Content summary
- Download as DOCX

**Configuration**:
- Instruction: Describe document structure
- Connect nodes with content to include
- Click "RUN & DOWNLOAD DOCX" to generate

**Use Cases**:
- Report generation
- Document compilation
- Content aggregation

---

## Node Configuration Tips

### Labels

Click any node header to edit its label. Labels are used for variable references.

### Resizing

All nodes are resizable. Drag the blue handles on the edges and corners to resize.

### Connections

- Drag from right handle (output) to left handle (input)
- Multiple connections are allowed
- Connections can be deleted by clicking on them

### Auto-Run

Enable auto-run on nodes to automatically execute when inputs change.

### Keyboard Shortcuts

- `Delete` / `Backspace`: Delete selected node or edge
- `Enter`: Confirm label edit

## Best Practices

1. **Use Descriptive Labels**: Make your workflow easier to understand
2. **Organize Layout**: Use auto-layout for clean arrangements
3. **Test Incrementally**: Run nodes individually before connecting
4. **Save Frequently**: Save your workflow to avoid losing work
5. **Use Variables**: Reference upstream nodes instead of hardcoding values
