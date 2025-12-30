import type { MemoryEntry } from '../types';

class MemoryService {
  private memories: Map<string, MemoryEntry[]> = new Map();

  addMemory(nodeId: string, content: string, metadata?: any): void {
    const nodeMemories = this.memories.get(nodeId) || [];
    const entry: MemoryEntry = {
      id: `mem_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      content,
      timestamp: Date.now(),
      metadata
    };
    nodeMemories.push(entry);
    this.memories.set(nodeId, nodeMemories);
  }

  getMemories(nodeId: string): MemoryEntry[] {
    return this.memories.get(nodeId) || [];
  }

  getFormattedContext(
    nodeId: string,
    format: 'list' | 'paragraph' | 'json' = 'paragraph',
    maxMemories?: number
  ): string {
    const memories = this.getMemories(nodeId);
    const limitedMemories = maxMemories
      ? memories.slice(-maxMemories)
      : memories;

    switch (format) {
      case 'list':
        return limitedMemories
          .map((m, i) => `${i + 1}. ${m.content}`)
          .join('\n');
      case 'json':
        return JSON.stringify(limitedMemories.map(m => ({
          content: m.content,
          timestamp: m.timestamp
        })), null, 2);
      case 'paragraph':
      default:
        return limitedMemories.map(m => m.content).join('\n\n');
    }
  }

  clearMemories(nodeId: string): void {
    this.memories.set(nodeId, []);
  }

  deleteMemory(nodeId: string, memoryId: string): void {
    const nodeMemories = this.memories.get(nodeId) || [];
    const filtered = nodeMemories.filter(m => m.id !== memoryId);
    this.memories.set(nodeId, filtered);
  }

  setMaxMemories(nodeId: string, maxMemories: number): void {
    const nodeMemories = this.memories.get(nodeId) || [];
    if (nodeMemories.length > maxMemories) {
      const trimmed = nodeMemories.slice(-maxMemories);
      this.memories.set(nodeId, trimmed);
    }
  }
}

export const memoryService = new MemoryService();
