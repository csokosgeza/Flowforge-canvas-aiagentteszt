# Node Resize Bug Analysis & Fix Plan

## Problem Description

When resizing a node by dragging the **top** or **left** handles, the node's top-left corner remains fixed in place. The blue selection frame (from React Flow) stays in the original position, but the node body grows in the opposite direction, creating a visual disconnect.

## Root Cause Analysis

### 1. Missing Position Update Logic

**File: [`App.tsx`](../App.tsx:61-62)**
- Uses `useNodesState` hook which provides `onNodesChange` handler
- **NO dedicated `onNodeResize` handler exists**
- When NodeResizer updates dimensions, only `width` and `height` change
- The node's `position.x` and `position.y` are never updated during resize

### 2. Incomplete ResizableNodeWrapper Callback

**File: [`components/nodes/ResizableNodeWrapper.tsx`](../components/nodes/ResizableNodeWrapper.tsx:44-53)**
```typescript
onResize={(event, { width, height }) => {
  // Call the parent resize handler if provided
  if (onResize) {
    onResize(width, height);
  }
  // Update the node data with the new dimensions
  if (onDataUpdate) {
    onDataUpdate(nodeId, { width, height });
  }
}}
```

**Problems:**
- Only receives `width` and `height` parameters
- Does NOT receive `x` and `y` position parameters
- Cannot update node position even if needed

### 3. Missing onResize Callbacks in Nodes

**File: [`components/nodes/UniversalAINode.tsx`](../components/nodes/UniversalAINode.tsx:448-454)**
```typescript
<NodeResizer
  minWidth={150}
  minHeight={100}
  isVisible={selected}
  handleClassName="custom-resizer-handle nodrag"
  lineClassName="custom-resizer-line"
/>
```
- **NO `onResize` callback defined**
- Node dimensions change but position never updates

**File: [`components/nodes/FileInputNode.tsx`](../components/nodes/FileInputNode.tsx:142-148)**
- Same issue - NodeResizer without onResize callback

### 4. CSS Flexbox Issues

**File: [`styles/glassmorphism.css`](../styles/glassmorphism.css:4-12)**
```css
.glass-node {
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(12px);
  /* ... */
}
```
- Missing `display: flex !important`
- Missing `flex-direction: column`

**File: [`styles/glassmorphism.css`](../styles/glassmorphism.css:46-50)**
```css
.glass-node-content {
  padding: 16px;
  background: transparent;
  border-radius: 0 0 12px 12px;
}
```
- Missing `height: 100% !important`
- Content doesn't fill the node vertically

### 5. React Flow NodeResizer Behavior

According to React Flow documentation, the `ResizeParams` type includes:
- `x` (number) - The x-coordinate of resized element
- `y` (number) - The y-coordinate of resized element
- `width` (number) - The width of resized element
- `height` (number) - The height of resized element

**Current code ignores `x` and `y` parameters!**

## The Resize Problem Explained

### Scenario: Resizing from Top Edge

1. User drags top handle upward by 50px
2. NodeResizer reports: `{ x: 100, y: 150, width: 300, height: 250 }` (new position)
3. Current code only updates: `{ width: 300, height: 250 }`
4. Node position stays at: `{ x: 100, y: 200 }` (original position)
5. **Result**: Node grows downward instead of upward, creating visual gap

### Scenario: Resizing from Left Edge

1. User drags left handle leftward by 30px
2. NodeResizer reports: `{ x: 70, y: 100, width: 300, height: 200 }` (new position)
3. Current code only updates: `{ width: 300, height: 200 }`
4. Node position stays at: `{ x: 100, y: 100 }` (original position)
5. **Result**: Node grows rightward instead of leftward, creating visual gap

## Implementation Plan

### Step 1: Update App.tsx - Add onNodeResize Handler

Add a dedicated resize handler that updates both dimensions AND position:

```typescript
// Add after line 62 (after useEdgesState)
const handleNodeResize = useCallback((nodeId: string, params: { x: number; y: number; width: number; height: number }) => {
  setNodes((nds) =>
    nds.map((n) =>
      n.id === nodeId
        ? {
            ...n,
            position: { x: params.x, y: params.y },
            data: { ...n.data, width: params.width, height: params.height }
          }
        : n
    )
  );
}, [setNodes]);
```

Pass this handler to nodes via `decorateNode`:

```typescript
const decorateNode = useCallback((node: Node): Node => {
  return {
    ...node,
    data: {
      ...node.data,
      onDataUpdate: (nodeId: string, data: Partial<NodeData>) => {
        setNodes((nds) =>
          nds.map((n) =>
            n.id === nodeId
              ? { ...n, data: { ...n.data, ...data } }
              : n
          )
        );
      },
      onResize: handleNodeResize, // NEW: Add resize handler
      onDelete: (nodeId: string) => {
        if (!canDeleteNode(nodeId)) {
          alert('Kérlek, előbb szüntesd meg a kapcsolatokat!');
          return;
        }
        setNodes((nds) => nds.filter((n) => n.id !== nodeId));
        setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId));
      },
    },
  };
}, [setNodes, setEdges, canDeleteNode, handleNodeResize]);
```

### Step 2: Update ResizableNodeWrapper - Pass Position Parameters

Modify the onResize callback to include position:

```typescript
interface ResizableNodeWrapperProps {
  children: React.ReactNode;
  nodeId: string;
  selected?: boolean;
  lockAspectRatio?: boolean;
  minWidth?: number;
  minHeight?: number;
  onResize?: (width: number, height: number, x: number, y: number) => void; // UPDATED: Add x, y
  onDataUpdate?: (nodeId: string, data: any) => void;
}

export default function ResizableNodeWrapper({
  children,
  nodeId,
  selected,
  lockAspectRatio = false,
  minWidth = 150,
  minHeight = 100,
  onResize,
  onDataUpdate
}: ResizableNodeWrapperProps) {
  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      <NodeResizer
        nodeId={nodeId}
        minWidth={minWidth}
        minHeight={minHeight}
        isVisible={selected}
        lineClassName="custom-resizer-line"
        handleClassName="custom-resizer-handle nodrag"
        keepAspectRatio={lockAspectRatio}
        onResize={(event, { width, height, x, y }) => { // UPDATED: Include x, y
          // Call the parent resize handler if provided
          if (onResize) {
            onResize(width, height, x, y);
          }
          // Update the node data with the new dimensions
          if (onDataUpdate) {
            onDataUpdate(nodeId, { width, height });
          }
        }}
      />
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
        {children}
      </div>
    </div>
  );
}
```

### Step 3: Update UniversalAINode.tsx - Add onResize Callback

Add onResize callback to NodeResizer:

```typescript
// Add around line 448
<NodeResizer
  minWidth={150}
  minHeight={100}
  isVisible={selected}
  handleClassName="custom-resizer-handle nodrag"
  lineClassName="custom-resizer-line"
  onResize={(event, { width, height, x, y }) => {
    if (data.onResize) {
      data.onResize(id, { width, height, x, y });
    }
  }}
/>
```

### Step 4: Update FileInputNode.tsx - Add onResize Callback

Same as UniversalAINode:

```typescript
// Add around line 142
<NodeResizer
  minWidth={150}
  minHeight={100}
  isVisible={selected}
  handleClassName="custom-resizer-handle nodrag"
  lineClassName="custom-resizer-line"
  onResize={(event, { width, height, x, y }) => {
    if (data.onResize) {
      data.onResize(id, { width, height, x, y });
    }
  }}
/>
```

### Step 5: Update glassmorphism.css - Add Flexbox Styles

Add required flexbox styles:

```css
/* After line 12, add: */
.react-flow__node {
  display: flex !important;
  flex-direction: column !important;
}

/* Update line 46-50: */
.glass-node-content {
  padding: 16px;
  background: transparent;
  border-radius: 0 0 12px 12px;
  height: 100% !important; /* NEW: Fill vertically */
  flex-grow: 1; /* NEW: Grow to fill available space */
}
```

### Step 6: Check for Transform CSS Conflicts

Search for any `transform: translate()` in node-related CSS and remove them, as they conflict with React Flow's coordinate system.

### Step 7: Remove Fixed Heights from UniversalAINode

Check [`UniversalAINode.tsx`](../components/nodes/UniversalAINode.tsx:439-446) for any fixed `height` or `max-height` on the outer div and remove them.

## Files to Modify

1. [`App.tsx`](../App.tsx) - Add `handleNodeResize` and update `decorateNode`
2. [`components/nodes/ResizableNodeWrapper.tsx`](../components/nodes/ResizableNodeWrapper.tsx) - Update interface and onResize callback
3. [`components/nodes/UniversalAINode.tsx`](../components/nodes/UniversalAINode.tsx) - Add onResize to NodeResizer
4. [`components/nodes/FileInputNode.tsx`](../components/nodes/FileInputNode.tsx) - Add onResize to NodeResizer
5. [`styles/glassmorphism.css`](../styles/glassmorphism.css) - Add flexbox styles

## Testing Checklist

After implementation, verify:

- [ ] Resizing from top edge moves node upward correctly
- [ ] Resizing from bottom edge grows node downward correctly
- [ ] Resizing from left edge moves node leftward correctly
- [ ] Resizing from right edge grows node rightward correctly
- [ ] Blue selection frame stays aligned with node body during resize
- [ ] Node content fills the entire node area vertically
- [ ] No CSS transform conflicts
- [ ] All node types resize correctly (TextInput, FileInput, UniversalAI, etc.)

## Technical Notes

- React Flow's NodeResizer provides `x` and `y` coordinates in the resize params
- These coordinates represent the new top-left position of the node
- Updating both `position` and `data.width/height` ensures proper rendering
- Flexbox ensures content fills the resized node properly
