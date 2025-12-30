import { Voy as VoyClient } from 'voy-search';
import { OpenAIEmbeddings } from '@langchain/openai';
import { secureStorageService } from './secureStorageService';
import type { StoredDocument, SearchResult } from '../types';

class VectorStoreService {
  private voyClient: VoyClient | null = null;
  private embeddings: OpenAIEmbeddings | null = null;
  private documents: Map<string, StoredDocument> = new Map();
  private initialized = false;

  async initialize() {
    if (this.initialized) return;

    try {
      // Initialize Voy client
      this.voyClient = new VoyClient();

      // Initialize OpenAI embeddings
      const apiKey = secureStorageService.getAPIKey('openai');
      if (!apiKey) {
        throw new Error('OpenAI API key not found. Please set it in API Key Manager.');
      }

      this.embeddings = new OpenAIEmbeddings({
        openAIApiKey: apiKey,
        modelName: 'text-embedding-3-small'
      });

      this.initialized = true;
    } catch (error) {
      console.error('Failed to initialize VectorStoreService:', error);
      throw error;
    }
  }

  async addDocument(content: string, metadata?: any): Promise<string> {
    if (!this.voyClient || !this.embeddings) {
      await this.initialize();
    }

    const id = `doc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const document: StoredDocument = {
      id,
      content,
      metadata: {
        ...metadata,
        timestamp: Date.now()
      }
    };

    // Generate embedding
    const embedding = await this.embeddings!.embedQuery(content);

    // Add to Voy store using the correct API
    this.voyClient!.add({
      embeddings: [{
        id,
        title: content.substring(0, 100), // Use first 100 chars as title
        url: id, // Use id as URL
        embeddings: embedding
      }]
    });

    // Store document metadata
    this.documents.set(id, document);

    return id;
  }

  async addDocuments(documents: Array<{ content: string; metadata?: any }>): Promise<string[]> {
    const ids: string[] = [];
    for (const doc of documents) {
      const id = await this.addDocument(doc.content, doc.metadata);
      ids.push(id);
    }
    return ids;
  }

  async search(query: string, topK: number = 3): Promise<SearchResult[]> {
    if (!this.voyClient || !this.embeddings) {
      await this.initialize();
    }

    // Generate query embedding
    const queryEmbedding = await this.embeddings!.embedQuery(query);

    // Convert to Float32Array for Voy API
    const float32Array = new Float32Array(queryEmbedding);

    // Perform similarity search
    const searchResult = this.voyClient!.search(float32Array, topK);

    // Map results to SearchResult format
    // Voy returns { neighbors: Array<{ id, title, url }> }
    return searchResult.neighbors.map((neighbor) => {
      const doc = this.documents.get(neighbor.id);
      if (!doc) {
        return {
          content: '',
          score: 0
        };
      }
      return {
        content: doc.content,
        score: 1, // Voy doesn't return scores, default to 1
        metadata: doc.metadata
      };
    }).filter((r: SearchResult) => r.content.length > 0);
  }

  async deleteDocument(id: string): Promise<void> {
    this.documents.delete(id);
    // Note: Voy doesn't support deletion in current version
    // You would need to rebuild index
  }

  async clearAll(): Promise<void> {
    this.documents.clear();
    this.voyClient!.clear();
  }

  getDocumentCount(): number {
    return this.documents.size;
  }

  getDocuments(): StoredDocument[] {
    return Array.from(this.documents.values());
  }
}

export const vectorStoreService = new VectorStoreService();
