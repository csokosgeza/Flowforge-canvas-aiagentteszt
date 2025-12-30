/**
 * Encryption Service using Web Crypto API
 * Provides AES-256-GCM encryption with PBKDF2 key derivation
 * Industry standard encryption for secure API key storage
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

export interface PasswordValidationResult {
  valid: boolean;
  errors: string[];
}

class EncryptionService {
  private readonly PBKDF2_ITERATIONS = 100000;
  private readonly KEY_LENGTH = 256; // bits
  private readonly SALT_LENGTH = 16; // bytes
  private readonly IV_LENGTH = 12; // bytes (GCM standard)
  private readonly ENCRYPTION_VERSION = 1;

  /**
   * Derive encryption key from password using PBKDF2
   * Uses 100,000 iterations for security against brute force attacks
   */
  private async deriveKey(
    password: string,
    salt: BufferSource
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
   * Generate cryptographically secure random salt
   */
  private generateSalt(): Uint8Array {
    return window.crypto.getRandomValues(new Uint8Array(this.SALT_LENGTH));
  }

  /**
   * Generate cryptographically secure random initialization vector
   */
  private generateIV(): Uint8Array {
    return window.crypto.getRandomValues(new Uint8Array(this.IV_LENGTH));
  }

  /**
   * Encrypt data with password using AES-256-GCM
   * Returns encrypted data with salt, IV, and authentication tag
   */
  async encrypt(
    plaintext: string,
    password: string
  ): Promise<EncryptionResult> {
    try {
      const salt = this.generateSalt();
      const iv = this.generateIV();
      const key = await this.deriveKey(password, salt as any);

      const encoder = new TextEncoder();
      const plaintextBuffer = encoder.encode(plaintext);

      const encryptedBuffer = await window.crypto.subtle.encrypt(
        {
          name: 'AES-GCM',
          iv: iv as any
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
   * Decrypt data with password using AES-256-GCM
   * Verifies authentication tag for integrity
   */
  async decrypt(
    encryptedData: EncryptedData,
    password: string
  ): Promise<DecryptionResult> {
    try {
      const salt = this.base64ToArrayBuffer(encryptedData.salt);
      const iv = this.base64ToArrayBuffer(encryptedData.iv);
      const encryptedBuffer = this.base64ToArrayBuffer(encryptedData.data);

      const key = await this.deriveKey(password, salt as any);

      const decryptedBuffer = await window.crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: iv as any
        },
        key,
        encryptedBuffer as any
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
   * Validate password strength according to industry standards
   * Requirements:
   * - Minimum 12 characters
   * - At least one uppercase letter
   * - At least one lowercase letter
   * - At least one number
   * - At least one special character
   */
  validatePassword(password: string): PasswordValidationResult {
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

  /**
   * Check if Web Crypto API is available in the browser
   */
  isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof window.crypto !== 'undefined' &&
      typeof window.crypto.subtle !== 'undefined'
    );
  }
}

export const encryptionService = new EncryptionService();
