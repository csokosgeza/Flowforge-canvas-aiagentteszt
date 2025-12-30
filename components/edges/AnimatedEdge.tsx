import React, { memo, useCallback, useEffect, useState } from 'react';
import { EdgeProps, useReactFlow } from 'reactflow';
import { motion } from 'framer-motion';

export interface AnimatedEdgeData {
  animated?: boolean;
  color?: string;
  particleCount?: number;
}

export default memo(function AnimatedEdge({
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
  selected,
}: EdgeProps<AnimatedEdgeData>) {
  const { deleteElements } = useReactFlow();
  const [isAnimating, setIsAnimating] = useState(false);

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

  // Use different color when selected
  const edgeColor = selected ? '#f59e0b' : (data?.color || '#3b82f6');

  // Trigger animation when data changes or explicitly requested
  useEffect(() => {
    if (data?.animated) {
      setIsAnimating(true);
      const timer = setTimeout(() => setIsAnimating(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [data?.animated]);

  // Calculate path length for animations
  const pathLength = calculatePathLength(edgePath);

  // Generate particle positions along the path
  const particles = data?.particleCount || 3;
  const particlePositions = Array.from({ length: particles }, (_, i) => i / particles);

  return (
    <>
      {/* Base edge path */}
      <path
        id={id}
        style={{
          ...style,
          stroke: edgeColor,
          strokeWidth: selected ? 3 : 2,
          fill: 'none',
          filter: selected ? 'drop-shadow(0 0 4px rgba(245, 158, 11, 0.6))' : undefined,
        }}
        className="react-flow__edge-path"
        d={edgePath}
      />

      {/* Animated particles along the edge */}
      {isAnimating && particlePositions.map((position, index) => (
        <motion.circle
          key={`particle-${index}`}
          r={4}
          fill={edgeColor}
          initial={{ opacity: 0 }}
          animate={{
            offsetDistance: ['0%', '100%'],
            opacity: [0, 1, 1, 0],
          }}
          transition={{
            duration: 1.5,
            delay: index * 0.3,
            ease: 'easeInOut',
            repeat: 0,
          }}
          style={{
            offsetPath: `path('${edgePath}')`,
          }}
        />
      ))}

      {/* Glow effect when animating */}
      {isAnimating && (
        <motion.path
          d={edgePath}
          style={{
            stroke: edgeColor,
            strokeWidth: 4,
            fill: 'none',
            opacity: 0.3,
            filter: 'blur(4px)',
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0.3, 0.5, 0.3] }}
          transition={{
            duration: 1.5,
            repeat: 1,
          }}
        />
      )}

      {/* Delete button */}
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
          className="bg-red-500/80 hover:bg-red-600/80 backdrop-blur-sm text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold shadow-lg transition-all hover:scale-110"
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

// Calculate approximate path length for animations
function calculatePathLength(path: string): number {
  // This is a simplified calculation
  // For more accurate results, use SVGPathElement.getTotalLength()
  const matches = path.match(/[\d.]+/g);
  if (!matches) return 0;
  
  const numbers = matches.map(Number);
  if (numbers.length < 4) return 0;
  
  // Calculate straight-line distance as approximation
  const dx = numbers[numbers.length - 2] - numbers[0];
  const dy = numbers[numbers.length - 1] - numbers[1];
  return Math.sqrt(dx * dx + dy * dy);
}

// Utility function to trigger edge animation
export function animateEdge(edgeId: string, color?: string) {
  return {
    type: 'ANIMATE_EDGE',
    payload: { edgeId, color },
  };
}

// Utility function to trigger all edges from a node
export function animateEdgesFromNode(nodeId: string, color?: string) {
  return {
    type: 'ANIMATE_EDGES_FROM_NODE',
    payload: { nodeId, color },
  };
}
