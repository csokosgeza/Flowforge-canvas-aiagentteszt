# Fix FileInputNode TypeScript Error

## Problem Summary

The TypeScript compiler reports an error in `components/nodes/FileInputNode.tsx:18-20`:

```
Property 'onDataUpdate' does not exist on type 'NodeData'. (2339)
```

## Root Cause Analysis

The `NodeData` interface in `types.ts` does not include the callback properties (`onDataUpdate` and `onDelete`) that are being used by node components. These callbacks are dynamically added to node data by the `decorateNode` function in `App.tsx`, but the TypeScript interface doesn't declare them.

### Evidence

1. **FileInputNode.tsx** (lines 18-20, 71-78, 89-95):
   - Uses `data.onDataUpdate` to update node data
   - Uses `data.onDelete` to delete nodes

2. **TextInputNode.tsx** (lines 16-18, 32-34, 39-41):
   - Uses `data.onDataUpdate` to update label and text values
   - Uses `data.onDelete` to delete nodes

3. **UniversalAINode.tsx** (lines 69-71, 102-104, 114-119, 178-180, 195-197, 219-221, 239-241, 259-261, 325-327, 347-349):
   - Uses `data.onDataUpdate` extensively for state updates
   - Uses `data.onDelete` to delete nodes

4. **App.tsx** (lines 57-77):
   - The `decorateNode` function dynamically adds `onDataUpdate` and `onDelete` callbacks to node data

5. **types.ts** (lines 3-29):
   - The `NodeData` interface is missing the callback properties

## Additional Issues Identified

### 1. Type Safety for Callbacks
The callbacks are defined as separate types in `types.ts` (lines 80-81):
```typescript
export type OnDataUpdate = (nodeId: string, data: Partial<NodeData>) => void;
export type OnDelete = (nodeId: string) => void;
```

These types exist but are not integrated into the `NodeData` interface.

### 2. Inconsistent Type Usage
The callbacks are added dynamically at runtime but not declared in the type system, leading to:
- TypeScript errors
- Loss of type safety
- Poor developer experience (no autocomplete, no type checking)

## Solution

Add the callback properties to the `NodeData` interface in `types.ts`:

```typescript
export interface NodeData {
  // Basic node properties
  label?: string;
  value?: string;
  mimeType?: string;
  
  // Multi-file support
  files?: FileData[];
  
  // AI and processor properties
  prompt?: string;
  nodeType?: string;
  
  // Image generation
  aspectRatio?: AspectRatio;
  
  // Web search
  useSearch?: boolean;
  sources?: Source[];
  
  // Auto-run
  syncEnabled?: boolean;
  
  // State
  loading?: boolean;
  error?: string;
  
  // Callbacks (added dynamically by App.tsx)
  onDataUpdate?: (nodeId: string, data: Partial<NodeData>) => void;
  onDelete?: (nodeId: string) => void;
}
```

## Benefits of This Fix

1. **Resolves TypeScript Error**: Eliminates the compilation error in FileInputNode.tsx
2. **Type Safety**: Provides proper type checking for callback usage
3. **Developer Experience**: Enables autocomplete and IDE support for callbacks
4. **Consistency**: Aligns the type definition with runtime behavior
5. **Maintainability**: Makes the codebase more maintainable and self-documenting

## Implementation Steps

1. Open `types.ts`
2. Add the two callback properties to the `NodeData` interface:
   - `onDataUpdate?: (nodeId: string, data: Partial<NodeData>) => void;`
   - `onDelete?: (nodeId: string) => void;`
3. Verify the fix resolves all TypeScript errors in node components

## Files to Modify

- `types.ts` - Add callback properties to `NodeData` interface

## Verification

After implementing the fix, verify that:
- TypeScript compilation succeeds without errors
- All node components (FileInputNode, TextInputNode, UniversalAINode) compile successfully
- The application runs without runtime errors
- Node data updates and deletions work as expected
