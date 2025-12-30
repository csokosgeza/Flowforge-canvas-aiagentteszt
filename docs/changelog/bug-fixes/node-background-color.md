# Node Background Color Analysis

## Problem Description

The user reports that certain nodes (docx, condition, webhook, variable, vector store, ocr, memory) appear transparent (except for textboxes and fields), while other nodes have a gray surface.

## Root Cause Analysis

### Glassmorphism CSS Background

From [`styles/glassmorphism.css`](styles/glassmorphism.css:4-12):

```css
.glass-node {
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
}
```

The `.glass-node` class provides:
- **Background**: `rgba(255, 255, 255, 0.1)` - a semi-transparent white/gray background
- **Backdrop blur**: 12px blur effect
- **Border**: Semi-transparent white border
- **Border radius**: 12px
- **Box shadow**: Soft shadow

### Node Structure Differences

#### Pattern A: `glass-node` on ResizableNodeWrapper

Used by: DocxComposerNode, ConditionNode, WebhookNode, VariableNode, VectorStoreNode, OCRNode, MemoryNode, TextInputNode, FileInputNode

```tsx
<ResizableNodeWrapper
  className={`glass-node ${selected ? 'ring-2 ring-blue-500' : ''}`}
  style={{ minWidth: '380px', padding: '0' }}
>
  {/* Content */}
</ResizableNodeWrapper>
```

#### Pattern B: `glass-node` on child div inside ResizableNodeWrapper

Used by: UniversalAINode

```tsx
<ResizableNodeWrapper>
  <div className={`glass-node ${selected ? 'ring-2 ring-blue-500' : ''}`} style={{ ... }}>
    {/* Content */}
  </div>
</ResizableNodeWrapper>
```

#### Pattern C: `glass-node` on NodeWrapper (non-resizable)

Used by: ViewerNodes (TextViewer, ImageViewer, HTMLViewer)

```tsx
<NodeWrapper>
  {/* NodeWrapper applies glass-node class internally */}
  {/* Content */}
</NodeWrapper>
```

### The Issue

The `glass-node` class should provide a semi-transparent gray/white background (`rgba(255, 255, 255, 0.1)`). However, some nodes appear fully transparent.

**Possible causes:**

1. **CSS Specificity**: Other CSS rules may be overriding the background
2. **Class Application**: The `glass-node` class may not be applied correctly
3. **Backdrop Filter Support**: The `backdrop-filter` property may not be supported in all browsers, causing the background to appear transparent
4. **Content Backgrounds**: Some nodes may have content with solid backgrounds that cover the node background

### Browser Compatibility

From [`glassmorphism.css`](styles/glassmorphism.css:246-257):

```css
@supports not (backdrop-filter: blur(12px)) {
  .glass-node {
    background: rgba(255, 255, 255, 0.2);
  }
}

@supports not (-webkit-backdrop-filter: blur(12px)) {
  .glass-node {
    background: rgba(255, 255, 255, 0.2);
  }
}
```

Browsers that don't support `backdrop-filter` should fall back to `rgba(255, 255, 255, 0.2)`.

## Solution

### Option 1: Ensure Consistent Class Application

All nodes should apply the `glass-node` class at the same level (wrapper level).

### Option 2: Add Explicit Background to Content Areas

For nodes that appear transparent, ensure the content areas have the correct background:

```css
.glass-node-content {
  background: rgba(255, 255, 255, 0.05);
}
```

### Option 3: Check for CSS Conflicts

Review all node-specific CSS files (ConditionNode.css, WebhookNode.css) to ensure they don't override the background.

## Verification Steps

1. Check each node in the browser DevTools to verify `glass-node` class is applied
2. Check computed styles for the `background` property
3. Verify `backdrop-filter` is supported in the browser
4. Check for any inline styles that might override the background

## Next Steps

1. Identify which specific nodes appear transparent
2. Check their DOM structure in DevTools
3. Verify the `glass-node` class is applied correctly
4. Check for CSS conflicts
5. Apply fixes as needed
