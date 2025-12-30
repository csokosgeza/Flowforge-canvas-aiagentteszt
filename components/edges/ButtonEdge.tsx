import React, { memo, useCallback } from 'react';
import { EdgeProps, useReactFlow } from 'reactflow';

export default memo(function ButtonEdge({
  id,
  source,
  target,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  data,
}: EdgeProps) {
  const { deleteElements } = useReactFlow();

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const handleDelete = useCallback(() => {
    deleteElements({ edges: [{ id }] });
  }, [id, deleteElements]);

  return (
    <>
      <path
        id={id}
        style={style}
        className="react-flow__edge-path"
        d={edgePath}
      />
      <div
        style={{
          position: 'absolute',
          transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
          pointerEvents: 'all',
        }}
        className="nodrag nopan"
      >
        <button
          onClick={handleDelete}
          className="bg-red-500 hover:bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold shadow-lg transition-colors"
          title="Delete edge"
        >
          ×
        </button>
      </div>
    </>
  );
});

// Helper function to calculate bezier path
function getBezierPath({
  sourceX,
  sourceY,
  sourcePosition,
  targetX,
  targetY,
  targetPosition,
}: {
  sourceX: number;
  sourceY: number;
  sourcePosition: any;
  targetX: number;
  targetY: number;
  targetPosition: any;
}): [string, number, number] {
  const [sourceControlX, sourceControlY] = getControlPoint({
    x: sourceX,
    y: sourceY,
    position: sourcePosition,
  });
  const [targetControlX, targetControlY] = getControlPoint({
    x: targetX,
    y: targetY,
    position: targetPosition,
  });

  const d = `M ${sourceX},${sourceY} C ${sourceControlX},${sourceControlY} ${targetControlX},${targetControlY} ${targetX},${targetY}`;

  const labelX = (sourceX + targetX) / 2;
  const labelY = (sourceY + targetY) / 2;

  return [d, labelX, labelY];
}

function getControlPoint({
  x,
  y,
  position,
}: {
  x: number;
  y: number;
  position: any;
}): [number, number] {
  const offset = 50;
  
  switch (position) {
    case 'top':
      return [x, y - offset];
    case 'right':
      return [x + offset, y];
    case 'bottom':
      return [x, y + offset];
    case 'left':
      return [x - offset, y];
    default:
      return [x, y];
  }
}
