# Node Appearance Inconsistency Analysis

## Problem Statement

The following nodes have different visual appearance compared to other nodes:
- DocxComposerNode
- ConditionNode
- WebhookNode
- VariableNode
- VectorStoreNode
- OCRNode
- MemoryNode

## Root Cause Analysis

### 1. **ResizableNodeWrapper Structure Inconsistency**

#### Pattern A: Wrapper-level styling (DocxComposerNode, ConditionNode, WebhookNode, VariableNode, VectorStoreNode, OCRNode)
```tsx
<ResizableNodeWrapper
  nodeId={id}
  selected={selected}
  className={`glass-node ${selected ? 'ring-2 ring-blue-500' : ''}`}
  style={{
    minWidth: '380px',
    padding: '0',
    width: data.width || 'auto',
    height: data.height || 'auto',
    display: 'flex',
    flexDirection: 'column'
  }}
>
  {/* Header and content directly inside wrapper */}
</ResizableNodeWrapper>
```

#### Pattern B: Nested div styling (MemoryNode, TextInputNode, FileInputNode)
```tsx
<ResizableNodeWrapper
  nodeId={id}
  selected={selected}
>
  <div
    className={`glass-node ${selected ? 'ring-2 ring-blue-500' : ''}`}
    style={{
      minWidth: '380px',
      padding: '0',
      width: data.width || 'auto',
      height: data.height || 'auto',
      display: 'flex',
      flexDirection: 'column'
    }}
  >
    {/* Header and content inside nested div */}
  </div>
</ResizableNodeWrapper>
```

**Impact:** Pattern B creates an extra DOM layer which affects:
- Border rendering
- Border radius application
- Box shadow positioning
- Overall spacing and layout

### 2. **Header Structure Variations**

#### Variation 1: Collapse button on LEFT (Pattern A nodes)
```tsx
<div className="glass-node-header flex items-center justify-between px-4 py-2">
  <div className="flex items-center gap-2">
    <button onClick={handleToggleCollapse}>▶/▼</button>
    <span className="text-white font-semibold">{label}</span>
  </div>
  <button onClick={handleDelete}>×</button>
</div>
```

#### Variation 2: Collapse button on RIGHT (Pattern B nodes)
```tsx
<div className="glass-node-header relative">
  <span className="text-white font-semibold">{label}</span>
  <button onClick={handleToggleCollapse}>▶/▼</button>
  <button onClick={handleDelete}>×</button>
</div>
```

**Impact:** Different header layouts create:
- Inconsistent spacing
- Different alignment of controls
- Varying header heights
- Inconsistent user experience

### 3. **CSS Class Usage Differences**

| Node | CSS File | Extra Classes |
|------|----------|---------------|
| ConditionNode | `ConditionNode.css` | `glass-handle-true`, `glass-handle-false` |
| WebhookNode | `WebhookNode.css` | `webhook-loading`, `method-badge`, etc. |
| DocxComposerNode | None | Uses inline styles extensively |
| VariableNode | None | Uses inline styles extensively |
| VectorStoreNode | None | Uses inline styles extensively |
| OCRNode | None | Uses inline styles extensively |
| MemoryNode | None | Uses inline styles extensively |
| TextInputNode | None | Uses inline styles extensively |
| FileInputNode | None | Uses inline styles extensively |

**Impact:** Inconsistent styling approach makes maintenance difficult.

### 4. **Header Content Differences**

| Node | Emoji/Icon | Label Editable | Collapse Position |
|------|------------|----------------|-------------------|
| ConditionNode | ⚡ | No | Left |
| WebhookNode | 🔗 | No | Left |
| DocxComposerNode | None | Yes | Left |
| VariableNode | None | Yes | Left |
| VectorStoreNode | None | No | Left |
| OCRNode | None | No | Left |
| MemoryNode | None | No | Left |
| TextInputNode | None | Yes | Right |
| FileInputNode | None | Yes | Right |

**Impact:** Visual inconsistency across node types.

### 5. **Padding and Spacing Inconsistencies**

#### Pattern A (Wrapper-level):
- Header: `px-4 py-2` (16px horizontal, 8px vertical)
- Content: `p-4` (16px all around)

#### Pattern B (Nested div):
- Header: `padding: 12px 16px` (from glassmorphism.css)
- Content: `padding: 16px` (from glassmorphism.css)

**Impact:** Slight differences in spacing create visual inconsistency.

## Visual Differences Summary

1. **Border rendering**: Pattern B nodes may have borders that don't align properly with the wrapper
2. **Border radius**: Extra DOM layer can cause double border radius effects
3. **Box shadows**: Shadows may appear offset or duplicated
4. **Header alignment**: Controls positioned differently across nodes
5. **Spacing**: Inconsistent padding values
6. **Icons**: Some nodes have emoji icons, others don't

## Affected Nodes

### Pattern A (Wrapper-level styling):
- DocxComposerNode
- ConditionNode
- WebhookNode
- VariableNode
- VectorStoreNode
- OCRNode

### Pattern B (Nested div styling):
- MemoryNode
- TextInputNode
- FileInputNode

## Recommended Solution

Standardize all nodes to use **Pattern A** (wrapper-level styling) with:

1. **Consistent header structure:**
   - Collapse button on the left
   - Editable label in the center
   - Delete button on the right
   - Consistent padding: `px-4 py-2`

2. **Unified CSS approach:**
   - Use glassmorphism.css classes where possible
   - Create node-specific CSS only for unique features
   - Minimize inline styles

3. **Standardized props:**
   ```tsx
   <ResizableNodeWrapper
     nodeId={id}
     selected={selected}
     minWidth={380}
     minHeight={contentMinHeight}
     className={`glass-node ${selected ? 'ring-2 ring-blue-500' : ''} ${collapsed ? 'glass-node-collapsed' : ''}`}
     style={{
       minWidth: '380px',
       padding: '0',
       width: data.width || 'auto',
       height: data.height || 'auto',
       display: 'flex',
       flexDirection: 'column'
     }}
     contentMinHeight={contentMinHeight}
     onResize={(width, height, x, y) => {
       if (data.onDataUpdate) {
         data.onDataUpdate(id, { width, height });
       }
     }}
   >
   ```

4. **Consistent header template:**
   ```tsx
   <div className="glass-node-header flex items-center justify-between px-4 py-2">
     <div className="flex items-center gap-2">
       <button onClick={handleToggleCollapse}>▶/▼</button>
       {isEditingLabel ? <input /> : <span>{label}</span>}
     </div>
     <button onClick={handleDelete}>×</button>
   </div>
   ```

## Implementation Priority

1. **High Priority:** MemoryNode (most visible inconsistency)
2. **Medium Priority:** TextInputNode, FileInputNode
3. **Low Priority:** DocxComposerNode, ConditionNode, WebhookNode, VariableNode, VectorStoreNode, OCRNode (already using Pattern A, but need header standardization)

## Testing Checklist

After standardization:
- [ ] All nodes have consistent borders
- [ ] All nodes have consistent border radius
- [ ] All nodes have consistent box shadows
- [ ] All headers have consistent layout
- [ ] All collapse buttons are in the same position
- [ ] All delete buttons are in the same position
- [ ] Padding is consistent across all nodes
- [ ] Selection rings appear correctly on all nodes
- [ ] Collapsed state works consistently
- [ ] Resizing works consistently
