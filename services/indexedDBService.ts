import type { NeuroFlowSession, SessionMetadata } from '../types';

class IndexedDBService {
  private db: IDBDatabase | null = null;
  private readonly DB_NAME = 'NeuroFlowDB';
  private readonly DB_VERSION = 1;
  private readonly STORE_NAME = 'sessions';
  private readonly METADATA_STORE_NAME = 'metadata';

  /**
   * Initialize the IndexedDB database
   */
  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Create sessions store
        if (!db.objectStoreNames.contains(this.STORE_NAME)) {
          const store = db.createObjectStore(this.STORE_NAME, { keyPath: 'id' });
          store.createIndex('timestamp', 'timestamp', { unique: false });
          store.createIndex('name', 'name', { unique: false });
        }

        // Create metadata store
        if (!db.objectStoreNames.contains(this.METADATA_STORE_NAME)) {
          const metaStore = db.createObjectStore(this.METADATA_STORE_NAME, { keyPath: 'id' });
          metaStore.createIndex('timestamp', 'timestamp', { unique: false });
        }
      };
    });
  }

  /**
   * Save current session
   */
  async saveSession(session: NeuroFlowSession): Promise<void> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.STORE_NAME, this.METADATA_STORE_NAME], 'readwrite');
      const sessionStore = transaction.objectStore(this.STORE_NAME);
      const metadataStore = transaction.objectStore(this.METADATA_STORE_NAME);

      // Save session
      const sessionRequest = sessionStore.put(session);

      // Save metadata
      const metadata: SessionMetadata = {
        id: session.id,
        timestamp: session.timestamp,
        name: session.metadata?.name,
        description: session.metadata?.description,
        nodeCount: session.nodes.length,
        edgeCount: session.edges.length
      };
      const metadataRequest = metadataStore.put(metadata);

      sessionRequest.onsuccess = () => {
        metadataRequest.onsuccess = () => resolve();
        metadataRequest.onerror = () => reject(metadataRequest.error);
      };
      sessionRequest.onerror = () => reject(sessionRequest.error);
    });
  }

  /**
   * Load current session
   */
  async loadSession(sessionId: string = 'current-session'): Promise<NeuroFlowSession | null> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.STORE_NAME], 'readonly');
      const store = transaction.objectStore(this.STORE_NAME);
      const request = store.get(sessionId);

      request.onsuccess = () => {
        const session = request.result;
        resolve(session || null);
      };
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Get all session metadata
   */
  async getAllSessions(): Promise<SessionMetadata[]> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.METADATA_STORE_NAME], 'readonly');
      const store = transaction.objectStore(this.METADATA_STORE_NAME);
      const request = store.getAll();

      request.onsuccess = () => {
        const sessions = request.result || [];
        // Sort by timestamp, newest first
        sessions.sort((a, b) => b.timestamp - a.timestamp);
        resolve(sessions);
      };
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Delete a session
   */
  async deleteSession(sessionId: string): Promise<void> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.STORE_NAME, this.METADATA_STORE_NAME], 'readwrite');
      const sessionStore = transaction.objectStore(this.STORE_NAME);
      const metadataStore = transaction.objectStore(this.METADATA_STORE_NAME);

      const sessionRequest = sessionStore.delete(sessionId);
      const metadataRequest = metadataStore.delete(sessionId);

      sessionRequest.onsuccess = () => {
        metadataRequest.onsuccess = () => resolve();
        metadataRequest.onerror = () => reject(metadataRequest.error);
      };
      sessionRequest.onerror = () => reject(sessionRequest.error);
    });
  }

  /**
   * Clear all sessions
   */
  async clearAllSessions(): Promise<void> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.STORE_NAME, this.METADATA_STORE_NAME], 'readwrite');
      const sessionStore = transaction.objectStore(this.STORE_NAME);
      const metadataStore = transaction.objectStore(this.METADATA_STORE_NAME);

      const sessionRequest = sessionStore.clear();
      const metadataRequest = metadataStore.clear();

      sessionRequest.onsuccess = () => {
        metadataRequest.onsuccess = () => resolve();
        metadataRequest.onerror = () => reject(metadataRequest.error);
      };
      sessionRequest.onerror = () => reject(sessionRequest.error);
    });
  }

  /**
   * Get database size (in bytes)
   */
  async getDatabaseSize(): Promise<number> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.STORE_NAME], 'readonly');
      const store = transaction.objectStore(this.STORE_NAME);
      const request = store.getAllKeys();

      request.onsuccess = async () => {
        let totalSize = 0;
        for (const key of request.result) {
          const data = await this.loadSession(key as string);
          if (data) {
            totalSize += JSON.stringify(data).length;
          }
        }
        resolve(totalSize);
      };
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Check if database is available
   */
  async isAvailable(): Promise<boolean> {
    try {
      await this.init();
      return true;
    } catch {
      return false;
    }
  }
}

// Export singleton instance
export const indexedDBService = new IndexedDBService();
