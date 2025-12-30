import React, { useEffect, useRef } from 'react';
import type { ContextMenuState } from '../types';

interface ContextMenuProps {
  state: ContextMenuState;
  onClose: () => void;
  onSelectAll: () => void;
  onDeleteSelected: () => void;
  onAutoLayout: () => void;
}

export default function ContextMenu({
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
