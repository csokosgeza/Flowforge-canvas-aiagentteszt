# Node Standardization Implementation Plan

## Overview

This plan standardizes the visual appearance and structure of all nodes in the NeuroFlow application to ensure consistency across the UI.

## Target Nodes

### Priority 1: High Impact (Nested div pattern - needs restructuring)
1. **MemoryNode** - Currently uses nested div pattern
2. **TextInputNode** - Currently uses nested div pattern
3. **FileInputNode** - Currently uses nested div pattern

### Priority 2: Medium Impact (Header standardization needed)
4. **DocxComposerNode** - Wrapper-level styling, but needs header update
5. **ConditionNode** - Wrapper-level styling, but needs header update
6. **WebhookNode** - Wrapper-level styling, but needs header update
7. **VariableNode** - Wrapper-level styling, but needs header update
8. **VectorStoreNode** - Wrapper-level styling, but needs header update
9. **OCRNode** - Wrapper-level styling, but needs header update

## Standardization Template

### 1. ResizableNodeWrapper Structure

All nodes should follow this exact structure:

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

### 2. Standard Header Structure

All nodes should use this header template:

```tsx
<div className="glass-node-header flex items-center justify-between px-4 py-2">
  <div className="flex items-center gap-2">
    <button
      onClick={handleToggleCollapse}
      className="text-gray-400 hover:text-white transition-colors text-sm"
      title={collapsed ? 'Expand' : 'Collapse'}
    >
      {collapsed ? '▶' : '▼'}
    </button>
    {isEditingLabel ? (
      <input
        type="text"
        value={labelValue}
        onChange={handleLabelChange}
        onBlur={handleLabelBlur}
        onKeyDown={handleLabelKeyDown}
        className="bg-transparent text-white font-semibold text-sm outline-none w-full"
        autoFocus
      />
    ) : (
      <span
        className="text-white font-semibold text-sm cursor-pointer hover:text-blue-400"
        onClick={() => setIsEditingLabel(true)}
      >
        {data.label || 'Node Label'}
      </span>
    )}
  </div>
  <button
    onClick={handleDelete}
    className="text-gray-400 hover:text-red-500 transition-colors ml-2 text-lg font-bold"
    title="Delete node"
  >
    ×
  </button>
</div>
```

### 3. Standard Content Structure

```tsx
{!collapsed && (
  <div className="glass-node-content p-4">
    {/* Node-specific content here */}
  </div>
)}
```

### 4. Standard Handle Placement

```tsx
<Handle
  type="target"
  position={Position.Left}
  className="glass-handle"
/>
<Handle
  type="source"
  position={Position.Right}
  className="glass-handle"
/>
```

## Implementation Steps

### Phase 1: MemoryNode Restructuring

**Current Issues:**
- Uses nested div pattern
- Header has collapse button on right
- Missing `onResize` prop in ResizableNodeWrapper
- Missing `contentMinHeight` prop in ResizableNodeWrapper

**Changes Required:**
1. Remove nested `<div>` wrapper
2. Move `className` and `style` from nested div to ResizableNodeWrapper
3. Restructure header to match standard template
4. Add `onResize` prop to ResizableNodeWrapper
5. Add `contentMinHeight` prop to ResizableNodeWrapper
6. Update header to have collapse button on left
7. Make label editable (optional, but recommended for consistency)

### Phase 2: TextInputNode Restructuring

**Current Issues:**
- Uses nested div pattern
- Header has collapse button on right
- Missing `onResize` prop in ResizableNodeWrapper
- Missing `contentMinHeight` prop in ResizableNodeWrapper

**Changes Required:**
1. Remove nested `<div>` wrapper
2. Move `className` and `style` from nested div to ResizableNodeWrapper
3. Restructure header to match standard template
4. Add `onResize` prop to ResizableNodeWrapper
5. Add `contentMinHeight` prop to ResizableNodeWrapper
6. Update header to have collapse button on left

### Phase 3: FileInputNode Restructuring

**Current Issues:**
- Uses nested div pattern
- Header has collapse button on right
- Missing `onResize` prop in ResizableNodeWrapper
- Missing `contentMinHeight` prop in ResizableNodeWrapper

**Changes Required:**
1. Remove nested `<div>` wrapper
2. Move `className` and `style` from nested div to ResizableNodeWrapper
3. Restructure header to match standard template
4. Add `onResize` prop to ResizableNodeWrapper
5. Add `contentMinHeight` prop to ResizableNodeWrapper
6. Update header to have collapse button on left

### Phase 4: DocxComposerNode Header Update

**Current Issues:**
- Header structure is already correct, but verify consistency

**Changes Required:**
1. Verify header matches standard template
2. Ensure padding is `px-4 py-2`
3. Ensure collapse button is on left

### Phase 5: ConditionNode Header Update

**Current Issues:**
- Header has collapse button on left (correct)
- Label is not editable (uses emoji + text)

**Changes Required:**
1. Consider making label editable for consistency
2. Verify header matches standard template
3. Ensure padding is `px-4 py-2`

### Phase 6: WebhookNode Header Update

**Current Issues:**
- Header has collapse button on left (correct)
- Label is not editable (uses emoji + text)

**Changes Required:**
1. Consider making label editable for consistency
2. Verify header matches standard template
3. Ensure padding is `px-4 py-2`

### Phase 7: VariableNode Header Update

**Current Issues:**
- Header structure is already correct
- Label is editable (correct)

**Changes Required:**
1. Verify header matches standard template
2. Ensure padding is `px-4 py-2`

### Phase 8: VectorStoreNode Header Update

**Current Issues:**
- Header has collapse button on left (correct)
- Label is not editable

**Changes Required:**
1. Consider making label editable for consistency
2. Verify header matches standard template
3. Ensure padding is `px-4 py-2`

### Phase 9: OCRNode Header Update

**Current Issues:**
- Header has collapse button on left (correct)
- Label is not editable

**Changes Required:**
1. Consider making label editable for consistency
2. Verify header matches standard template
3. Ensure padding is `px-4 py-2`

## Detailed Changes for Each Node

### MemoryNode Changes

**Before:**
```tsx
<ResizableNodeWrapper
  nodeId={id}
  selected={selected}
  minWidth={380}
  minHeight={100}
  contentMinHeight={contentMinHeight}
  onDataUpdate={data.onDataUpdate}
>
  <div
    className={`glass-node ${selected ? 'ring-2 ring-blue-500' : ''} ${collapsed ? 'glass-node-collapsed' : ''}`}
    style={{
      minWidth: '380px',
      padding: '0',
      width: data.width || 'auto',
      height: data.height || 'auto',
      display: 'flex',
      flexDirection: 'column'
    }}
  >
  {/* Header and content */}
  </div>
</ResizableNodeWrapper>
```

**After:**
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
{/* Header and content directly */}
</ResizableNodeWrapper>
```

**Header Changes:**
```tsx
// Before
<div className="glass-node-header relative">
  <div className="flex items-center gap-2">
    <button onClick={handleToggleCollapse}>▶/▼</button>
    <span>Memory (Context)</span>
  </div>
  <button onClick={handleDelete}>×</button>
</div>

// After
<div className="glass-node-header flex items-center justify-between px-4 py-2">
  <div className="flex items-center gap-2">
    <button
      onClick={handleToggleCollapse}
      className="text-gray-400 hover:text-white transition-colors text-sm"
      title={collapsed ? 'Expand' : 'Collapse'}
    >
      {collapsed ? '▶' : '▼'}
    </button>
    {isEditingLabel ? (
      <input
        type="text"
        value={labelValue}
        onChange={handleLabelChange}
        onBlur={handleLabelBlur}
        onKeyDown={handleLabelKeyDown}
        className="bg-transparent text-white font-semibold text-sm outline-none w-full"
        autoFocus
      />
    ) : (
      <span
        className="text-white font-semibold text-sm cursor-pointer hover:text-blue-400"
        onClick={() => setIsEditingLabel(true)}
      >
        {data.label || 'Memory (Context)'}
      </span>
    )}
  </div>
  <button
    onClick={handleDelete}
    className="text-gray-400 hover:text-red-500 transition-colors ml-2 text-lg font-bold"
    title="Delete node"
  >
    ×
  </button>
</div>
```

**New State Variables Needed:**
```tsx
const [isEditingLabel, setIsEditingLabel] = useState(false);
const [labelValue, setLabelValue] = useState(data.label || 'Memory (Context)');

const handleLabelChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
  setLabelValue(e.target.value);
}, []);

const handleLabelBlur = useCallback(() => {
  setIsEditingLabel(false);
  if (data.onDataUpdate) {
    data.onDataUpdate(id, { label: labelValue });
  }
}, [id, labelValue, data]);

const handleLabelKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
  if (e.key === 'Enter') {
    handleLabelBlur();
  }
}, [handleLabelBlur]);
```

### TextInputNode Changes

**Before:**
```tsx
<ResizableNodeWrapper
  nodeId={id}
  selected={selected}
  minWidth={300}
  minHeight={150}
  contentMinHeight={contentMinHeight}
  onDataUpdate={data.onDataUpdate}
>
  <div
    className={`glass-node ${selected ? 'ring-2 ring-blue-500' : ''}`}
    style={{
      minWidth: '300px',
      padding: '0',
      width: data.width || 'auto',
      height: data.height || 'auto',
      display: 'flex',
      flexDirection: 'column'
    }}
  >
  {/* Header and content */}
  </div>
</ResizableNodeWrapper>
```

**After:**
```tsx
<ResizableNodeWrapper
  nodeId={id}
  selected={selected}
  minWidth={300}
  minHeight={contentMinHeight}
  className={`glass-node ${selected ? 'ring-2 ring-blue-500' : ''} ${collapsed ? 'glass-node-collapsed' : ''}`}
  style={{
    minWidth: '300px',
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
{/* Header and content directly */}
</ResizableNodeWrapper>
```

**Header Changes:**
```tsx
// Before
<div className="glass-node-header relative">
  {isEditingLabel ? <input /> : <span>{label}</span>}
  <button onClick={handleToggleCollapse}>▶/▼</button>
  <button onClick={handleDelete}>×</button>
</div>

// After
<div className="glass-node-header flex items-center justify-between px-4 py-2">
  <div className="flex items-center gap-2">
    <button
      onClick={handleToggleCollapse}
      className="text-gray-400 hover:text-white transition-colors text-sm"
      title={collapsed ? 'Expand' : 'Collapse'}
    >
      {collapsed ? '▶' : '▼'}
    </button>
    {isEditingLabel ? (
      <input
        type="text"
        value={labelValue}
        onChange={handleLabelChange}
        onBlur={handleLabelBlur}
        onKeyDown={handleLabelKeyDown}
        className="bg-transparent text-white font-semibold text-sm outline-none w-full"
        autoFocus
      />
    ) : (
      <span
        className="text-white font-semibold text-sm cursor-pointer hover:text-blue-400"
        onClick={() => setIsEditingLabel(true)}
      >
        {data.label || 'Text Input'}
      </span>
    )}
  </div>
  <button
    onClick={handleDelete}
    className="text-gray-400 hover:text-red-500 transition-colors ml-2 text-lg font-bold"
    title="Delete node"
  >
    ×
  </button>
</div>
```

### FileInputNode Changes

Similar changes as TextInputNode:
1. Remove nested div
2. Move className and style to ResizableNodeWrapper
3. Add onResize prop
4. Restructure header to match standard template

## Testing Plan

After each node is updated, verify:

1. **Visual Consistency:**
   - [ ] Borders render correctly
   - [ ] Border radius is consistent
   - [ ] Box shadows are consistent
   - [ ] Padding is consistent

2. **Functionality:**
   - [ ] Collapse/expand works
   - [ ] Label editing works (where applicable)
   - [ ] Delete button works
   - [ ] Node resizing works
   - [ ] Selection ring appears correctly

3. **Responsive Behavior:**
   - [ ] Node adapts to content changes
   - [ ] Minimum height is respected
   - [ ] Resizing maintains layout integrity

## Rollback Plan

If issues arise after standardization:
1. Keep original files backed up with `.backup` extension
2. Revert changes node by node if needed
3. Test thoroughly before proceeding to next node

## Estimated Impact

- **Files to modify:** 9 node files
- **Lines of code affected:** ~200-300 lines
- **Visual impact:** High - all nodes will have consistent appearance
- **User experience:** Improved - consistent interaction patterns
