# Selection, Auto-Layout, and Resizing Improvements Plan

## Overview
This plan details the implementation of four key improvements to the NeuroFlow canvas:
1. Touch-based partial selection mode
2. Improved auto-layout with dynamic node sizing
3. Eight-direction free resizing for all nodes
4. Verification of smart delete logic

---

## 1. Touch-Based Partial Selection (Partial Selection)

### Current State
- ReactFlow component in [`App.tsx`](App.tsx:721) uses default selection behavior
- Selection requires the selection box to fully cover nodes
- No multi-selection key configured

### Required Changes

#### File: [`App.tsx`](App.tsx:721)

**Location:** ReactFlow component props (lines 721-744)

**Changes:**
```tsx
// Add these props to ReactFlow component:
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
  selectionOnDrag={true}
  selectNodesOnDrag={false}
  snapToGrid={snapToGrid}
  snapGrid={snapGrid}
  // NEW: Enable touch-based partial selection
  selectionMode="touch"
  // NEW: Enable Ctrl+Click for multi-selection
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

### Expected Behavior
- Selection box only needs to touch a node (even by 1 pixel) to select it
- Users can hold Ctrl and click to add/remove nodes from selection
- Drag selection works with partial coverage

---

## 2. Auto-Layout Improvements (Dagre)

### Current State
- [`handleAutoLayout`](App.tsx:454) function uses fixed node dimensions (380x300)
- Direction is set to 'TB' (Top to Bottom) but should be 'LR' (Left to Right)
- Fixed spacing values: nodesep=100, ranksep=150

### Required Changes

#### File: [`App.tsx`](App.tsx:454)

**Location:** handleAutoLayout function (lines 454-492)

**Changes:**
```tsx
const handleAutoLayout = useCallback(() => {
  // Import dagre
  import('dagre').then(dagreModule => {
    if (!('graphlib' in dagreModule)) {
      console.error('dagre.graphlib is not available');
      return;
    }
    const g = new (dagreModule as any).graphlib.Graph();
    g.setDefaultEdgeLabel(() => ({}));
    
    // UPDATED: Change to Left-to-Right direction
    // UPDATED: Optimize spacing values
    g.setGraph({ 
      rankdir: 'LR',  // Left to Right (was 'TB')
      nodesep: 80,    // Vertical spacing between nodes (was 100)
      ranksep: 150    // Horizontal spacing between columns (was 150)
    });

    // UPDATED: Use dynamic node sizes
    nodes.forEach(node => {
      // Get actual dimensions from node data or DOM element
      const nodeElement = document.querySelector(`[data-id="${node.id}"]`);
      const width = nodeElement 
        ? nodeElement.getBoundingClientRect().width 
        : (node.data.width || 380);
      const height = nodeElement 
        ? nodeElement.getBoundingClientRect().height 
        : (node.data.height || 300);
      
      g.setNode(node.id, { width, height });
    });

    // Add edges
    edges.forEach(edge => {
      g.setEdge(edge.source, edge.target);
    });

    // Calculate layout
    dagreModule.layout(g);

    // Apply layout with proper centering
    const layoutedNodes = nodes.map(node => {
      const nodeWithPosition = g.node(node.id);
      return {
        ...node,
        position: {
          x: nodeWithPosition.x - (node.data.width || 380) / 2,
          y: nodeWithPosition.y - (node.data.height || 300) / 2
        }
      };
    });

    setNodes(layoutedNodes);
  });
}, [nodes, edges, setNodes]);
```

### Alternative: Use ReactFlow's getNodesBound()
If DOM-based detection is unreliable, use ReactFlow's built-in bounds:

```tsx
// Alternative approach using ReactFlow bounds
const getActualNodeSize = (node: Node) => {
  // Try to get from node data first
  if (node.data.width && node.data.height) {
    return { width: node.data.width, height: node.data.height };
  }
  
  // Fallback to type-based defaults
  const sizeDefaults: Record<string, { width: number; height: number }> = {
    textInput: { width: 320, height: 200 },
    fileInput: { width: 320, height: 250 },
    universalAI: { width: 380, height: 400 },
    textViewer: { width: 350, height: 200 },
    imageViewer: { width: 320, height: 300 },
    htmlViewer: { width: 400, height: 350 },
    docxComposer: { width: 420, height: 400 },
    condition: { width: 300, height: 200 },
    webhook: { width: 400, height: 250 },
    variable: { width: 380, height: 300 },
    vectorStore: { width: 380, height: 300 },
    ocr: { width: 380, height: 300 },
    memory: { width: 380, height: 300 },
  };
  
  return sizeDefaults[node.type || 'textInput'] || { width: 380, height: 300 };
};

// Use in handleAutoLayout
nodes.forEach(node => {
  const { width, height } = getActualNodeSize(node);
  g.setNode(node.id, { width, height });
});
```

### Expected Behavior
- Nodes flow from left to right (matching system principles)
- No overlapping nodes due to proper sizing
- Optimal spacing between nodes and columns
- Dynamic sizing based on actual node dimensions

---

## 3. Eight-Direction Free Resizing

### Current State
- All nodes use `NodeResizer` from `@reactflow/node-resizer`
- Default resizer provides limited directions
- No visual styling for handles
- Minimum sizes vary by node type

### Required Changes

#### Common Changes for All Node Components

**Files to Update:**
1. [`components/nodes/UniversalAINode.tsx`](components/nodes/UniversalAINode.tsx:447)
2. [`components/nodes/ConditionNode.tsx`](components/nodes/ConditionNode.tsx:97)
3. [`components/nodes/DocxComposerNode.tsx`](components/nodes/DocxComposerNode.tsx:418)
4. [`components/nodes/FileInputNode.tsx`](components/nodes/FileInputNode.tsx:141)
5. [`components/nodes/MemoryNode.tsx`](components/nodes/MemoryNode.tsx:154)
6. [`components/nodes/OCRNode.tsx`](components/nodes/OCRNode.tsx:146)
7. [`components/nodes/VariableNode.tsx`](components/nodes/VariableNode.tsx:160)
8. [`components/nodes/VectorStoreNode.tsx`](components/nodes/VectorStoreNode.tsx:107)
9. [`components/nodes/WebhookNode.tsx`](components/nodes/WebhookNode.tsx:183)

**Universal NodeResizer Configuration:**
```tsx
<NodeResizer
  minWidth={150}  // Updated minimum width (was 300-420)
  minHeight={100} // Updated minimum height (was 200-400)
  isVisible={selected}
  handleClassName="resizer-handle"
  lineClassName="resizer-line"
  // NEW: Enable all 8 directions
  // By default, NodeResizer supports: top, bottom, left, right, and all corners
  // No additional props needed - just proper styling
/>
```

#### Visual Styling for Resize Handles

**File:** [`styles/glassmorphism.css`](styles/glassmorphism.css)

**Add CSS for resize handles:**
```css
/* Resize Handle Styling */
.resizer-handle {
  background: #3b82f6 !important; /* Blue color */
  border: 2px solid #ffffff !important;
  border-radius: 2px;
  width: 10px !important;
  height: 10px !important;
  opacity: 0.8;
  transition: opacity 0.2s, background 0.2s;
}

.resizer-handle:hover {
  opacity: 1;
  background: #60a5fa !important; /* Lighter blue on hover */
  transform: scale(1.2);
}

/* Resize Line Styling */
.resizer-line {
  background: #3b82f6 !important;
  opacity: 0.3;
  border: 1px solid #3b82f6;
}

/* Direction-specific handle styles (optional) */
.resizer-handle.top {
  cursor: ns-resize;
}

.resizer-handle.bottom {
  cursor: ns-resize;
}

.resizer-handle.left {
  cursor: ew-resize;
}

.resizer-handle.right {
  cursor: ew-resize;
}

.resizer-handle.top-left {
  cursor: nwse-resize;
}

.resizer-handle.top-right {
  cursor: nesw-resize;
}

.resizer-handle.bottom-left {
  cursor: nesw-resize;
}

.resizer-handle.bottom-right {
  cursor: nwse-resize;
}
```

#### Update ResizableNodeWrapper

**File:** [`components/nodes/ResizableNodeWrapper.tsx`](components/nodes/ResizableNodeWrapper.tsx:27)

**Changes:**
```tsx
export default function ResizableNodeWrapper({
  children,
  nodeId,
  selected,
  lockAspectRatio = false,
  minWidth = 150,  // Updated from 300
  minHeight = 100, // Updated from 200
  onResize
}: ResizableNodeWrapperProps) {
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {selected && (
        <NodeResizer
          nodeId={nodeId}
          minWidth={minWidth}
          minHeight={minHeight}
          isVisible={selected}
          lineClassName="custom-resizer-line"
          handleClassName="custom-resizer-handle"
          handleStyle={{
            background: '#3b82f6',  // Blue color
            border: '2px solid #ffffff',
            width: '10px',
            height: '10px',
            borderRadius: '2px',
          }}
          lineStyle={{
            background: '#3b82f6',
            opacity: 0.3,
            border: '1px solid #3b82f6',
          }}
          keepAspectRatio={lockAspectRatio}
          onResize={(event, { width, height }) => {
            if (onResize) {
              onResize(width, height);
            }
          }}
        />
      )}
      {children}
    </div>
  );
}
```

### Node-Specific Minimum Sizes

| Node Type | Current Min Width | New Min Width | Current Min Height | New Min Height |
|------------|-------------------|---------------|--------------------|----------------|
| UniversalAINode | 380 | 150 | 400 | 100 |
| ConditionNode | 300 | 150 | 200 | 100 |
| DocxComposerNode | 420 | 150 | 400 | 100 |
| FileInputNode | 320 | 150 | 250 | 100 |
| MemoryNode | 380 | 150 | 300 | 100 |
| OCRNode | 380 | 150 | 300 | 100 |
| VariableNode | 380 | 150 | 300 | 100 |
| VectorStoreNode | 380 | 150 | 300 | 100 |
| WebhookNode | 400 | 150 | 250 | 100 |

### Expected Behavior
- All 8 resize directions available (top, bottom, left, right, and 4 corners)
- Visible blue square handles at all resize points
- Minimum size of 150x100px prevents nodes from disappearing
- Smooth hover effects on resize handles
- Consistent styling across all node types

---

## 4. Smart Delete Logic Verification

### Current State
The smart delete logic is already implemented in [`App.tsx`](App.tsx:142-194):

- [`canDeleteNode`](App.tsx:143): Checks if a single node has no connections
- [`canDeleteGroup`](App.tsx:151): Checks if a group has no external connections
- [`handleDelete`](App.tsx:166): Implements the deletion logic with appropriate alerts

### Verification Steps

**No code changes required** - just verification:

1. **Single Node Deletion Test:**
   - Create a node with no connections
   - Press Delete → Should delete successfully
   - Create a node with connections
   - Press Delete → Should show alert: "Kérlek, előbb szüntesd meg a kapcsolatokat!"

2. **Group Deletion Test:**
   - Create 3 connected nodes (A→B→C)
   - Select all 3
   - Press Delete → Should delete successfully (no external connections)
   - Create 3 nodes (A→B→C) and connect D to B
   - Select A, B, C
   - Press Delete → Should show alert: "Kérlek, előbb szüntesd meg a külső kapcsolatokat!"

3. **Edge Cases:**
   - Test with multiple incoming/outgoing connections
   - Test with circular dependencies
   - Verify alert messages are in Hungarian as expected

### Expected Behavior
- Single nodes can only be deleted if they have no connections
- Groups can only be deleted if the entire group has no external dependencies
- Clear Hungarian error messages guide users
- No data corruption or orphaned connections

---

## Implementation Order

### Phase 1: Selection Mode (Quick Win)
1. Update [`App.tsx`](App.tsx:721) ReactFlow props
2. Test selection behavior
3. **Estimated Complexity:** Low

### Phase 2: Auto-Layout (Medium)
1. Update [`handleAutoLayout`](App.tsx:454) function
2. Test with various node configurations
3. **Estimated Complexity:** Medium

### Phase 3: Eight-Direction Resizing (High)
1. Add CSS styles to [`glassmorphism.css`](styles/glassmorphism.css)
2. Update all 9 node components with new NodeResizer config
3. Update [`ResizableNodeWrapper.tsx`](components/nodes/ResizableNodeWrapper.tsx)
4. Test resizing on all node types
5. **Estimated Complexity:** High

### Phase 4: Verification (Low)
1. Test delete logic scenarios
2. Document any edge cases
3. **Estimated Complexity:** Low

---

## Testing Checklist

### Selection Mode
- [ ] Selection box touches node → node selected
- [ ] Ctrl+Click adds node to selection
- [ ] Ctrl+Click removes node from selection
- [ ] Drag selection works with partial coverage
- [ ] Selection clears when clicking empty space

### Auto-Layout
- [ ] Nodes flow left-to-right
- [ ] No overlapping nodes
- [ ] Proper spacing between nodes
- [ ] Works with mixed node sizes
- [ ] Preserves connections after layout

### Resizing
- [ ] All 8 directions work on all nodes
- [ ] Handles are visible and styled correctly
- [ ] Minimum size constraints respected
- [ ] Resizing doesn't break node content
- [ ] Collapsed nodes can be resized
- [ ] Hover effects work on handles

### Delete Logic
- [ ] Single node without connections deletes
- [ ] Single node with connections shows alert
- [ ] Group without external connections deletes
- [ ] Group with external connections shows alert
- [ ] Hungarian error messages display correctly

---

## Potential Issues & Mitigations

### Issue 1: Dynamic Node Size Detection
**Problem:** DOM-based size detection may not work during layout calculation

**Mitigation:** Use type-based size defaults as fallback, or store size in node data

### Issue 2: Resize Handle Visibility
**Problem:** Handles may be hard to see on certain backgrounds

**Mitigation:** Ensure high contrast (blue handles with white border) and hover effects

### Issue 3: Performance with Many Nodes
**Problem:** Auto-layout may be slow with large graphs

**Mitigation:** Consider debouncing or showing loading indicator

### Issue 4: Resize Conflicts with Node Content
**Problem:** Resizing may break internal node layouts

**Mitigation:** Test thoroughly with each node type, adjust minimum sizes if needed

---

## Dependencies

- `reactflow`: ^11.11.4 (already installed)
- `@reactflow/node-resizer`: ^2.2.14 (already installed)
- `dagre`: ^0.8.5 (already installed)

No new dependencies required.

---

## Success Criteria

✅ Selection works with partial coverage (touch mode)
✅ Ctrl+Click enables multi-selection
✅ Auto-layout flows left-to-right without overlaps
✅ Auto-layout uses actual node dimensions
✅ All nodes support 8-direction resizing
✅ Resize handles are clearly visible
✅ Minimum size constraints prevent node disappearance
✅ Delete logic works as expected for all scenarios
✅ All features work together without conflicts

---

## Notes

- The smart delete logic is already well-implemented and requires no changes
- Focus on the three main improvements: selection, layout, and resizing
- Test thoroughly after each phase to catch issues early
- Consider adding user documentation for new features
- Hungarian error messages should be preserved for consistency
