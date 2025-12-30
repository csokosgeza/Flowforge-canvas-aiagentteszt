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

/**
 * Filter headings by depth
 */
export function filterHeadingsByDepth(headings: Heading[], maxDepth: number): Heading[] {
  return headings.filter(heading => heading.level <= maxDepth);
}
