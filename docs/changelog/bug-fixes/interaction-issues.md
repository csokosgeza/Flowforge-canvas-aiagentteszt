# Fix Plan: Canvas Interaction Issues

## Issues Identified

### 1. Canvas Panning Problem
**Current Behavior:** Left-click drag selects nodes instead of panning the canvas
**Desired Behavior:** Left-click drag should pan canvas, Shift+drag should select nodes

**Root Cause:**
- `panOnDrag={[1, 2]}` only allows right-click (1) and middle-click (2) for panning
- `selectionOnDrag={true}` enables selection on drag, but conflicts with panning

**Solution:**
- Change `panOnDrag={[1, 2]}` to `panOnDrag={true}` or `panOnDrag={[0, 1, 2]}` to enable left-click panning
- Remove or modify `selectionOnDrag` to prevent selection during panning
- Note: ReactFlow doesn't have a built-in "Shift+drag to select" prop. We may need to implement custom logic or accept that selection works differently.

**Alternative Approach:**
- Keep `panOnDrag={[1, 2]}` (right/middle-click to pan)
- Keep `selectionOnDrag={true}` (left-click drag to select)
- This is actually the standard ReactFlow behavior and might be what the user needs to get used to

### 2. Zoom Limitation Problem
**Current Behavior:** Zoom is limited and user can't zoom out enough
**Desired Behavior:** Allow much more zoom out capability

**Root Cause:**
- No `minZoom` or `maxZoom` props are set in ReactFlow
- Default values are: minZoom=0.5, maxZoom=2

**Solution:**
- Add `minZoom={0.1}` to allow zooming out to 10%
- Add `maxZoom={5}` to allow zooming in to 500%
- This gives much more flexibility for zooming

### 3. Diagonal Resizing Problem
**Current Behavior:** Diagonal resizing doesn't work, width/height resizing is also limited
**Desired Behavior:** Full 8-direction resizing with no limitations

**Root Cause:**
- NodeResizer handles might be blocked by glassmorphism overlay
- Z-index issues preventing handles from being clickable
- CSS conflicts with glassmorphism styles

**Solution:**
- Add `z-index: 9999 !important` to `.custom-resizer-handle` class
- Add `pointer-events: auto !important` to ensure handles receive click events
- Check for CSS conflicts between glassmorphism and resizer styles
- Ensure NodeResizer is the first child in node components (already done)

**Additional CSS Fixes:**
```css
.custom-resizer-handle {
  z-index: 9999 !important;
  pointer-events: auto !important;
  position: absolute !important;
}

.custom-resizer-line {
  z-index: 9998 !important;
  pointer-events: none !important;
}
```

## Implementation Steps

### Step 1: Fix Canvas Panning (App.tsx)
**File:** `App.tsx`
**Lines:** 762-787

**Option A - Left-click to pan (recommended):**
```tsx
<ReactFlow
  nodes={nodes}
  edges={edges}
  onNodesChange={onNodesChange}
  onEdgesChange={onEdgesChange}
  onConnect={onConnect}
  onInit={setReactFlowInstance}
  nodeTypes={nodeTypes}
  edgeTypes={edgeTypes}
  fitView
  deleteKeyCode="Delete"
  selectionMode={SelectionMode.Partial}
  selectionOnDrag={false}  // CHANGED: Disable selection on drag
  panOnDrag={true}  // CHANGED: Enable left-click panning
  selectNodesOnDrag={false}
  snapToGrid={snapToGrid}
  snapGrid={snapGrid}
  multiSelectionKeyCode="Control"
  onContextMenu={handleContextMenu}
  onKeyDown={(event) => {
    if (event.key === 'Delete') {
      handleDelete();
    }
  }}
  onNodesDelete={handleDelete}
  style={{ background: '#1e1e1e' }}
>
```

**Option B - Keep standard ReactFlow behavior (alternative):**
```tsx
<ReactFlow
  nodes={nodes}
  edges={edges}
  onNodesChange={onNodesChange}
  onEdgesChange={onEdgesChange}
  onConnect={onConnect}
  onInit={setReactFlowInstance}
  nodeTypes={nodeTypes}
  edgeTypes={edgeTypes}
  fitView
  deleteKeyCode="Delete"
  selectionMode={SelectionMode.Partial}
  selectionOnDrag={true}  // Left-click drag selects
  panOnDrag={[1, 2]}  // Right/middle-click pans
  selectNodesOnDrag={false}
  snapToGrid={snapToGrid}
  snapGrid={snapGrid}
  multiSelectionKeyCode="Control"
  onContextMenu={handleContextMenu}
  onKeyDown={(event) => {
    if (event.key === 'Delete') {
      handleDelete();
    }
  }}
  onNodesDelete={handleDelete}
  style={{ background: '#1e1e1e' }}
>
```

**Recommendation:** Ask user which behavior they prefer before implementing.

### Step 2: Fix Zoom Limits (App.tsx)
**File:** `App.tsx`
**Lines:** 762-787

Add zoom props:
```tsx
<ReactFlow
  nodes={nodes}
  edges={edges}
  onNodesChange={onNodesChange}
  onEdgesChange={onEdgesChange}
  onConnect={onConnect}
  onInit={setReactFlowInstance}
  nodeTypes={nodeTypes}
  edgeTypes={edgeTypes}
  fitView
  deleteKeyCode="Delete"
  selectionMode={SelectionMode.Partial}
  selectionOnDrag={true}
  panOnDrag={[1, 2]}
  selectNodesOnDrag={false}
  minZoom={0.1}  // NEW: Allow zooming out to 10%
  maxZoom={5}  // NEW: Allow zooming in to 500%
  snapToGrid={snapToGrid}
  snapGrid={snapGrid}
  multiSelectionKeyCode="Control"
  onContextMenu={handleContextMenu}
  onKeyDown={(event) => {
    if (event.key === 'Delete') {
      handleDelete();
    }
  }}
  onNodesDelete={handleDelete}
  style={{ background: '#1e1e1e' }}
>
```

### Step 3: Fix Diagonal Resizing (glassmorphism.css)
**File:** `styles/glassmorphism.css`
**Lines:** 287-341

Update resizer styles:
```css
/* Custom resizer styles */
.custom-resizer-line {
  background: #3b82f6 !important;
  opacity: 0.3;
  border: 1px solid #3b82f6;
  z-index: 9998 !important;  /* NEW: High z-index */
  pointer-events: none !important;  /* NEW: Don't block clicks */
}

.custom-resizer-handle {
  background: #3b82f6 !important;
  border: 2px solid #ffffff !important;
  width: 10px !important;
  height: 10px !important;
  border-radius: 2px !important;
  opacity: 0.8;
  transition: opacity 0.2s, background 0.2s;
  z-index: 9999 !important;  /* NEW: Highest z-index */
  pointer-events: auto !important;  /* NEW: Ensure clickable */
  position: absolute !important;  /* NEW: Ensure proper positioning */
}

.custom-resizer-handle:hover {
  opacity: 1;
  background: #60a5fa !important;
  transform: scale(1.2);
  cursor: pointer !important;  /* NEW: Ensure cursor shows */
}

/* Direction-specific handle styles */
.custom-resizer-handle.top {
  cursor: ns-resize !important;
}

.custom-resizer-handle.bottom {
  cursor: ns-resize !important;
}

.custom-resizer-handle.left {
  cursor: ew-resize !important;
}

.custom-resizer-handle.right {
  cursor: ew-resize !important;
}

.custom-resizer-handle.top-left {
  cursor: nwse-resize !important;
}

.custom-resizer-handle.top-right {
  cursor: nesw-resize !important;
}

.custom-resizer-handle.bottom-left {
  cursor: nesw-resize !important;
}

.custom-resizer-handle.bottom-right {
  cursor: nwse-resize !important;
}
```

## Testing Checklist

### Canvas Panning
- [ ] Test left-click drag to pan (if Option A chosen)
- [ ] Test right-click drag to pan (if Option B chosen)
- [ ] Test middle-click drag to pan
- [ ] Test selection still works with Ctrl+Click
- [ ] Test selection box works (if enabled)

### Zoom
- [ ] Test zooming out to 10% (minZoom=0.1)
- [ ] Test zooming in to 500% (maxZoom=5)
- [ ] Test zoom with mouse wheel
- [ ] Test zoom with controls
- [ ] Test zoom with minimap

### Resizing
- [ ] Test resizing from all 8 directions
- [ ] Test diagonal resizing (top-left, top-right, bottom-left, bottom-right)
- [ ] Test horizontal resizing (left, right)
- [ ] Test vertical resizing (top, bottom)
- [ ] Verify minimum size constraints (150x100px)
- [ ] Verify handles are always visible
- [ ] Verify handles are clickable even when not selected
- [ ] Test with collapsed nodes

## Questions for User

1. **Panning Behavior:** Do you prefer:
   - Option A: Left-click drag to pan canvas, Ctrl+Click to select nodes
   - Option B: Left-click drag to select nodes, right-click drag to pan canvas (standard ReactFlow)

2. **Selection Box:** Do you want to keep the selection box functionality (Shift+drag or left-click drag)?

3. **Resizing:** Are the resize handles visible but not clickable, or are they not visible at all?

## Notes

- ReactFlow doesn't have a built-in "Shift+drag to select" feature
- The standard ReactFlow behavior is: left-click drag to select, right-click drag to pan
- For custom Shift+drag selection, we would need to implement custom event handling
- The zoom limits are set at the ReactFlow component level and apply globally
- NodeResizer handles need high z-index to be clickable over glassmorphism overlay
