# Node Background Color Fix Plan

## Problem Summary

**Transparent nodes** (no gray surface visible):
- DocxComposerNode
- ConditionNode
- WebhookNode
- VariableNode
- VectorStoreNode
- OCRNode
- MemoryNode

**Gray surface nodes** (correct appearance):
- TextInputNode
- FileInputNode
- UniversalAINode
- TextViewer/ImageViewer/HTMLViewer (ViewerNodes)

## Root Cause

The `.glass-node-content` class has `background: transparent`:

```css
.glass-node-content {
  padding: 16px;
  background: transparent;  /* ← This is the problem */
  border-radius: 0 0 12px 12px;
  height: 100% !important;
  flex-grow: 1;
}
```

When content areas have a transparent background, they show through to the canvas background instead of showing the node's glassmorphism background.

## Solution

### Option 1: Add background to `.glass-node-content` (Recommended)

Add a semi-transparent background to the content area to ensure it's visible:

```css
.glass-node-content {
  padding: 16px;
  background: rgba(255, 255, 255, 0.05);  /* ← Add this */
  border-radius: 0 0 12px 12px;
  height: 100% !important;
  flex-grow: 1;
}
```

This will give all nodes a consistent semi-transparent gray surface.

### Option 2: Add background to specific node content areas

Add inline styles to specific nodes that appear transparent.

**Preferred:** Option 1 (CSS-level fix for consistency)

## Implementation Steps

1. **Update `styles/glassmorphism.css`**
   - Add `background: rgba(255, 255, 255, 0.05);` to `.glass-node-content`
   - This ensures all content areas have a visible background

2. **Test all nodes**
   - Verify all nodes now have consistent gray surface
   - Check that transparency is still visible (glassmorphism effect)
   - Ensure textboxes and fields are still readable

3. **Optional: Adjust opacity if needed**
   - If background is too dark, reduce opacity to `0.03` or `0.04`
   - If background is too light, increase opacity to `0.06` or `0.07`

## Expected Result

All nodes will have:
- Consistent semi-transparent gray surface
- Glassmorphism effect (blur + transparency)
- Readable textboxes and fields
- Professional, unified appearance

## Files to Modify

- `styles/glassmorphism.css` - Add background to `.glass-node-content`
