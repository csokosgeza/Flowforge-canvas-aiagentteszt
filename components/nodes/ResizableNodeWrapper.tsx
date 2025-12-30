import React, { useRef, useEffect, useState } from 'react';
import { NodeResizer } from '@reactflow/node-resizer';
import '@reactflow/node-resizer/dist/style.css';

interface ResizableNodeWrapperProps {
  children: React.ReactNode;
  nodeId: string;
  selected?: boolean;
  lockAspectRatio?: boolean;
  minWidth?: number;
  minHeight?: number;
  onResize?: (width: number, height: number, x: number, y: number) => void;
  onDataUpdate?: (nodeId: string, data: any) => void;
  contentMinHeight?: number;  // A tartalom által igényelt minimális magasság
  className?: string;  // A node osztálya
  style?: React.CSSProperties;  // A node stílusa
}

export default function ResizableNodeWrapper({
  children,
  nodeId,
  selected,
  lockAspectRatio = false,
  minWidth = 150,
  minHeight = 100,
  onResize,
  onDataUpdate,
  contentMinHeight,
  className,
  style
}: ResizableNodeWrapperProps) {
  const [dynamicMinHeight, setDynamicMinHeight] = useState(minHeight);
  const [currentHeight, setCurrentHeight] = useState(minHeight);
  const contentRef = useRef<HTMLDivElement>(null);

  // Dinamikus minimum magasság kalkuláció
  useEffect(() => {
    if (contentMinHeight !== undefined) {
      // A minimum soha nem lehet kisebb, mint a tartalom minimumja
      // De ha a felhasználó már nagyobbra állította, akkor nem emeljük
      const newMinHeight = Math.min(dynamicMinHeight, contentMinHeight);
      setDynamicMinHeight(newMinHeight);
    }
  }, [contentMinHeight]);

  // Frissítjük az aktuális magasságot, amikor a node átméreteződik
  const handleResize = (width: number, height: number, x: number, y: number) => {
    // A magasság nem lehet kisebb, mint a tartalom minimumja
    const adjustedHeight = Math.max(height, contentMinHeight || minHeight);
    setCurrentHeight(adjustedHeight);
    
    // A minimum magasság frissítése: ha csökkentjük, akkor a tartalom minimumjához igazítjuk
    // Ha növeljük, akkor a meglévő minimumot megtartjuk
    if (adjustedHeight < currentHeight) {
      // Csökkentés: a tartalom minimumjához igazítjuk
      setDynamicMinHeight(Math.min(dynamicMinHeight, contentMinHeight || minHeight));
    }
    // Növelésnél nem változtatjuk a minimumot, hogy vissza lehessen öszhúzni

    // Call the parent resize handler if provided
    if (onResize) {
      onResize(width, adjustedHeight, x, y);
    }

    // Update the node data with the new dimensions
    if (onDataUpdate) {
      onDataUpdate(nodeId, { width, height: adjustedHeight });
    }
  };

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
        key={`resizer-${nodeId}-${contentMinHeight || minHeight}`}
        nodeId={nodeId}
        minWidth={minWidth}
        minHeight={contentMinHeight || minHeight}
        isVisible={selected}
        lineClassName="custom-resizer-line"
        handleClassName="custom-resizer-handle nodrag"
        keepAspectRatio={lockAspectRatio}
        onResize={(event, { width, height, x, y }) => {
          handleResize(width, height, x, y);
        }}
      />
      <div
        ref={contentRef}
        style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}
      >
        {children}
      </div>
    </div>
  );
}
