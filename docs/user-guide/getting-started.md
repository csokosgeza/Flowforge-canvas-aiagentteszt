# Getting Started with NeuroFlow Canvas

Welcome to NeuroFlow Canvas! This guide will help you get up and running quickly.

## Quick Start

### 1. Installation

```bash
# Clone the repository
git clone https://github.com/your-username/neuroflow.git
cd neuroflow

# Install dependencies
npm install

# Start the development server
npm run dev
```

### 2. Open in Browser

Navigate to `http://localhost:5173` in your browser.

### 3. Set Up API Key

1. Click the **API Key** button in the toolbar
2. Enter your Google Gemini API key
3. The key will be saved to localStorage for future sessions

**Get your API key**: https://makersuite.google.com/app/apikey

## Your First Workflow

Let's create a simple text processing workflow:

### Step 1: Add Nodes

1. Click **+ Text** to add a text input node
2. Click **+ AI** to add an AI processor node
3. Click **+ Text View** to add a text viewer node

### Step 2: Connect Nodes

Drag from the right handle of the **Text Input** node to the left handle of the **AI** node.

Then drag from the right handle of the **AI** node to the left handle of the **Text View** node.

### Step 3: Configure Nodes

1. **Text Input**: Enter some text in the text area
2. **AI Node**:
   - Select "Text" mode
   - Enter a prompt like: "Summarize this text"
   - Optionally enable web search for additional context
3. **Text View**: No configuration needed - it will display the output

### Step 4: Run the Workflow

Click the **RUN** button on the AI node. The result will appear in the Text View node.

## Basic Concepts

### Nodes

Nodes are the building blocks of your workflow. Each node performs a specific function:

- **Input Nodes**: Provide data to the workflow (Text Input, File Input)
- **Processor Nodes**: Process data (Universal AI, OCR, Memory, etc.)
- **Viewer Nodes**: Display results (Text Viewer, Image Viewer, HTML Viewer)
- **Export Nodes**: Export data (DOCX Composer)

### Connections

Connections link nodes together, allowing data to flow through your workflow. Data flows from right to left.

### Variables

You can reference values from upstream nodes using the `{{Node Label}}` syntax. For example, if you have a node labeled "My Text", you can reference it as `{{My Text}}` in any downstream node.

### Auto-Run

Enable **Auto-Run** to automatically execute nodes when their inputs change. This creates a reactive workflow that updates in real-time.

## Next Steps

- Explore different node types
- Learn about advanced features like memory and vector stores
- Check out example workflows
- Read the [Node Reference](node-reference.md) for detailed information about each node

## Troubleshooting

### App won't start

- Run `npm install` to install dependencies
- Run `npm run build` to build the project
- Check browser console for errors

### API errors

- Verify your API key is set correctly
- Check API key has necessary permissions
- Monitor API quota usage

### Nodes not connecting

- Make sure you're dragging from the right handle to the left handle
- Check that nodes are not overlapping

## Getting Help

- Check the [Troubleshooting](../../README.md#troubleshooting) section in the main README
- Review browser console for errors
- Open an issue on GitHub if you encounter problems
