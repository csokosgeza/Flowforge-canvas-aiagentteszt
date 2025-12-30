# Phase 7: Secure API Key Storage (Industry Standard Encryption)

## Overview

Implement industry-standard encryption for storing API keys securely in the browser using the Web Crypto API with AES-GCM encryption and PBKDF2 key derivation.

## Security Requirements

### 1. Encryption Standards
- **Algorithm**: AES-GCM (Advanced Encryption Standard - Galois/Counter Mode)
- **Key Size**: 256-bit
- **Key Derivation**: PBKDF2 (Password-Based Key Derivation Function 2)
- **Hash Algorithm**: SHA-256
- **Iterations**: 100,000 (minimum recommended by NIST)

### 2. Security Features
- Password-based encryption (user sets master password)
- Unique salt for each encryption operation
- Authentication tag for integrity verification
- No plaintext storage of API keys
- Session-based key caching (optional)

### 3. Storage Format
```
localStorage['encrypted-api-keys'] = {
  version: 1,
  salt: "base64_encoded_salt",
  iv: "base64_encoded_iv",
  data: "base64_encrypted_data"
}
```

## Architecture

```mermaid
graph TB
    A[User Enters Master Password] --> B[Derive Encryption Key]
    B --> C[PBKDF2 with Salt + 100k Iterations]
    C --> D[Generate AES-256-GCM Key]
    D --> E[Encrypt API Keys]
    E --> F[Store in localStorage]
    
    G[Load API Keys] --> H[Retrieve from localStorage]
    H --> I[Decrypt with Master Password]
    I --> J[Use in API Calls]
    
    K[Session Cache] --> L[In-Memory Key Storage]
    L --> J
```

## Implementation Plan

### Step 1: Create Encryption Service

**File**: `services/encryptionService.ts`

```typescript
/**
 * Encryption Service using Web Crypto API
 * Provides AES-256-GCM encryption with PBKDF2 key derivation
 */

export interface EncryptedData {
  version: number;
  salt: string;
  iv: string;
  data: string;
}

export interface EncryptionResult {
  encrypted: EncryptedData;
  success: boolean;
  error?: string;
}

export interface DecryptionResult {
  decrypted: string;
  success: boolean;
  error?: string;
}

class EncryptionService {
  private readonly PBKDF2_ITERATIONS = 100000;
  private readonly KEY_LENGTH = 256; // bits
  private readonly SALT_LENGTH = 16; // bytes
  private readonly IV_LENGTH = 12; // bytes (GCM standard)
  private readonly ENCRYPTION_VERSION = 1;

  /**
   * Derive encryption key from password using PBKDF2
   */
  private async deriveKey(
    password: string,
    salt: Uint8Array
  ): Promise<CryptoKey> {
    const encoder = new TextEncoder();
    const passwordBuffer = encoder.encode(password);

    const baseKey = await window.crypto.subtle.importKey(
      'raw',
      passwordBuffer,
      'PBKDF2',
      false,
      ['deriveBits', 'deriveKey']
    );

    return window.crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: salt,
        iterations: this.PBKDF2_ITERATIONS,
        hash: 'SHA-256'
      },
      baseKey,
      { name: 'AES-GCM', length: this.KEY_LENGTH },
      false,
      ['encrypt', 'decrypt']
    );
  }

  /**
   * Generate random salt
   */
  private generateSalt(): Uint8Array {
    return window.crypto.getRandomValues(new Uint8Array(this.SALT_LENGTH));
  }

  /**
   * Generate random initialization vector
   */
  private generateIV(): Uint8Array {
    return window.crypto.getRandomValues(new Uint8Array(this.IV_LENGTH));
  }

  /**
   * Encrypt data with password
   */
  async encrypt(
    plaintext: string,
    password: string
  ): Promise<EncryptionResult> {
    try {
      const salt = this.generateSalt();
      const iv = this.generateIV();
      const key = await this.deriveKey(password, salt);

      const encoder = new TextEncoder();
      const plaintextBuffer = encoder.encode(plaintext);

      const encryptedBuffer = await window.crypto.subtle.encrypt(
        {
          name: 'AES-GCM',
          iv: iv
        },
        key,
        plaintextBuffer
      );

      const encryptedData: EncryptedData = {
        version: this.ENCRYPTION_VERSION,
        salt: this.arrayBufferToBase64(salt),
        iv: this.arrayBufferToBase64(iv),
        data: this.arrayBufferToBase64(new Uint8Array(encryptedBuffer))
      };

      return {
        encrypted: encryptedData,
        success: true
      };
    } catch (error) {
      return {
        encrypted: {} as EncryptedData,
        success: false,
        error: error instanceof Error ? error.message : 'Encryption failed'
      };
    }
  }

  /**
   * Decrypt data with password
   */
  async decrypt(
    encryptedData: EncryptedData,
    password: string
  ): Promise<DecryptionResult> {
    try {
      const salt = this.base64ToArrayBuffer(encryptedData.salt);
      const iv = this.base64ToArrayBuffer(encryptedData.iv);
      const encryptedBuffer = this.base64ToArrayBuffer(encryptedData.data);

      const key = await this.deriveKey(password, salt);

      const decryptedBuffer = await window.crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: iv
        },
        key,
        encryptedBuffer
      );

      const decoder = new TextDecoder();
      const plaintext = decoder.decode(decryptedBuffer);

      return {
        decrypted: plaintext,
        success: true
      };
    } catch (error) {
      return {
        decrypted: '',
        success: false,
        error: error instanceof Error ? error.message : 'Decryption failed'
      };
    }
  }

  /**
   * Convert ArrayBuffer to Base64 string
   */
  private arrayBufferToBase64(buffer: Uint8Array): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  /**
   * Convert Base64 string to ArrayBuffer
   */
  private base64ToArrayBuffer(base64: string): Uint8Array {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  /**
   * Validate password strength
   */
  validatePassword(password: string): {
    valid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (password.length < 12) {
      errors.push('Password must be at least 12 characters long');
    }

    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (!/[0-9]/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }
}

export const encryptionService = new EncryptionService();
```

### Step 2: Create Secure Storage Service

**File**: `services/secureStorageService.ts`

```typescript
/**
 * Secure Storage Service for API Keys
 * Manages encrypted storage of API keys in localStorage
 */

import { encryptionService, type EncryptedData } from './encryptionService';
import type { LLMProvider } from '../types';

interface StoredAPIKeys {
  [provider: string]: string;
}

interface SecureStorageState {
  isSetup: boolean;
  isUnlocked: boolean;
  hasStoredKeys: boolean;
}

class SecureStorageService {
  private readonly STORAGE_KEY = 'encrypted-api-keys';
  private readonly SETUP_KEY = 'encryption-setup-complete';
  private cachedKeys: Map<LLMProvider, string> = new Map();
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
    this.masterPassword = null;
    if (this.sessionTimeout) {
      clearTimeout(this.sessionTimeout);
      this.sessionTimeout = null;
    }
    localStorage.removeItem(this.STORAGE_KEY);
    localStorage.removeItem(this.SETUP_KEY);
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
```

### Step 3: Update APIKeyManager Component

**File**: `components/APIKeyManager.tsx`

Key changes:
1. Add password setup/unlock screens
2. Use secureStorageService instead of direct localStorage access
3. Add password validation UI
4. Add lock button
5. Add session timeout warning

### Step 4: Update unifiedLLMService

**File**: `services/unifiedLLMService.ts`

Key changes:
1. Import secureStorageService
2. Get API keys from secureStorageService instead of localStorage
3. Handle locked state

### Step 5: Update App.tsx

Key changes:
1. Add password setup/unlock modals
2. Add lock button to toolbar
3. Handle session state

## Security Best Practices

### 1. Password Requirements
- Minimum 12 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character

### 2. Key Management
- Never store master password in localStorage
- Clear cached keys on lock
- Session timeout after 30 minutes of inactivity
- No plaintext storage anywhere

### 3. Encryption Details
- AES-256-GCM provides both confidentiality and integrity
- PBKDF2 with 100,000 iterations protects against brute force
- Unique salt for each encryption operation
- Random IV for each encryption operation

### 4. Browser Security
- Uses Web Crypto API (native browser implementation)
- No external crypto libraries needed
- Hardware acceleration available in modern browsers

## Migration Path

### For Existing Users with Plaintext Keys

1. Detect if plaintext keys exist
2. Prompt user to set up encryption
3. Migrate existing keys to encrypted storage
4. Delete plaintext keys

```typescript
async function migrateExistingKeys() {
  const providers: LLMProvider[] = ['gemini', 'openai', 'anthropic', 'cohere'];
  const keys: StoredAPIKeys = {};

  providers.forEach(provider => {
    const key = localStorage.getItem(`api-key-${provider}`);
    if (key) {
      keys[provider] = key;
      localStorage.removeItem(`api-key-${provider}`);
    }
  });

  if (Object.keys(keys).length > 0) {
    // Store in encrypted format
    await secureStorageService.storeAllAPIKeys(keys);
  }
}
```

## Testing Checklist

- [ ] Password validation works correctly
- [ ] Setup flow completes successfully
- [ ] Unlock flow works with correct password
- [ ] Unlock fails with incorrect password
- [ ] API keys are encrypted and stored
- [ ] API keys can be retrieved and used
- [ ] API keys can be deleted
- [ ] Session timeout locks after inactivity
- [ ] Manual lock button works
- [ ] Password change works correctly
- [ ] Migration from plaintext to encrypted works
- [ ] Reset functionality works
- [ ] Encrypted data cannot be decrypted without password

## User Experience Flow

### First-Time Setup
1. User opens API Key Manager
2. System detects no encryption setup
3. User is prompted to create a master password
4. Password is validated for strength
5. Setup completes
5. User can now add API keys

### Returning User
1. User opens API Key Manager
2. System detects encryption is set up
3. User is prompted to enter master password
4. Password is verified
5. Session is unlocked
6. User can manage API keys

### Session Management
1. User works with unlocked session
2. After 30 minutes of inactivity, session locks
4. User must re-enter password to unlock
5. Manual lock button available in toolbar

## Error Handling

### Common Errors
- Invalid password
- Password too weak
- Encryption/decryption failed
- Storage quota exceeded
- Browser doesn't support Web Crypto API

### Fallback
- Show user-friendly error messages
- Provide recovery options
- Log errors for debugging
- Never expose sensitive data in error messages
