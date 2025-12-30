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
export function replaceMarkdownTables(text: string): { result: string; tables: ParsedTable[] } {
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
