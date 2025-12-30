import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import type { NodeData, FileData } from '../../types';
import ResizableNodeWrapper from './ResizableNodeWrapper';
import '../../styles/glassmorphism.css';

export default function FileInputNode({ data, id, selected }: NodeProps<NodeData>) {
  const [isEditingLabel, setIsEditingLabel] = useState(false);
  const [labelValue, setLabelValue] = useState(data.label || 'File Input');
  const [files, setFiles] = useState<FileData[]>(data.files || []);
  const [isDragging, setIsDragging] = useState(false);
  const [collapsed, setCollapsed] = useState(data.collapsed || false);
  const [contentMinHeight, setContentMinHeight] = useState(100);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const handleToggleCollapse = useCallback(() => {
    const newCollapsed = !collapsed;
    setCollapsed(newCollapsed);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { collapsed: newCollapsed });
    }
  }, [collapsed, id, data]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    processFiles(selectedFiles);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    
    const droppedFiles = Array.from(e.dataTransfer.files);
    processFiles(droppedFiles);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const processFiles = useCallback((fileList: File[]) => {
    const processedFiles: FileData[] = [];
    
    fileList.forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const base64 = e.target?.result as string;
        const fileData: FileData = {
          name: file.name,
          base64: base64.split('base64,')[1],
          mimeType: file.type
        };
        processedFiles.push(fileData);
        
        // Update state when all files are processed
        if (processedFiles.length === fileList.length) {
          const newFiles = [...files, ...processedFiles];
          setFiles(newFiles);
          
          // Update node data
          if (data.onDataUpdate) {
            data.onDataUpdate(id, { 
              files: newFiles,
              // For single file backward compatibility
              value: newFiles.length === 1 ? base64 : undefined,
              mimeType: newFiles.length === 1 ? fileList[0].type : undefined
            });
          }
        }
      };
      reader.readAsDataURL(file);
    });
  }, [files, id, data]);

  const handleDeleteFile = useCallback((index: number) => {
    const newFiles = files.filter((_, i) => i !== index);
    setFiles(newFiles);
    
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { 
        files: newFiles,
        value: newFiles.length === 1 ? `data:${newFiles[0].mimeType};base64,${newFiles[0].base64}` : undefined,
        mimeType: newFiles.length === 1 ? newFiles[0].mimeType : undefined
      });
    }
  }, [files, id, data]);

  const handleDelete = useCallback(() => {
    if (data.onDelete) {
      data.onDelete(id);
    }
  }, [id, data]);

  // Kiszámoljuk a tartalom minimális magasságát
  const calculateContentMinHeight = useCallback(() => {
    if (collapsed) {
      // Ha összecsukva, csak a header magassága (~45px)
      return 45;
    }

    let minHeight = 0;

    // Header: ~45px
    minHeight += 45;

    // Drop Zone: ~120px
    minHeight += 120;

    // File List: ~30px (ha vannak fájlok)
    if (files.length > 0) {
      minHeight += 30;
    }

    // Content padding: 32px (16px * 2)
    minHeight += 32;

    // Border/box-shadow: ~4px
    minHeight += 4;

    return minHeight;
  }, [collapsed, files.length]);

  // Frissítjük a tartalom minimális magasságát, amikor a releváns állapotok változnak
  useEffect(() => {
    setContentMinHeight(calculateContentMinHeight());
  }, [collapsed, files.length, calculateContentMinHeight]);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const getFileIcon = (mimeType: string): string => {
    if (mimeType.startsWith('image/')) return '🖼️';
    if (mimeType === 'application/pdf') return '📄';
    if (mimeType.startsWith('text/')) return '📝';
    return '📎';
  };

  return (
    <ResizableNodeWrapper
      nodeId={id}
      selected={selected}
      minWidth={320}
      minHeight={contentMinHeight}
      className={`glass-node ${selected ? 'ring-2 ring-blue-500' : ''} ${collapsed ? 'glass-node-collapsed' : ''}`}
      style={{
        minWidth: '320px',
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
      {/* Header */}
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
              {data.label || 'File Input'}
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

      {/* Content */}
      {!collapsed && (
        <div className="glass-node-content p-4">
          {/* Drop Zone */}
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
              isDragging 
                ? 'border-blue-500 bg-blue-500/10' 
                : 'border-gray-600 hover:border-gray-500'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFileSelect}
              className="hidden"
              accept="image/*,.pdf,.txt,.md,.html,.json"
            />
            <div className="text-gray-400 text-sm">
              <p className="mb-2">Drop files here or click to upload</p>
              <p className="text-xs text-gray-500">
                Supports: Images, PDF, Text, HTML, JSON
              </p>
            </div>
          </div>

          {/* File List */}
          {files.length > 0 && (
            <div className="mt-4 space-y-2 max-h-48 overflow-y-auto">
              {files.map((file, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between glass-node-content rounded px-3 py-2"
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <span className="text-lg">{getFileIcon(file.mimeType)}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-200 truncate">{file.name}</p>
                      <p className="text-xs text-gray-500">
                        {file.mimeType}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteFile(index);
                    }}
                    className="text-gray-400 hover:text-red-500 transition-colors ml-2"
                    title="Remove file"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Output Handle */}
      <Handle
        type="source"
        position={Position.Right}
        className="glass-handle"
      />
    </ResizableNodeWrapper>
  );
}
