/**
 * Secure Storage Service for API Keys
 * Manages encrypted storage of API keys in localStorage
 * Uses encryptionService for AES-256-GCM encryption
 */

import { encryptionService, type EncryptedData } from './encryptionService';
import type { LLMProvider } from '../types';

interface StoredAPIKeys {
  [provider: string]: string;
}

interface LiteLLMProviderKeys {
  [provider: string]: string;
}

interface SecureStorageState {
  isSetup: boolean;
  isUnlocked: boolean;
  hasStoredKeys: boolean;
}

class SecureStorageService {
  private readonly STORAGE_KEY = 'encrypted-api-keys';
  private readonly LITELLM_STORAGE_KEY = 'encrypted-litellm-keys';
  private readonly SETUP_KEY = 'encryption-setup-complete';
  private cachedKeys: Map<LLMProvider, string> = new Map();
  private cachedLiteLLMKeys: Map<string, string> = new Map();
  private masterPassword: string | null = null;
  private sessionTimeout: number | null = null;
  private readonly SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

  /**
   * Check if encryption is set up
   */
  isSetup(): boolean {
    return localStorage.getItem(this.SETUP_KEY) === 'true';
  }

  /**
   * Check if session is unlocked
   */
  isUnlocked(): boolean {
    return this.masterPassword !== null;
  }

  /**
   * Check if there are stored keys
   */
  hasStoredKeys(): boolean {
    const encryptedData = localStorage.getItem(this.STORAGE_KEY);
    return encryptedData !== null;
  }

  /**
   * Check if there are stored LiteLLM provider keys
   */
  hasStoredLiteLLMKeys(): boolean {
    const encryptedData = localStorage.getItem(this.LITELLM_STORAGE_KEY);
    return encryptedData !== null;
  }

  /**
   * Get current state
   */
  getState(): SecureStorageState {
    return {
      isSetup: this.isSetup(),
      isUnlocked: this.isUnlocked(),
      hasStoredKeys: this.hasStoredKeys()
    };
  }

  /**
   * Set up encryption with master password
   */
  async setup(masterPassword: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Validate password strength
      const validation = encryptionService.validatePassword(masterPassword);
      if (!validation.valid) {
        return {
          success: false,
          error: validation.errors.join(', ')
        };
      }

      // Test encryption/decryption
      const testData = 'test';
      const encrypted = await encryptionService.encrypt(testData, masterPassword);
      if (!encrypted.success) {
        return {
          success: false,
          error: 'Failed to encrypt test data'
        };
      }

      const decrypted = await encryptionService.decrypt(encrypted.encrypted, masterPassword);
      if (!decrypted.success || decrypted.decrypted !== testData) {
        return {
          success: false,
          error: 'Failed to decrypt test data'
        };
      }

      // Mark as set up
      localStorage.setItem(this.SETUP_KEY, 'true');

      // Cache the password
      this.masterPassword = masterPassword;
      this.startSessionTimeout();

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Setup failed'
      };
    }
  }

  /**
   * Unlock with master password
   */
  async unlock(masterPassword: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Verify password by trying to decrypt
      const encryptedDataStr = localStorage.getItem(this.STORAGE_KEY);
      if (!encryptedDataStr) {
        // No keys stored yet, just cache the password
        this.masterPassword = masterPassword;
        this.startSessionTimeout();
        
        // Try to load LiteLLM provider keys
        const litellmEncryptedDataStr = localStorage.getItem(this.LITELLM_STORAGE_KEY);
        if (litellmEncryptedDataStr) {
          const litellmEncryptedData: EncryptedData = JSON.parse(litellmEncryptedDataStr);
          const litellmDecrypted = await encryptionService.decrypt(litellmEncryptedData, masterPassword);
          
          if (litellmDecrypted.success) {
            const litellmKeys: LiteLLMProviderKeys = JSON.parse(litellmDecrypted.decrypted);
            Object.entries(litellmKeys).forEach(([provider, apiKey]) => {
              this.cachedLiteLLMKeys.set(provider, apiKey);
            });
          }
        }
        
        return { success: true };
      }

      const encryptedData: EncryptedData = JSON.parse(encryptedDataStr);
      const decrypted = await encryptionService.decrypt(encryptedData, masterPassword);

      if (!decrypted.success) {
        return {
          success: false,
          error: 'Invalid password'
        };
      }

      // Cache keys in memory
      const keys: StoredAPIKeys = JSON.parse(decrypted.decrypted);
      Object.entries(keys).forEach(([provider, apiKey]) => {
        this.cachedKeys.set(provider as LLMProvider, apiKey);
      });

      // Try to load LiteLLM provider keys
      const litellmEncryptedDataStr = localStorage.getItem(this.LITELLM_STORAGE_KEY);
      if (litellmEncryptedDataStr) {
        const litellmEncryptedData: EncryptedData = JSON.parse(litellmEncryptedDataStr);
        const litellmDecrypted = await encryptionService.decrypt(litellmEncryptedData, masterPassword);
        
        if (litellmDecrypted.success) {
          const litellmKeys: LiteLLMProviderKeys = JSON.parse(litellmDecrypted.decrypted);
          Object.entries(litellmKeys).forEach(([provider, apiKey]) => {
            this.cachedLiteLLMKeys.set(provider, apiKey);
          });
        }
      }

      this.masterPassword = masterPassword;
      this.startSessionTimeout();

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unlock failed'
      };
    }
  }

  /**
   * Lock session (clear cached keys and password)
   */
  lock(): void {
    this.cachedKeys.clear();
    this.cachedLiteLLMKeys.clear();
    this.masterPassword = null;
    if (this.sessionTimeout) {
      clearTimeout(this.sessionTimeout);
      this.sessionTimeout = null;
    }
  }

  /**
   * Store API key
   */
  async storeAPIKey(provider: LLMProvider, apiKey: string): Promise<{ success: boolean; error?: string }> {
    if (!this.masterPassword) {
      return {
        success: false,
        error: 'Session is locked. Please unlock first.'
      };
    }

    try {
      // Update cache
      this.cachedKeys.set(provider, apiKey);

      // Get all keys
      const allKeys: StoredAPIKeys = {};
      this.cachedKeys.forEach((key, prov) => {
        allKeys[prov] = key;
      });

      // Encrypt and store
      const encrypted = await encryptionService.encrypt(
        JSON.stringify(allKeys),
        this.masterPassword
      );

      if (!encrypted.success) {
        return {
          success: false,
          error: 'Failed to encrypt API keys'
        };
      }

      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(encrypted.encrypted));

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to store API key'
      };
    }
  }

  /**
   * Get API key
   */
  getAPIKey(provider: LLMProvider): string | null {
    return this.cachedKeys.get(provider) || null;
  }

  /**
   * Get all API keys
   */
  getAllAPIKeys(): Map<LLMProvider, string> {
    return new Map(this.cachedKeys);
  }

  /**
   * Delete API key
   */
  async deleteAPIKey(provider: LLMProvider): Promise<{ success: boolean; error?: string }> {
    if (!this.masterPassword) {
      return {
        success: false,
        error: 'Session is locked. Please unlock first.'
      };
    }

    try {
      // Remove from cache
      this.cachedKeys.delete(provider);

      // Get all remaining keys
      const allKeys: StoredAPIKeys = {};
      this.cachedKeys.forEach((key, prov) => {
        allKeys[prov] = key;
      });

      // Encrypt and store
      const encrypted = await encryptionService.encrypt(
        JSON.stringify(allKeys),
        this.masterPassword
      );

      if (!encrypted.success) {
        return {
          success: false,
          error: 'Failed to encrypt API keys'
        };
      }

      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(encrypted.encrypted));

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete API key'
      };
    }
  }

  /**
   * Change master password
   */
  async changePassword(oldPassword: string, newPassword: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Validate new password
      const validation = encryptionService.validatePassword(newPassword);
      if (!validation.valid) {
        return {
          success: false,
          error: validation.errors.join(', ')
        };
      }

      // Verify old password
      const encryptedDataStr = localStorage.getItem(this.STORAGE_KEY);
      if (!encryptedDataStr) {
        return {
          success: false,
          error: 'No API keys stored'
        };
      }

      const encryptedData: EncryptedData = JSON.parse(encryptedDataStr);
      const decrypted = await encryptionService.decrypt(encryptedData, oldPassword);

      if (!decrypted.success) {
        return {
          success: false,
          error: 'Invalid old password'
        };
      }

      // Re-encrypt with new password
      const reencrypted = await encryptionService.encrypt(decrypted.decrypted, newPassword);

      if (!reencrypted.success) {
        return {
          success: false,
          error: 'Failed to re-encrypt with new password'
        };
      }

      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(reencrypted.encrypted));

      // Update cached password
      this.masterPassword = newPassword;
      this.startSessionTimeout();

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to change password'
      };
    }
  }

  /**
   * Reset all data (for testing or emergency)
   */
  reset(): void {
    this.cachedKeys.clear();
    this.cachedLiteLLMKeys.clear();
    this.masterPassword = null;
    if (this.sessionTimeout) {
      clearTimeout(this.sessionTimeout);
      this.sessionTimeout = null;
    }
    localStorage.removeItem(this.STORAGE_KEY);
    localStorage.removeItem(this.LITELLM_STORAGE_KEY);
    localStorage.removeItem(this.SETUP_KEY);
  }

  /**
   * Store LiteLLM provider key
   */
  async storeLiteLLMKey(provider: string, apiKey: string): Promise<{ success: boolean; error?: string }> {
    if (!this.masterPassword) {
      return {
        success: false,
        error: 'Session is locked. Please unlock first.'
      };
    }

    try {
      // Update cache
      this.cachedLiteLLMKeys.set(provider, apiKey);

      // Get all LiteLLM keys
      const allKeys: LiteLLMProviderKeys = {};
      this.cachedLiteLLMKeys.forEach((key, prov) => {
        allKeys[prov] = key;
      });

      // Encrypt and store
      const encrypted = await encryptionService.encrypt(
        JSON.stringify(allKeys),
        this.masterPassword
      );

      if (!encrypted.success) {
        return {
          success: false,
          error: 'Failed to encrypt LiteLLM API keys'
        };
      }

      localStorage.setItem(this.LITELLM_STORAGE_KEY, JSON.stringify(encrypted.encrypted));

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to store LiteLLM API key'
      };
    }
  }

  /**
   * Get LiteLLM provider key
   */
  getLiteLLMKey(provider: string): string | null {
    return this.cachedLiteLLMKeys.get(provider) || null;
  }

  /**
   * Get all LiteLLM provider keys
   */
  getAllLiteLLMKeys(): Map<string, string> {
    return new Map(this.cachedLiteLLMKeys);
  }

  /**
   * Delete LiteLLM provider key
   */
  async deleteLiteLLMKey(provider: string): Promise<{ success: boolean; error?: string }> {
    if (!this.masterPassword) {
      return {
        success: false,
        error: 'Session is locked. Please unlock first.'
      };
    }

    try {
      // Remove from cache
      this.cachedLiteLLMKeys.delete(provider);

      // Get all remaining keys
      const allKeys: LiteLLMProviderKeys = {};
      this.cachedLiteLLMKeys.forEach((key, prov) => {
        allKeys[prov] = key;
      });

      // Encrypt and store
      const encrypted = await encryptionService.encrypt(
        JSON.stringify(allKeys),
        this.masterPassword
      );

      if (!encrypted.success) {
        return {
          success: false,
          error: 'Failed to encrypt LiteLLM API keys'
        };
      }

      localStorage.setItem(this.LITELLM_STORAGE_KEY, JSON.stringify(encrypted.encrypted));

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete LiteLLM API key'
      };
    }
  }

  /**
   * Update all LiteLLM provider keys at once
   */
  async updateAllLiteLLMKeys(keys: LiteLLMProviderKeys): Promise<{ success: boolean; error?: string }> {
    if (!this.masterPassword) {
      return {
        success: false,
        error: 'Session is locked. Please unlock first.'
      };
    }

    try {
      // Update cache
      this.cachedLiteLLMKeys.clear();
      Object.entries(keys).forEach(([provider, apiKey]) => {
        this.cachedLiteLLMKeys.set(provider, apiKey);
      });

      // Encrypt and store
      const encrypted = await encryptionService.encrypt(
        JSON.stringify(keys),
        this.masterPassword
      );

      if (!encrypted.success) {
        return {
          success: false,
          error: 'Failed to encrypt LiteLLM API keys'
        };
      }

      localStorage.setItem(this.LITELLM_STORAGE_KEY, JSON.stringify(encrypted.encrypted));

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update LiteLLM API keys'
      };
    }
  }

  /**
   * Start session timeout
   */
  private startSessionTimeout(): void {
    if (this.sessionTimeout) {
      clearTimeout(this.sessionTimeout);
    }

    this.sessionTimeout = window.setTimeout(() => {
      this.lock();
    }, this.SESSION_TIMEOUT_MS);
  }

  /**
   * Extend session timeout
   */
  extendSession(): void {
    if (this.masterPassword) {
      this.startSessionTimeout();
    }
  }
}

export const secureStorageService = new SecureStorageService();
