# NeuroFlow Canvas - Quick Reference

## File Structure
```
neuroflow/
├── index.html                    # Import map & ESM dependencies
├── index.tsx                     # App bootstrap
├── App.tsx                       # Main React Flow app
├── types.ts                      # TypeScript types
├── services/
│   └── geminiService.ts          # AI service
└── components/
    ├── nodes/
    │   ├── TextInputNode.tsx
    │   ├── FileInputNode.tsx
    │   ├── UniversalAINode.tsx
    │   ├── ViewerNodes.tsx
    │   └── DocxComposerNode.tsx
    └── edges/
        └── ButtonEdge.tsx
```

## Import Map Dependencies
```json
{
  "imports": {
    "react": "https://esm.sh/react@19.2.3",
    "react-dom/client": "https://esm.sh/react-dom@19.2.3/client",
    "reactflow": "https://esm.sh/reactflow@11.11.4",
    "@google/genai": "https://esm.sh/@google/genai@1.34.0",
    "marked": "https://esm.sh/marked@15.0.0",
    "docx": "https://esm.sh/docx@9.1.0",
    "jspdf": "https://esm.sh/jspdf@3.0.4",
    "file-saver": "https://esm.sh/file-saver@2.0.5",
    "framer-motion": "https://esm.sh/framer-motion@11.11.17"
  }
}
```

## Node Types Quick Reference

### Input Nodes
| Node | Output | Use Case |
|------|--------|----------|
| TextInput | `data.value: string` | Text input for AI |
| FileInput | `data.files[]` or `data.value` | Multi-file upload |

### Processor Node
| Node | Modes | Output |
|------|-------|--------|
| UniversalAINode | Text, Vision, Image, Docx, PDF | `data.value` (text/base64) |

### Viewer Nodes
| Node | Input | Display |
|------|-------|---------|
| TextViewer | Text | Markdown rendered |
| ImageViewer | Base64 image | Image with zoom |
| HTMLViewer | HTML | Sandboxed iframe |

### Export Node
| Node | Input | Output |
|------|-------|--------|
| DocxComposer | Text, images, files | DOCX download |

## UniversalAINode Modes

### Text Mode
- **Model**: `gemini-3-flash-preview`
- **Features**: Web search, sources
- **Output**: Text with markdown

### Vision Mode
- **Model**: `gemini-3-flash-preview`
- **Features**: Image/PDF analysis
- **Output**: Analysis text

### Image Mode
- **Models**: `gemini-2.5-flash-image` (fast), `gemini-3-pro-image-preview` (quality)
- **Features**: Aspect ratio, web search
- **Output**: Base64 image

### Docx Mode
- **Model**: `gemini-3-flash-preview`
- **Features**: Document generation
- **Output**: DOCX download

### PDF Mode
- **Model**: `gemini-3-flash-preview`
- **Features**: PDF generation
- **Output**: PDF download

## Key Features

### Connected Variables
- Syntax: `{{Node Label}}`
- UI: Click pills to insert
- Auto-updates on connection/label change

### Auto-Run
- Global toggle in toolbar
- Per-node `syncEnabled` checkbox
- Cascades through connected nodes
- Debounce: 400-1000ms
- Smart queue for pending updates

### Web Search
- Available in Text and Image modes
- Returns sources with citations
- Viewer displays source pills

### Aspect Ratio
- Options: 1:1, 3:4, 4:3, 9:16, 16:9
- Persists across save/load
- Only in Image mode

### Inline Label Editing
- Click header to edit
- Updates `data.label`
- Variable references update automatically

### Markdown Rendering
- Uses `marked` library
- Global `.markdown-body` styles
- Applied to TextViewer and AI previews

## Data Flow

### Viewer Pull Model
```
Viewer Node → finds connected edge → gets source node → reads source.data.value
```

### Variable Resolution
```
Prompt with {{Label}} → find incoming edges → get source nodes → create label→value map → replace
```

### Auto-Run Cascade
```
Node A changes → auto-run ON → Node B syncEnabled → debounce → run Node B → Node B changes → ...
```

## Save/Load

### Save
```javascript
JSON.stringify({ nodes, edges, autoRun })
```

### Load
```javascript
const { nodes, edges, autoRun } = JSON.parse(json)
// Decorate with callbacks
```

### Drag & Drop
- Drop JSON file on canvas
- Parse and validate
- Restore state

## Gemini Service Methods

```typescript
// Text generation
await geminiService.generateText(prompt, { useSearch: true })
// Returns: { text: string, sources?: Source[] }

// Vision analysis
await geminiService.analyzeVision(imageBase64, prompt)
// Returns: { text: string }

// Image generation
await geminiService.generateImage(prompt, { aspectRatio: "1:1", useSearch: false })
// Returns: { image: string (base64) }

// DOCX generation
await geminiService.generateDocx(prompt, { text, images, pdfs })
// Returns: { docx: Uint8Array }
```

## Common Workflows

### Text → AI → Text Viewer
1. Add TextInput
2. Add UniversalAINode (Text mode)
3. Add TextViewer
4. Connect: TextInput → AI → TextViewer
5. Enter text in TextInput
6. Enter prompt in AI node
7. Click RUN on AI node
8. Result appears in TextViewer

### Image Edit (Image-to-Image)
1. Add FileInput
2. Add UniversalAINode (Image mode)
3. Add ImageViewer
4. Connect: FileInput → AI → ImageViewer
5. Upload image to FileInput
6. Enter instruction in AI node
7. Select aspect ratio
8. Click RUN on AI node
9. Result appears in ImageViewer

### HTML → DOCX
1. Add FileInput or TextInput (with HTML)
2. Add DocxComposer
3. Connect: Input → DocxComposer
4. Enter instruction in DocxComposer
5. Click RUN & DOWNLOAD
6. DOCX file downloads

## Keyboard Shortcuts

- `Delete` / `Backspace`: Delete selected node/edge
- `Ctrl+S` / `Cmd+S`: Save project
- `Ctrl+O` / `Cmd+O`: Load project

## Testing Checklist

### Basic Functionality
- [ ] App starts without errors
- [ ] Nodes can be created
- [ ] Nodes can be moved
- [ ] Edges can be created
- [ ] Edges can be deleted (button + keyboard)
- [ ] Nodes can be deleted (× button)

### Workflows
- [ ] Text → AI → TextViewer works
- [ ] Image edit workflow works
- [ ] HTML → DOCX works
- [ ] Multi-file processing works

### Features
- [ ] Connected Variables work
- [ ] Auto-run cascade works
- [ ] Web search returns sources
- [ ] Aspect ratio persists
- [ ] Label editing works
- [ ] Markdown renders correctly

### Persistence
- [ ] Save downloads JSON
- [ ] Load restores state
- [ ] Drag & drop loads project
- [ ] All data persists correctly

## Known Limitations

1. **jsPDF**: Cannot render complex HTML/CSS perfectly
2. **Viewer Pull**: Multi-hop chains need additional logic
3. **ESM Import Map**: Sensitive to version mismatches
4. **Token Limits**: Large files must use inlineData

## Security Notes

- HTML Viewer uses sandboxed iframe
- File inputs validate MIME types
- API keys should be stored securely
- Consider rate limiting for API calls

## Browser Support

- Chrome: ✅ Full support
- Firefox: ✅ Full support
- Safari: ✅ Full support
- Edge: ✅ Full support

## Performance Tips

1. Use debounce for auto-run (400-1000ms)
2. Memoize variable resolution
3. Use smart queue for pending updates
4. Lazy load large content

## Troubleshooting

### App won't start
- Check import map versions
- Verify ESM URLs are correct
- Check browser console for errors

### Images not appearing
- Verify Viewer is connected to source
- Check source node has data.value
- Ensure base64 format is correct

### Auto-run not working
- Check global auto-run toggle
- Verify node has syncEnabled checked
- Check for loading state blocking

### Save/Load issues
- Verify JSON structure
- Check callback decoration
- Ensure all data is serializable

## Next Steps

1. Review implementation plan
2. Approve architecture
3. Switch to Code mode
4. Implement components in order
5. Test each feature
6. Deploy and verify
