# Example Workflows

Learn how to build common workflows with NeuroFlow Canvas.

## Table of Contents

- [Basic Text Processing](#basic-text-processing)
- [Image Analysis](#image-analysis)
- [Image Generation](#image-generation)
- [Image Editing](#image-editing)
- [Document Generation](#document-generation)
- [Multi-File Processing](#multi-file-processing)
- [RAG Pipeline](#rag-pipeline)
- [Chat with Memory](#chat-with-memory)

## Basic Text Processing

Create a simple text summarization workflow.

### Nodes Required
1. Text Input
2. Universal AI (Text mode)
3. Text Viewer

### Setup Steps

1. **Add Nodes**:
   - Click **+ Text** to add Text Input
   - Click **+ AI** to add Universal AI
   - Click **+ Text View** to add Text Viewer

2. **Connect Nodes**:
   - Text Input → Universal AI → Text Viewer

3. **Configure**:
   - **Text Input**: Enter a long paragraph of text
   - **Universal AI**:
     - Mode: Text
     - Prompt: "Summarize this text in 3 bullet points"
   - **Text Viewer**: No configuration needed

4. **Run**: Click RUN on the Universal AI node

### Result
The Text Viewer will display a 3-bullet-point summary of your input text.

---

## Image Analysis

Analyze images with AI to get descriptions and insights.

### Nodes Required
1. File Input
2. Universal AI (Vision mode)
3. Text Viewer

### Setup Steps

1. **Add Nodes**:
   - Click **+ File** to add File Input
   - Click **+ AI** to add Universal AI
   - Click **+ Text View** to add Text Viewer

2. **Connect Nodes**:
   - File Input → Universal AI → Text Viewer

3. **Configure**:
   - **File Input**: Upload an image
   - **Universal AI**:
     - Mode: Vision
     - Prompt: "Describe this image in detail. What objects do you see? What is the mood?"
   - **Text Viewer**: No configuration needed

4. **Run**: Click RUN on the Universal AI node

### Result
The Text Viewer will display a detailed description of the image.

---

## Image Generation

Generate images from text descriptions.

### Nodes Required
1. Text Input
2. Universal AI (Image mode)
3. Image Viewer

### Setup Steps

1. **Add Nodes**:
   - Click **+ Text** to add Text Input
   - Click **+ AI** to add Universal AI
   - Click **+ Image View** to add Image Viewer

2. **Connect Nodes**:
   - Text Input → Universal AI → Image Viewer

3. **Configure**:
   - **Text Input**: Enter a description like "A serene mountain landscape at sunset"
   - **Universal AI**:
     - Mode: Image
     - Prompt: "{{Text Input}}"
     - Aspect Ratio: 16:9 (for landscape)
     - Web Search: Enable for better results
   - **Image Viewer**: No configuration needed

4. **Run**: Click RUN on the Universal AI node

### Result
The Image Viewer will display the generated image.

---

## Image Editing

Edit existing images with AI instructions.

### Nodes Required
1. File Input
2. Text Input
3. Universal AI (Image mode)
4. Image Viewer

### Setup Steps

1. **Add Nodes**:
   - Click **+ File** to add File Input
   - Click **+ Text** to add Text Input
   - Click **+ AI** to add Universal AI
   - Click **+ Image View** to add Image Viewer

2. **Connect Nodes**:
   - File Input → Universal AI
   - Text Input → Universal AI
   - Universal AI → Image Viewer

3. **Configure**:
   - **File Input**: Upload an image to edit
   - **Text Input**: Enter editing instructions like "Make it look like a watercolor painting"
   - **Universal AI**:
     - Mode: Image
     - Prompt: "{{Text Input}}"
     - Aspect Ratio: 1:1 (keep original ratio)
   - **Image Viewer**: No configuration needed

4. **Run**: Click RUN on the Universal AI node

### Result
The Image Viewer will display the edited image.

---

## Document Generation

Generate a Word document from multiple sources.

### Nodes Required
1. Text Input (multiple)
2. File Input (optional)
3. DOCX Composer

### Setup Steps

1. **Add Nodes**:
   - Click **+ Text** twice to add two Text Input nodes
   - Click **+ File** to add File Input (optional)
   - Click **+ DOCX** to add DOCX Composer

2. **Connect Nodes**:
   - Text Input 1 → DOCX Composer
   - Text Input 2 → DOCX Composer
   - File Input → DOCX Composer (optional)

3. **Configure**:
   - **Text Input 1**: Enter a title and introduction
   - **Text Input 2**: Enter main content
   - **File Input**: Upload images or documents (optional)
   - **DOCX Composer**:
     - Instruction: "Create a professional report with a title, introduction, main content, and include any images"

4. **Run**: Click RUN & DOWNLOAD DOCX on the DOCX Composer node

### Result
A Word document will be downloaded with all the content formatted.

---

## Multi-File Processing

Process multiple files in batch.

### Nodes Required
1. File Input
2. Universal AI (Text mode)
3. Text Viewer

### Setup Steps

1. **Add Nodes**:
   - Click **+ File** to add File Input
   - Click **+ AI** to add Universal AI
   - Click **+ Text View** to add Text Viewer

2. **Connect Nodes**:
   - File Input → Universal AI → Text Viewer

3. **Configure**:
   - **File Input**: Upload multiple text files or PDFs
   - **Universal AI**:
     - Mode: Text
     - Prompt: "Analyze all uploaded files and provide a comprehensive summary"
   - **Text Viewer**: No configuration needed

4. **Run**: Click RUN on the Universal AI node

### Result
The Text Viewer will display a comprehensive summary of all files.

---

## RAG Pipeline

Build a Retrieval-Augmented Generation pipeline.

### Nodes Required
1. File Input
2. Vector Store
3. Text Input
4. Universal AI (Text mode)
5. Text Viewer

### Setup Steps

1. **Add Nodes**:
   - Click **+ File** to add File Input
   - Click **+ Vector Store** to add Vector Store
   - Click **+ Text** to add Text Input
   - Click **+ AI** to add Universal AI
   - Click **+ Text View** to add Text Viewer

2. **Connect Nodes**:
   - File Input → Vector Store
   - Vector Store → Universal AI
   - Text Input → Universal AI
   - Universal AI → Text Viewer

3. **Configure**:
   - **File Input**: Upload documents for knowledge base
   - **Vector Store**: No configuration needed (auto-processes files)
   - **Text Input**: Enter a question about the documents
   - **Universal AI**:
     - Mode: Text
     - Prompt: "Answer this question based on the retrieved context: {{Text Input}}"
   - **Text Viewer**: No configuration needed

4. **Run**: Click RUN on the Universal AI node

### Result
The Text Viewer will display an answer to your question based on the retrieved context from your documents.

---

## Chat with Memory

Create a chatbot with conversation memory.

### Nodes Required
1. Text Input
2. Memory
3. Universal AI (Text mode)
4. Text Viewer

### Setup Steps

1. **Add Nodes**:
   - Click **+ Text** to add Text Input
   - Click **+ Memory** to add Memory
   - Click **+ AI** to add Universal AI
   - Click **+ Text View** to add Text Viewer

2. **Connect Nodes**:
   - Text Input → Memory
   - Memory → Universal AI
   - Universal AI → Text Viewer

3. **Configure**:
   - **Text Input**: Enter your message
   - **Memory**:
     - Memory Key: "chat_history"
   - **Universal AI**:
     - Mode: Text
     - Prompt: "You are a helpful assistant. Respond to this message: {{Text Input}}"
     - Auto-run: Enable
   - **Text Viewer**: No configuration needed

4. **Run**: Click RUN on the Universal AI node

### Result
The Text Viewer will display the AI's response. The conversation history will be stored in the Memory node for context in future messages.

---

## Tips for Building Workflows

### Start Simple
Begin with basic workflows and gradually add complexity.

### Test Incrementally
Run each node individually before connecting them.

### Use Descriptive Labels
Label your nodes clearly to make workflows easier to understand.

### Save Frequently
Save your workflow regularly to avoid losing work.

### Leverage Variables
Use `{{Node Label}}` syntax to reference upstream values instead of hardcoding.

### Enable Auto-Run
Use auto-run for reactive workflows that update automatically.

### Organize Layout
Use the auto-layout feature to keep your workflow organized.

## Troubleshooting Examples

### Nodes Not Connecting
- Ensure you're dragging from right handle to left handle
- Check that nodes are not overlapping

### No Output
- Verify all connections are correct
- Check that upstream nodes have data
- Run nodes individually to debug

### Slow Performance
- Reduce the number of nodes
- Disable auto-run on complex workflows
- Check your API quota

## Next Steps

- Explore advanced features in the [Feature Guides](../features/)
- Learn about [Architecture](../developer-guide/architecture.md)
- Check out the [Roadmap](../plans/implementation-roadmap.md)
