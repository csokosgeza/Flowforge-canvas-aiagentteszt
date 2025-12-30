# Module 5: Multi-Modal Enhancements Implementation Guide

## Overview
This guide provides step-by-step instructions for implementing table generation and automatic table of contents (TOC) in the DocxComposerNode.

## Prerequisites
- Completed Module 1 (Glassmorphism UI)
- Completed Module 3 (Advanced Variable Injection)
- Understanding of markdown syntax
- Knowledge of DOCX library API

---

## Part 1: Markdown Table Parsing

### Step 1: Create Table Parser Utility
Create `utils/tableParser.ts`:

```typescript
/**
 * Parse markdown tables from text
 * Supports standard markdown table syntax:
 * | Header 1 | Header 2 |
 * |----------|----------|
 * | Cell 1   | Cell 2   |
 */
export interface ParsedTable {
  headers: string[];
  rows: string[][];
  startIndex: number;
  endIndex: number;
}

export function parseMarkdownTables(text: string): ParsedTable[] {
  const tables: ParsedTable[] = [];
  const lines = text.split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();

    // Check if line starts and ends with pipe (table row)
    if (line.startsWith('|') && line.endsWith('|')) {
      const table = parseTable(lines, i);
      if (table) {
        tables.push(table);
        i = table.endIndex + 1;
        continue;
      }
    }

    i++;
  }

  return tables;
}

function parseTable(lines: string[], startIndex: number): ParsedTable | null {
  const tableLines: string[] = [];
  let i = startIndex;

  // Collect table lines
  while (i < lines.length) {
    const line = lines[i].trim();
    
    // Stop if not a table row
    if (!line.startsWith('|') || !line.endsWith('|')) {
      break;
    }

    tableLines.push(line);
    i++;
  }

  // Must have at least 3 lines (header, separator, data)
  if (tableLines.length < 3) {
    return null;
  }

  // Parse header row
  const headers = parseTableRow(tableLines[0]);

  // Skip separator row (index 1)
  // Parse data rows
  const rows = tableLines.slice(2).map(line => parseTableRow(line));

  return {
    headers,
    rows,
    startIndex,
    endIndex: startIndex + tableLines.length - 1
  };
}

function parseTableRow(line: string): string[] {
  // Remove leading and trailing pipes
  const content = line.substring(1, line.length - 1);
  
  // Split by pipe, handling escaped pipes
  const cells: string[] = [];
  let currentCell = '';
  let inEscape = false;

  for (const char of content) {
    if (char === '\\' && !inEscape) {
      inEscape = true;
    } else if (char === '|' && !inEscape) {
      cells.push(currentCell.trim());
      currentCell = '';
    } else {
      currentCell += char;
      inEscape = false;
    }
  }

  cells.push(currentCell.trim());
  return cells;
}

/**
 * Replace markdown tables with special markers
 */
export function replaceMarkdownTables(text: string): string {
  const tables = parseMarkdownTables(text);
  let result = text;

  // Replace tables from end to start to preserve indices
  for (let i = tables.length - 1; i >= 0; i--) {
    const table = tables[i];
    const marker = `[[TABLE:${i}]]`;
    const before = result.substring(0, table.startIndex);
    const after = result.substring(table.endIndex + 1);
    result = before + marker + after;
  }

  return { result, tables };
}

/**
 * Generate markdown table from data
 */
export function generateMarkdownTable(headers: string[], rows: string[][]): string {
  if (headers.length === 0 || rows.length === 0) {
    return '';
  }

  // Calculate column widths
  const colWidths = headers.map((_, colIndex) => {
    let maxWidth = headers[colIndex].length;
    rows.forEach(row => {
      if (row[colIndex]) {
        maxWidth = Math.max(maxWidth, row[colIndex].length);
      }
    });
    return maxWidth;
  });

  // Generate separator row
  const separator = colWidths.map(width => '-'.repeat(width)).join('|');

  // Generate table
  const headerRow = '|' + headers.map((h, i) => ` ${h.padEnd(colWidths[i])} `).join('|') + '|';
  const dataRows = rows.map(row => 
    '|' + row.map((cell, i) => ` ${(cell || '').padEnd(colWidths[i])} `).join('|') + '|'
  );

  return [headerRow, separator, ...dataRows].join('\n');
}
```

---

## Part 2: Table of Contents Generation

### Step 1: Create TOC Generator Utility
Create `utils/tocGenerator.ts`:

```typescript
/**
 * Extract headings from markdown text
 */
export interface Heading {
  level: number;  // 1-6
  text: string;
  index: number;  // Line index in original text
  id: string;    // ID for anchor links
}

export function extractHeadings(text: string): Heading[] {
  const headings: Heading[] = [];
  const lines = text.split('\n');

  lines.forEach((line, index) => {
    const match = line.match(/^(#{1,6})\s+(.+)$/);
    if (match) {
      const level = match[1].length;
      const text = match[2].trim();
      const id = generateHeadingId(text);
      
      headings.push({
        level,
        text,
        index,
        id
      });
    }
  });

  return headings;
}

/**
 * Generate unique ID for heading
 */
function generateHeadingId(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')  // Remove special chars
    .replace(/\s+/g, '-')       // Replace spaces with hyphens
    .replace(/-+/g, '-')       // Replace multiple hyphens
    .trim();
}

/**
 * Generate table of contents as markdown
 */
export function generateTOCMarkdown(headings: Heading[]): string {
  if (headings.length === 0) {
    return '';
  }

  const lines: string[] = [];
  
  headings.forEach(heading => {
    const indent = '  '.repeat(heading.level - 1);
    const link = `#${heading.id}`;
    lines.push(`${indent}- [${heading.text}](${link})`);
  });

  return lines.join('\n');
}

/**
 * Generate table of contents as HTML
 */
export function generateTOCHTML(headings: Heading[]): string {
  if (headings.length === 0) {
    return '';
  }

  const items = headings.map(heading => {
    const indent = heading.level - 1;
    const padding = indent * 20;
    return `<li style="padding-left: ${padding}px;">
      <a href="#${heading.id}">${heading.text}</a>
    </li>`;
  });

  return `<ul class="table-of-contents">${items.join('')}</ul>`;
}

/**
 * Insert TOC into markdown text
 * Inserts after first heading or at the beginning
 */
export function insertTOC(text: string, headings: Heading[]): string {
  if (headings.length === 0) {
    return text;
  }

  const tocMarkdown = generateTOCMarkdown(headings);
  const tocSection = `\n## Table of Contents\n\n${tocMarkdown}\n\n`;

  const lines = text.split('\n');
  
  // Find first heading
  const firstHeadingIndex = lines.findIndex(line => line.startsWith('#'));
  
  if (firstHeadingIndex === -1) {
    // Insert at the beginning
    return tocSection + text;
  }

  // Insert after first heading
  const before = lines.slice(0, firstHeadingIndex + 1);
  const after = lines.slice(firstHeadingIndex + 1);
  
  return [...before, '', ...tocSection.split('\n'), '', ...after].join('\n');
}
```

---

## Part 3: Enhanced DocxComposerNode

### Step 1: Update DocxComposerNode with Table Support
Modify `components/nodes/DocxComposerNode.tsx`:

```typescript
import React, { useState, useCallback, useMemo, useRef } from 'react';
import { Handle, Position, NodeProps, useReactFlow, useEdges } from 'reactflow';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, ImageRun, AlignmentType, Table, TableRow, TableCell, WidthType, BorderStyle } from 'docx';
import saveAs from 'file-saver';
import { motion } from 'framer-motion';
import type { NodeData, FileData, VariableMap } from '../../types';
import { parseMarkdownTables, replaceMarkdownTables } from '../../utils/tableParser';
import { extractHeadings, insertTOC } from '../../utils/tocGenerator';
import '../../styles/glassmorphism.css';

export default function DocxComposerNode({ data, id, selected }: NodeProps<NodeData>) {
  const [isEditingLabel, setIsEditingLabel] = useState(false);
  const [labelValue, setLabelValue] = useState(data.label || 'DOCX Composer');
  const [prompt, setPrompt] = useState(data.prompt || '');
  const [syncEnabled, setSyncEnabled] = useState(data.syncEnabled || false);
  const [loading, setLoading] = useState(data.loading || false);
  const [error, setError] = useState(data.error || '');
  const [includeTOC, setIncludeTOC] = useState(true);
  const [tocDepth, setTocDepth] = useState(3);
  const [previewMode, setPreviewMode] = useState<'markdown' | 'rendered'>('markdown');
  const promptRef = useRef<HTMLTextAreaElement>(null);

  const { getNodes } = useReactFlow();
  const edges = useEdges();

  // Resolve variables from connected nodes
  const variables = useMemo<VariableMap>(() => {
    const incomingEdges = edges.filter(e => e.target === id);
    const vars: VariableMap = {};
    
    incomingEdges.forEach(edge => {
      const sourceNode = getNodes().find(n => n.id === edge.source);
      if (sourceNode && sourceNode.data.label) {
        const label = sourceNode.data.label;
        if (sourceNode.data.files && sourceNode.data.files.length > 0) {
          vars[label] = sourceNode.data.files;
        } else if (sourceNode.data.value) {
          vars[label] = sourceNode.data.value;
        }
      }
    });
    
    return vars;
  }, [id, edges, getNodes]);

  // Insert variable into prompt
  const handleInsertVariable = useCallback((label: string) => {
    if (promptRef.current) {
      const textarea = promptRef.current;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const text = prompt;
      const variable = `{{${label}}}`;
      
      const newPrompt = text.substring(0, start) + variable + text.substring(end);
      setPrompt(newPrompt);
      
      if (data.onDataUpdate) {
        data.onDataUpdate(id, { prompt: newPrompt });
      }
      
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start + variable.length, start + variable.length);
      }, 0);
    }
  }, [prompt, id, data]);

  // Collect content from variables
  const collectContent = useCallback(() => {
    const content = {
      text: '',
      images: [] as FileData[],
      pdfs: [] as FileData[]
    };

    Object.entries(variables).forEach(([label, value]) => {
      if (typeof value === 'string') {
        if (value.startsWith('data:image/')) {
          const matches = value.match(/^data:([^;]+);base64,(.+)$/);
          if (matches) {
            content.images.push({
              name: `${label}.png`,
              base64: matches[2],
              mimeType: matches[1]
            });
          }
        } else if (value.startsWith('data:application/pdf')) {
          const matches = value.match(/^data:([^;]+);base64,(.+)$/);
          if (matches) {
            content.pdfs.push({
              name: `${label}.pdf`,
              base64: matches[2],
              mimeType: matches[1]
            });
          }
        } else {
          content.text += `\n\n## ${label}\n\n${value}`;
        }
      } else if (Array.isArray(value)) {
        value.forEach(file => {
          if (file.mimeType.startsWith('image/')) {
            content.images.push(file);
          } else if (file.mimeType === 'application/pdf') {
            content.pdfs.push(file);
          } else {
            content.text += `\n\n## ${file.name}\n\n[File: ${file.name}]`;
          }
        });
      }
    });

    return content;
  }, [variables]);

  // Create DOCX table from parsed table data
  const createDocxTable = (table: { headers: string[]; rows: string[][] }) => {
    const { headers, rows } = table;

    return new Table({
      rows: [
        // Header row
        new TableRow({
          children: headers.map(header =>
            new TableCell({
              children: [
                new Paragraph({
                  children: [new TextRun({ text: header, bold: true })]
                })
              ],
              shading: { fill: '4F81BD' },
              width: { size: 2000, type: WidthType.DXA }
            })
          ),
          tableHeader: true
        }),
        // Data rows
        ...rows.map(row =>
          new TableRow({
            children: row.map(cell =>
              new TableCell({
                children: [
                  new Paragraph({
                    children: [new TextRun(cell || '')]
                  })
                ]
              })
            )
          )
        )
      )
      ],
      width: {
        size: 100,
        type: WidthType.PERCENTAGE
      }
    });
  };

  // Process markdown content with tables and TOC
  const processContent = (text: string) => {
    // Replace markdown tables with special markers
    const { result: textWithMarkers, tables } = replaceMarkdownTables(text);
    
    // Insert TOC if enabled
    const headings = extractHeadings(textWithMarkers);
    const textWithTOC = includeTOC ? insertTOC(textWithMarkers, headings) : textWithMarkers;
    
    return { text: textWithTOC, tables, headings };
  };

  // Create DOCX paragraphs from processed text
  const createParagraphsFromText = (text: string, tables: any[]) => {
    const paragraphs: any[] = [];
    const lines = text.split('\n');
    let tableIndex = 0;

    lines.forEach(line => {
      const trimmed = line.trim();

      // Check for table marker
      const tableMatch = trimmed.match(/^\[\[TABLE:(\d+)\]\]$/);
      if (tableMatch) {
        const index = parseInt(tableMatch[1]);
        if (tables[index]) {
          paragraphs.push(createDocxTable(tables[index]));
          tableIndex++;
        }
        return;
      }

      // Skip empty lines
      if (!trimmed) {
        paragraphs.push(new Paragraph({ text: '' }));
        return;
      }

      // Check for headings
      const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const text = headingMatch[2].trim();
        
        const headingLevel = level === 1 ? HeadingLevel.HEADING_1 :
                           level === 2 ? HeadingLevel.HEADING_2 :
                           level === 3 ? HeadingLevel.HEADING_3 :
                           level === 4 ? HeadingLevel.HEADING_4 :
                           level === 5 ? HeadingLevel.HEADING_5 :
                           HeadingLevel.HEADING_6;
        
        paragraphs.push(new Paragraph({
          text: text,
          heading: headingLevel,
          spacing: { before: 200, after: 100 }
        }));
        return;
      }

      // Regular text
      paragraphs.push(new Paragraph({
        children: [new TextRun(trimmed)],
        spacing: { line: 360 }
      }));
    });

    return paragraphs;
  };

  // Handle RUN & DOWNLOAD
  const handleRun = useCallback(async () => {
    setLoading(true);
    setError('');

    if (data.onDataUpdate) {
      data.onDataUpdate(id, { loading: true, error: '' });
    }

    try {
      const content = collectContent();
      
      // Process content with tables and TOC
      const processed = processContent(content.text);
      
      // Create DOCX document
      const doc = new Document({
        sections: [{
          properties: {},
          children: [
            // Title
            new Paragraph({
              text: data.label || 'Document',
              heading: HeadingLevel.HEADING_1,
              alignment: AlignmentType.CENTER,
              spacing: { after: 400 }
            }),

            // Instruction/Introduction
            new Paragraph({
              children: [
                new TextRun({
                  text: 'Instruction: ',
                  bold: true
                }),
                new TextRun(prompt)
              ],
              spacing: { after: 400 }
            }),

            // Content with tables and TOC
            ...createParagraphsFromText(processed.text, processed.tables),

            // Images
            ...(content.images.length > 0 ? [
              new Paragraph({
                text: 'Images:',
                heading: HeadingLevel.HEADING_2,
                spacing: { before: 400, after: 200 }
              }),
              ...content.images.map(img =>
                new Paragraph({
                  children: [
                    new TextRun({
                      text: img.name,
                      bold: true
                    }),
                    new ImageRun({
                      data: `data:${img.mimeType};base64,${img.base64}`,
                      transformation: { width: 500, height: 300 },
                      type: 'png'
                    })
                  ],
                  spacing: { after: 400 }
                })
              )
            ] : []),

            // PDFs (as references)
            ...(content.pdfs.length > 0 ? [
              new Paragraph({
                text: 'Attached PDFs:',
                heading: HeadingLevel.HEADING_2,
                spacing: { before: 400, after: 200 }
              }),
              ...content.pdfs.map(pdf =>
                new Paragraph({
                  children: [
                    new TextRun({
                      text: `• ${pdf.name}`,
                      italics: true
                    })
                  ],
                  spacing: { after: 200 }
                })
              )
            ] : [])
          ]
        }]
      });

      // Generate and download
      const blob = await Packer.toBlob(doc);
      saveAs(blob, `document-${Date.now()}.docx`);

      if (data.onDataUpdate) {
        data.onDataUpdate(id, { loading: false });
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      setError(errorMessage);
      if (data.onDataUpdate) {
        data.onDataUpdate(id, { error: errorMessage, loading: false });
      }
    } finally {
      setLoading(false);
    }
  }, [prompt, variables, id, data, collectContent, includeTOC]);

  // Handle label changes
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

  // Handle prompt changes
  const handlePromptChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setPrompt(e.target.value);
  }, []);

  const handlePromptBlur = useCallback(() => {
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { prompt });
    }
  }, [id, prompt, data]);

  // Handle delete
  const handleDelete = useCallback(() => {
    if (data.onDelete) {
      data.onDelete(id);
    }
  }, [id, data]);

  // Get preview content
  const getPreviewContent = () => {
    const processed = processContent(prompt);
    
    if (previewMode === 'markdown') {
      return processed.text;
    }
    
    // Rendered preview (simplified)
    return processed.text
      .replace(/^#{1,6}\s+(.+)$/gm, '<h3>$1</h3>')
      .replace(/\[\[TABLE:\d+\]\]/g, '<div class="table-placeholder">[Table]</div>');
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
      className={`react-flow__node-default glass-node ${selected ? 'selected' : ''}`}
      style={{
        minWidth: '420px',
        maxWidth: '560px',
        padding: '0',
      }}
    >
      {/* Header */}
      <div className="glass-node-header flex items-center justify-between px-4 py-2">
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
            {data.label || 'DOCX Composer'}
          </span>
        )}
        <button
          onClick={handleDelete}
          className="text-gray-400 hover:text-red-500 transition-colors ml-2 text-lg font-bold"
          title="Delete node"
        >
          ×
        </button>
      </div>

      {/* Content */}
      <div className="glass-node-content p-4">
        {/* Auto-run */}
        <div className="flex items-center gap-2 mb-3">
          <input
            type="checkbox"
            id={`auto-run-${id}`}
            checked={syncEnabled}
            onChange={(e) => {
              setSyncEnabled(e.target.checked);
              if (data.onDataUpdate) {
                data.onDataUpdate(id, { syncEnabled: e.target.checked });
              }
            }}
            className="w-4 h-4 rounded"
          />
          <label htmlFor={`auto-run-${id}`} className="text-sm text-gray-300">
            Auto-run
          </label>
        </div>

        {/* TOC Options */}
        <div className="mb-3 p-3 bg-blue-500/10 border border-blue-500/30 rounded">
          <div className="flex items-center gap-2 mb-2">
            <input
              type="checkbox"
              id={`toc-${id}`}
              checked={includeTOC}
              onChange={(e) => setIncludeTOC(e.target.checked)}
              className="w-4 h-4 rounded"
            />
            <label htmlFor={`toc-${id}`} className="text-sm text-gray-300">
              Include Table of Contents
            </label>
          </div>
          
          {includeTOC && (
            <div>
              <label className="text-xs text-gray-400 block mb-1">TOC Depth:</label>
              <select
                value={tocDepth}
                onChange={(e) => setTocDepth(parseInt(e.target.value))}
                className="w-full bg-black/30 text-gray-200 text-sm p-2 rounded border border-white/20 focus:border-blue-500 focus:outline-none"
              >
                <option value={1}>Level 1 (H1 only)</option>
                <option value={2}>Level 2 (H1-H2)</option>
                <option value={3}>Level 3 (H1-H3)</option>
                <option value={4}>Level 4 (H1-H4)</option>
                <option value={5}>Level 5 (H1-H5)</option>
                <option value={6}>Level 6 (H1-H6)</option>
              </select>
            </div>
          )}
        </div>

        {/* Connected Variables */}
        {Object.keys(variables).length > 0 && (
          <div className="mb-3">
            <label className="text-xs text-gray-400 block mb-1">Connected Variables:</label>
            <div className="flex flex-wrap gap-2">
              {Object.keys(variables).map(label => (
                <button
                  key={label}
                  onClick={() => handleInsertVariable(label)}
                  className="bg-blue-500/20 text-blue-400 text-xs px-2 py-1 rounded hover:bg-blue-500/30 transition-colors border border-blue-500/30"
                  title={`Insert {{${label}}}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Instruction */}
        <div className="mb-3">
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs text-gray-400">Instruction (supports Markdown):</label>
            <div className="flex gap-2">
              <button
                onClick={() => setPreviewMode('markdown')}
                className={`text-xs px-2 py-1 rounded ${
                  previewMode === 'markdown'
                    ? 'bg-blue-500/30 text-blue-400'
                    : 'bg-gray-500/20 text-gray-400'
                }`}
              >
                Markdown
              </button>
              <button
                onClick={() => setPreviewMode('rendered')}
                className={`text-xs px-2 py-1 rounded ${
                  previewMode === 'rendered'
                    ? 'bg-blue-500/30 text-blue-400'
                    : 'bg-gray-500/20 text-gray-400'
                }`}
              >
                Preview
              </button>
            </div>
          </div>
          <textarea
            ref={promptRef}
            value={prompt}
            onChange={handlePromptChange}
            onBlur={handlePromptBlur}
            placeholder={`Describe how to compose the document...\n\nSupports:\n- Markdown headings (# H1, ## H2, etc.)\n- Markdown tables (| Header | Header |)\n- Variables ({{variableName}})`}
            className="w-full h-32 bg-black/30 text-gray-200 text-sm p-3 rounded border border-white/20 focus:border-blue-500 focus:outline-none resize-y font-mono"
          />
        </div>

        {/* Quick Examples */}
        <div className="mb-3">
          <label className="text-xs text-gray-400 block mb-1">Quick Examples:</label>
          <div className="flex flex-wrap gap-2">
            {[
              '# Title\n\n## Section 1\n\nContent here...',
              '| Name | Age | City |\n|-------|------|------|\n| John | 25 | NYC |\n| Jane | 30 | LA |',
              '## Table of Contents\n\nContent...'
            ].map((example, index) => (
              <button
                key={index}
                onClick={() => setPrompt(example)}
                className="bg-purple-500/20 text-purple-400 text-xs px-2 py-1 rounded hover:bg-purple-500/30 transition-colors border border-purple-500/30"
              >
                {index === 0 ? '📄 Document' : index === 1 ? '📊 Table' : '📑 TOC'}
              </button>
            ))}
          </div>
        </div>

        {/* Preview */}
        {prompt && (
          <div className="mb-3">
            <label className="text-xs text-gray-400 block mb-1">Preview:</label>
            <div className="bg-black/30 text-gray-300 text-sm p-3 rounded border border-white/20 max-h-48 overflow-y-auto font-mono whitespace-pre-wrap">
              {getPreviewContent()}
            </div>
          </div>
        )}

        {/* RUN & DOWNLOAD Button */}
        <motion.button
          onClick={handleRun}
          disabled={loading || !prompt.trim()}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="w-full bg-green-500/80 text-white py-2 rounded font-semibold text-sm hover:bg-green-600/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors backdrop-blur-sm"
        >
          {loading ? 'Generating...' : 'RUN & DOWNLOAD DOCX'}
        </motion.button>

        {/* Error */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-3 p-2 bg-red-500/20 border border-red-500/50 rounded text-red-400 text-xs backdrop-blur-sm"
          >
            {error}
          </motion.div>
        )}

        {/* Content Summary */}
        {Object.keys(variables).length > 0 && (
          <div className="mt-3 pt-3 border-t border-white/20">
            <label className="text-xs text-gray-400 block mb-2">Content Summary:</label>
            <div className="text-xs text-gray-300 space-y-1">
              {Object.entries(variables).map(([label, value]) => {
                let type = 'text';
                if (typeof value === 'string') {
                  if (value.startsWith('data:image/')) type = 'image';
                  else if (value.startsWith('data:application/pdf')) type = 'pdf';
                } else if (Array.isArray(value)) {
                  type = 'files';
                }
                return (
                  <div key={label} className="flex items-center gap-2">
                    <span className="text-gray-500">•</span>
                    <span>{label}</span>
                    <span className="text-gray-500">({type})</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Handles */}
      <Handle
        type="target"
        position={Position.Left}
        className="glass-handle target"
      />
    </motion.div>
  );
}
```

---

## Testing Checklist

### Table Parsing
- [ ] Markdown tables are parsed correctly
- [ ] Headers are extracted properly
- [ ] Data rows are parsed correctly
- [ ] Table markers are generated
- [ ] Tables with varying column widths work
- [ ] Empty cells are handled
- [ ] Escaped pipes are handled

### TOC Generation
- [ ] Headings are extracted from all levels (H1-H6)
- [ ] Heading IDs are generated correctly
- [ ] TOC markdown is generated properly
- [ ] TOC is inserted at correct position
- [ ] TOC depth filtering works
- [ ] Anchor links are correct

### DOCX Generation
- [ ] Tables are converted to DOCX tables
- [ ] Table headers are bold
- [ ] Table cells have proper formatting
- [ ] Headings are converted to DOCX headings
- [ ] TOC is included when enabled
- [ ] Images are embedded correctly
- [ ] PDFs are referenced correctly
- [ ] Document structure is valid

### UI
- [ ] TOC options display correctly
- [ ] Preview mode switching works
- [ ] Quick examples populate prompt
- [ ] Markdown preview displays correctly
- [ ] Rendered preview shows structure
- [ ] Error messages display correctly

---

## Troubleshooting

### Issue: Tables not being parsed
**Solution**: Ensure markdown table syntax is correct with proper pipe separators and alignment row.

### Issue: TOC not appearing
**Solution**: Check that headings are in markdown format (# H1, ## H2, etc.) and that includeTOC is enabled.

### Issue: DOCX generation fails
**Solution**: Verify that all table data is valid and that no special characters are causing issues. Check browser console for errors.

### Issue: Preview not updating
**Solution**: Ensure prompt changes trigger state updates and that preview mode is correctly set.

---

## Best Practices

1. **Markdown Consistency**: Use consistent markdown syntax throughout the document
2. **Table Structure**: Ensure all rows have the same number of columns
3. **Heading Hierarchy**: Use logical heading levels (H1 for title, H2 for sections, etc.)
4. **TOC Depth**: Limit TOC depth for long documents to avoid clutter
5. **Variable Naming**: Use descriptive variable names for better documentation
6. **Testing**: Test with various markdown structures before deployment

---

## Next Steps

After completing this module:
1. Test table generation extensively
2. Verify TOC works with various heading structures
3. Create example documents with tables
4. Add unit tests for table parser
5. Add unit tests for TOC generator
6. Proceed to Module 6: Multi-LLM Integration
