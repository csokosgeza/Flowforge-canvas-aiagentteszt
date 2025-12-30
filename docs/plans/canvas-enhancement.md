# NeuroFlow Canvas Enhancement Plan

## Overview
This plan details the implementation of professional group operations, security constraints, and interactive features for the NeuroFlow Canvas.

## Requirements Summary

### 1. Group Selection and Movement
- Enable `selectionOnDrag` for Shift + Drag selection
- Ensure selected nodes move together with fixed relative positions
- Add neon blue border for multi-selected nodes

### 2. Smart Delete Logic
- Single node deletion: Only allowed if no active edges connected
- Group deletion: Only allowed if no external edges (internal edges OK)
- Display warning messages when deletion is blocked

### 3. Node Resizing
- Integrate `@reactflow/node-resizer` package
- Support aspect ratio locking for image/viewer nodes
- Enable group resizing (proportional scaling of all selected nodes)

### 4. UI/UX Improvements
- Collapsible nodes (minimize button in header)
- Context menu (right-click on canvas)
- Snap to grid functionality

---

## Implementation Plan

### Phase 1: Dependencies and Core Setup

#### 1.1 Install Required Packages
```bash
npm install @reactflow/node-resizer dagre
```

**Rationale**: 
- `@reactflow/node-resizer` for node resizing functionality
- `dagre` for auto-layout algorithm in context menu

#### 1.2 Update Type Definitions
**File**: `types.ts`

Add new interfaces:
```typescript
// Node resizing support
export interface ResizableNodeData extends NodeData {
  width?: number;
  height?: number;
  resizable?: boolean;
  lockAspectRatio?: boolean;
}

// Collapsible state
export interface CollapsibleNodeData extends NodeData {
  collapsed?: boolean;
}

// Context menu state
export interface ContextMenuState {
  show: boolean;
  x: number;
  y: number;
}
```

---

### Phase 2: Group Selection and Movement

#### 2.1 Enable Selection on Drag
**File**: `App.tsx`

Update ReactFlow component props:
```typescript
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
  selectionOnDrag={true}  // NEW: Enable Shift + Drag selection
  selectNodesOnDrag={false}  // Prevent single selection on drag
  style={{ background: '#1e1e1e' }}
>
```

#### 2.2 Add Multi-Selection Styling
**File**: `styles/glassmorphism.css`

Add CSS for multi-selected nodes:
```css
/* Multi-selection styling */
.rf__node.selected {
  outline: 2px solid #00ffff !important;
  outline-offset: 2px;
  box-shadow: 0 0 10px rgba(0, 255, 255, 0.5);
}

.rf__node.selected::after {
  content: '';
  position: absolute;
  inset: -4px;
  border: 2px solid #00ffff;
  border-radius: 8px;
  pointer-events: none;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}
```

**Note**: ReactFlow automatically handles group movement with fixed relative positions when multiple nodes are selected. No additional code needed.

---

### Phase 3: Smart Delete Logic

#### 3.1 Implement Delete Validation Function
**File**: `App.tsx`

Add helper function to validate deletion:
```typescript
// Check if a node can be deleted
const canDeleteNode = useCallback((nodeId: string): boolean => {
  const connectedEdges = edges.filter(
    e => e.source === nodeId || e.target === nodeId
  );
  return connectedEdges.length === 0;
}, [edges]);

// Check if a group of nodes can be deleted
const canDeleteGroup = useCallback((nodeIds: string[]): boolean => {
  const nodeSet = new Set(nodeIds);
  
  // Check for external edges
  const hasExternalEdge = edges.some(edge => {
    const sourceInGroup = nodeSet.has(edge.source);
    const targetInGroup = nodeSet.has(edge.target);
    // External edge: one endpoint in group, one outside
    return (sourceInGroup && !targetInGroup) || (!sourceInGroup && targetInGroup);
  });
  
  return !hasExternalEdge;
}, [edges]);
```

#### 3.2 Implement Smart Delete Handler
**File**: `App.tsx`

Add handleDelete function:
```typescript
const handleDelete = useCallback(() => {
  const selectedNodes = nodes.filter(n => n.selected);
  
  if (selectedNodes.length === 0) return;
  
  if (selectedNodes.length === 1) {
    // Single node deletion
    const nodeId = selectedNodes[0].id;
    if (!canDeleteNode(nodeId)) {
      alert('Kérlek, előbb szüntesd meg a kapcsolatokat!');
      return;
    }
    
    setNodes(nds => nds.filter(n => n.id !== nodeId));
    setEdges(eds => eds.filter(e => e.source !== nodeId && e.target !== nodeId));
  } else {
    // Group deletion
    const nodeIds = selectedNodes.map(n => n.id);
    if (!canDeleteGroup(nodeIds)) {
      alert('Kérlek, előbb szüntesd meg a külső kapcsolatokat!');
      return;
    }
    
    setNodes(nds => nds.filter(n => !nodeIds.includes(n.id)));
    setEdges(eds => eds.filter(e => 
      !nodeIds.includes(e.source) && !nodeIds.includes(e.target)
    ));
  }
}, [nodes, edges, canDeleteNode, canDeleteGroup, setNodes, setEdges]);
```

#### 3.3 Wire Delete Handler to ReactFlow
**File**: `App.tsx`

Update ReactFlow component:
```typescript
<ReactFlow
  // ... existing props
  onKeyDown={(event) => {
    if (event.key === 'Delete') {
      handleDelete();
    }
  }}
  onNodesDelete={handleDelete}
>
```

#### 3.4 Update Node Delete Buttons
**File**: Update all node components

Modify delete button handlers in:
- `UniversalAINode.tsx`
- `ViewerNodes.tsx` (TextViewer, ImageViewer, HTMLViewer)
- All other node components

Replace direct delete calls with validation:
```typescript
const handleDelete = useCallback(() => {
  const connectedEdges = edges.filter(
    e => e.source === id || e.target === id
  );
  
  if (connectedEdges.length > 0) {
    alert('Kérlek, előbb szüntesd meg a kapcsolatokat!');
    return;
  }
  
  if (data.onDelete) {
    data.onDelete(id);
  }
}, [id, data, edges]);
```

---

### Phase 4: Node Resizing

#### 4.1 Create Resizable Node Wrapper Component
**File**: `components/nodes/ResizableNodeWrapper.tsx`

```typescript
import React from 'react';
import { NodeResizer } from '@reactflow/node-resizer';
import '@reactflow/node-resizer/dist/style.css';
import type { NodeProps } from 'reactflow';

interface ResizableNodeWrapperProps {
  children: React.ReactNode;
  nodeId: string;
  selected?: boolean;
  lockAspectRatio?: boolean;
  minWidth?: number;
  minHeight?: number;
  onResize?: (width: number, height: number) => void;
}

export function ResizableNodeWrapper({
  children,
  nodeId,
  selected,
  lockAspectRatio = false,
  minWidth = 300,
  minHeight = 200,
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
            background: '#00ffff',
            border: '2px solid #ffffff',
          }}
          lineStyle={{
            background: '#00ffff',
            opacity: 0.5,
          }}
          lockAspectRatio={lockAspectRatio}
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

#### 4.2 Add Resizer Styling
**File**: `styles/glassmorphism.css`

```css
/* Custom resizer styles */
.custom-resizer-line {
  background: #00ffff !important;
  opacity: 0.5;
}

.custom-resizer-handle {
  background: #00ffff !important;
  border: 2px solid #ffffff !important;
  width: 10px !important;
  height: 10px !important;
  border-radius: 2px !important;
}

.custom-resizer-handle:hover {
  background: #ffffff !important;
  border-color: #00ffff !important;
  transform: scale(1.2);
  transition: transform 0.1s ease;
}
```

#### 4.3 Integrate Resizer into UniversalAINode
**File**: `components/nodes/UniversalAINode.tsx`

Wrap the node content with ResizableNodeWrapper:
```typescript
import { ResizableNodeWrapper } from './ResizableNodeWrapper';

// In component:
const [nodeWidth, setNodeWidth] = useState(380);
const [nodeHeight, setNodeHeight] = useState('auto');

return (
  <ResizableNodeWrapper
    nodeId={id}
    selected={selected}
    lockAspectRatio={mode === 'image'}
    minWidth={380}
    minHeight={300}
    onResize={(width, height) => {
      setNodeWidth(width);
      setNodeHeight(height);
      if (data.onDataUpdate) {
        data.onDataUpdate(id, { width, height } as any);
      }
    }}
  >
    <div
      className={`glass-node ${loading ? 'glass-node-loading' : ''} ${
        selected ? 'ring-2 ring-blue-500' : ''
      }`}
      style={{
        width: nodeWidth,
        minHeight: nodeHeight,
        padding: '0',
      }}
    >
      {/* Existing node content */}
    </div>
  </ResizableNodeWrapper>
);
```

#### 4.4 Integrate Resizer into Viewer Nodes
**File**: `components/nodes/ViewerNodes.tsx`

Apply similar pattern to TextViewer, ImageViewer, and HTMLViewer:
```typescript
import { ResizableNodeWrapper } from './ResizableNodeWrapper';

// For ImageViewer (lock aspect ratio):
<ResizableNodeWrapper
  nodeId={id}
  selected={selected}
  lockAspectRatio={true}
  minWidth={320}
  minHeight={300}
  onResize={(width, height) => {
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { width, height } as any);
    }
  }}
>
  {/* Existing content */}
</ResizableNodeWrapper>

// For TextViewer/HTMLViewer (free resize):
<ResizableNodeWrapper
  nodeId={id}
  selected={selected}
  lockAspectRatio={false}
  minWidth={350}
  minHeight={200}
  onResize={(width, height) => {
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { width, height } as any);
    }
  }}
>
  {/* Existing content */}
</ResizableNodeWrapper>
```

#### 4.5 Implement Group Resizing
**File**: `App.tsx`

Add group resize handler:
```typescript
const handleGroupResize = useCallback((nodeId: string, width: number, height: number) => {
  const selectedNodes = nodes.filter(n => n.selected);
  
  if (selectedNodes.length <= 1) {
    // Single node resize - update directly
    return;
  }
  
  // Group resize - calculate scale factor
  const resizedNode = nodes.find(n => n.id === nodeId);
  if (!resizedNode) return;
  
  const oldWidth = resizedNode.data.width || 380;
  const oldHeight = resizedNode.data.height || 300;
  
  const scaleX = width / oldWidth;
  const scaleY = height / oldHeight;
  
  // Apply proportional scaling to all selected nodes
  setNodes(nds => nds.map(n => {
    if (!n.selected) return n;
    
    const currentWidth = n.data.width || 380;
    const currentHeight = n.data.height || 300;
    
    return {
      ...n,
      data: {
        ...n.data,
        width: Math.max(300, currentWidth * scaleX),
        height: Math.max(200, currentHeight * scaleY),
      }
    };
  }));
}, [nodes, setNodes]);
```

---

### Phase 5: Collapsible Nodes

#### 5.1 Add Collapse State to Node Data
**File**: `types.ts`

Update NodeData interface:
```typescript
export interface NodeData {
  // ... existing properties
  collapsed?: boolean;  // NEW: Collapsed state
}
```

#### 5.2 Add Collapse Button to Node Header
**File**: Update all node components

Add collapse button in header (before delete button):
```typescript
const [collapsed, setCollapsed] = useState(data.collapsed || false);

const handleToggleCollapse = useCallback(() => {
  const newState = !collapsed;
  setCollapsed(newState);
  if (data.onDataUpdate) {
    data.onDataUpdate(id, { collapsed: newState });
  }
}, [collapsed, id, data]);

// In header:
<div className="glass-node-header relative">
  <span className="text-white font-semibold text-sm">
    {data.label || 'Node Label'}
  </span>
  <div className="absolute top-2 right-8 flex items-center gap-2">
    <button
      onClick={handleToggleCollapse}
      className="text-gray-400 hover:text-blue-400 transition-colors"
      title={collapsed ? 'Expand' : 'Collapse'}
    >
      {collapsed ? '▶' : '▼'}
    </button>
  </div>
  <button
    onClick={handleDelete}
    className="text-gray-400 hover:text-red-500 transition-colors ml-2 text-lg font-bold"
    title="Delete node"
  >
    ×
  </button>
</div>

// Conditionally render content:
{!collapsed && (
  <div className="glass-node-content">
    {/* Existing content */}
  </div>
)}

// Always render handles (even when collapsed)
<Handle type="target" position={Position.Left} className="glass-handle" />
<Handle type="source" position={Position.Right} className="glass-handle" />
```

#### 5.3 Add Collapse Animation
**File**: `styles/glassmorphism.css`

```css
/* Collapse animation */
.glass-node-content {
  transition: all 0.3s ease;
}

.glass-node.collapsed .glass-node-content {
  display: none;
}

.glass-node.collapsed {
  min-height: auto !important;
  height: auto !important;
}
```

---

### Phase 6: Context Menu

#### 6.1 Create Context Menu Component
**File**: `components/ContextMenu.tsx`

```typescript
import React, { useEffect, useRef } from 'react';
import type { ContextMenuState } from '../types';

interface ContextMenuProps {
  state: ContextMenuState;
  onClose: () => void;
  onSelectAll: () => void;
  onDeleteSelected: () => void;
  onAutoLayout: () => void;
}

export function ContextMenu({
  state,
  onClose,
  onSelectAll,
  onDeleteSelected,
  onAutoLayout
}: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  if (!state.show) return null;

  return (
    <div
      ref={menuRef}
      className="fixed bg-gray-800 border border-gray-600 rounded-lg shadow-xl z-50 py-1"
      style={{ left: state.x, top: state.y }}
    >
      <button
        onClick={() => {
          onSelectAll();
          onClose();
        }}
        className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-700 hover:text-white transition-colors"
      >
        Select All (Ctrl+A)
      </button>
      <button
        onClick={() => {
          onDeleteSelected();
          onClose();
        }}
        className="w-full px-4 py-2 text-left text-sm text-red-400 hover:bg-gray-700 hover:text-red-300 transition-colors"
      >
        Delete Selected (Delete)
      </button>
      <div className="border-t border-gray-600 my-1" />
      <button
        onClick={() => {
          onAutoLayout();
          onClose();
        }}
        className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-700 hover:text-white transition-colors"
      >
        Auto-Layout (Dagre)
      </button>
    </div>
  );
}
```

#### 6.2 Add Context Menu State and Handlers
**File**: `App.tsx`

```typescript
const [contextMenu, setContextMenu] = useState<ContextMenuState>({
  show: false,
  x: 0,
  y: 0
});

// Context menu handlers
const handleContextMenu = useCallback((event: React.MouseEvent) => {
  event.preventDefault();
  setContextMenu({
    show: true,
    x: event.clientX,
    y: event.clientY
  });
}, []);

const handleSelectAll = useCallback(() => {
  setNodes(nds => nds.map(n => ({ ...n, selected: true })));
}, [setNodes]);

const handleAutoLayout = useCallback(() => {
  // Import dagre
  import('dagre').then(dagre => {
    const g = new dagre.graphlib.Graph();
    g.setDefaultEdgeLabel(() => ({}));
    g.setGraph({ rankdir: 'TB', nodesep: 100, ranksep: 150 });

    // Add nodes
    nodes.forEach(node => {
      g.setNode(node.id, { width: node.data.width || 380, height: node.data.height || 300 });
    });

    // Add edges
    edges.forEach(edge => {
      g.setEdge(edge.source, edge.target);
    });

    // Calculate layout
    dagre.layout(g);

    // Apply layout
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

// Add context menu to ReactFlow
<ReactFlow
  // ... existing props
  onContextMenu={handleContextMenu}
>
  {/* ... existing children */}

  {/* Context Menu */}
  <ContextMenu
    state={contextMenu}
    onClose={() => setContextMenu({ show: false, x: 0, y: 0 })}
    onSelectAll={handleSelectAll}
    onDeleteSelected={handleDelete}
    onAutoLayout={handleAutoLayout}
  />
</ReactFlow>
```

---

### Phase 7: Snap to Grid

#### 7.1 Enable Snap to Grid
**File**: `App.tsx`

Update ReactFlow component:
```typescript
const [snapToGrid, setSnapToGrid] = useState(true);
const [snapGrid, setSnapGrid] = useState<[number, number]>([20, 20]);

// Add toggle in toolbar
<label className="flex items-center gap-2 cursor-pointer">
  <input
    type="checkbox"
    checked={snapToGrid}
    onChange={(e) => setSnapToGrid(e.target.checked)}
    className="w-4 h-4 rounded"
  />
  <span className="text-sm text-gray-300">Snap to Grid</span>
</label>

// Update ReactFlow
<ReactFlow
  // ... existing props
  snapToGrid={snapToGrid}
  snapGrid={snapGrid}
>
```

#### 7.2 Add Grid Visual Guide
**File**: `App.tsx`

Update Background component:
```typescript
<Background
  color={snapToGrid ? '#00ffff' : '#3d3d3d'}
  gap={snapGrid[0]}
  size={1}
  style={{
    opacity: snapToGrid ? 0.1 : 0.3
  }}
/>
```

---

## Testing Checklist

### Group Selection
- [ ] Shift + Drag selects multiple nodes
- [ ] Selected nodes have neon blue border
- [ ] Selected nodes move together maintaining relative positions
- [ ] Clicking canvas deselects all nodes

### Smart Delete
- [ ] Single node with edges shows warning
- [ ] Single node without edges deletes successfully
- [ ] Group with external edges shows warning
- [ ] Group with only internal edges deletes successfully
- [ ] Delete key triggers smart delete
- [ ] Node delete button triggers smart delete

### Node Resizing
- [ ] Resizer handles appear on selected nodes
- [ ] Single node resizes correctly
- [ ] Image nodes maintain aspect ratio
- [ ] Group resizing scales all nodes proportionally
- [ ] Minimum size constraints enforced

### Collapsible Nodes
- [ ] Collapse button toggles node visibility
- [ ] Handles remain visible when collapsed
- [ ] Header remains visible when collapsed
- [ ] Collapse state persists across saves
- [ ] Animation is smooth

### Context Menu
- [ ] Right-click opens context menu
- [ ] Click outside closes menu
- [ ] Escape key closes menu
- [ ] Select All selects all nodes
- [ ] Delete Selected uses smart delete
- [ ] Auto-Layout arranges nodes cleanly

### Snap to Grid
- [ ] Nodes snap to grid when moved
- [ ] Toggle enables/disables snapping
- [ ] Grid visual indicator updates
- [ ] Grid size is appropriate (20x20)

---

## Files to Modify

1. **App.tsx** - Main canvas logic
2. **types.ts** - Type definitions
3. **styles/glassmorphism.css** - Styling
4. **components/nodes/ResizableNodeWrapper.tsx** - NEW: Resizer wrapper
5. **components/ContextMenu.tsx** - NEW: Context menu component
6. **components/nodes/UniversalAINode.tsx** - Add resizer and collapse
7. **components/nodes/ViewerNodes.tsx** - Add resizer and collapse
8. **components/nodes/TextInputNode.tsx** - Add collapse
9. **components/nodes/FileInputNode.tsx** - Add collapse
10. **components/nodes/ConditionNode.tsx** - Add collapse
11. **components/nodes/WebhookNode.tsx** - Add collapse
12. **components/nodes/VariableNode.tsx** - Add collapse
13. **components/nodes/VectorStoreNode.tsx** - Add collapse
14. **components/nodes/OCRNode.tsx** - Add collapse
15. **components/nodes/MemoryNode.tsx** - Add collapse
16. **components/nodes/DocxComposerNode.tsx** - Add collapse

---

## Estimated Complexity

- **Phase 1**: Low - Package installation and type updates
- **Phase 2**: Low - ReactFlow configuration and CSS
- **Phase 3**: Medium - Delete logic with validation
- **Phase 4**: High - Node resizing integration
- **Phase 5**: Medium - Collapse functionality across all nodes
- **Phase 6**: Medium - Context menu and auto-layout
- **Phase 7**: Low - Snap to grid configuration

---

## Notes

1. **ReactFlow Built-in Features**: Group movement is handled automatically by ReactFlow when multiple nodes are selected. No custom logic needed.

2. **Edge Validation**: The smart delete logic checks both incoming and outgoing edges to ensure no connections are broken.

3. **Aspect Ratio**: Image and viewer nodes should lock aspect ratio during resize, while text-based nodes can resize freely.

4. **Performance**: Group resizing calculates scale factor once and applies to all selected nodes for efficiency.

5. **Persistence**: Collapsed state and resized dimensions should be saved in project files.

6. **Accessibility**: All new features should maintain keyboard accessibility where possible.

7. **User Feedback**: Warning messages are in Hungarian as specified in requirements.
