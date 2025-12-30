/**
 * Settings Storage Service
 * Manages secure storage of application settings
 * Stores LiteLLM model configuration and other app settings
 */

export interface LiteLLMSettings {
  models: string[];
  apiUrl: string;
  lastUpdated: number;
}

const DEFAULT_SETTINGS: LiteLLMSettings = {
  models: [
    'openai/gpt-4o',
    'openai/gpt-4-turbo',
    'anthropic/claude-3-5-sonnet-20241022',
    'cohere/command-r-plus',
    'google/gemini-pro',
    'ollama/llama3',
    'mistral/mistral-large-latest',
  ],
  apiUrl: 'http://localhost:4000',
  lastUpdated: Date.now(),
};

class SettingsStorageService {
  private readonly STORAGE_KEY = 'litellm-settings';
  
  /**
   * Get LiteLLM settings
   */
  getLiteLLMSettings(): LiteLLMSettings | null {
    try {
      const settingsStr = localStorage.getItem(this.STORAGE_KEY);
      if (!settingsStr) {
        return null;
      }
      
      const settings: LiteLLMSettings = JSON.parse(settingsStr);
      
      // Validate settings
      const validation = this.validateSettings(settings);
      if (!validation.valid) {
        console.warn('[SettingsStorage] Invalid settings in storage, using defaults:', validation.errors);
        return null;
      }
      
      return settings;
    } catch (error) {
      console.error('[SettingsStorage] Failed to load settings:', error);
      return null;
    }
  }
  
  /**
   * Save LiteLLM settings
   */
  async saveLiteLLMSettings(settings: LiteLLMSettings): Promise<{ success: boolean; error?: string }> {
    try {
      // Validate settings
      const validation = this.validateSettings(settings);
      if (!validation.valid) {
        return {
          success: false,
          error: validation.errors?.join(', ')
        };
      }
      
      // Store settings in localStorage
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(settings));
      
      console.log('[SettingsStorage] Settings saved successfully');
      return { success: true };
    } catch (error) {
      console.error('[SettingsStorage] Failed to save settings:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to save settings'
      };
    }
  }
  
  /**
   * Get default settings
   */
  getDefaultSettings(): LiteLLMSettings {
    return { ...DEFAULT_SETTINGS };
  }
  
  /**
   * Validate settings
   */
  validateSettings(settings: any): { valid: boolean; errors?: string[] } {
    const errors: string[] = [];
    
    if (!settings) {
      errors.push('Settings is required');
      return { valid: false, errors };
    }
    
    if (!Array.isArray(settings.models)) {
      errors.push('Models must be an array');
    } else {
      settings.models.forEach((model: string, index: number) => {
        if (typeof model !== 'string') {
          errors.push(`Model at index ${index} must be a string`);
        } else if (!model.trim()) {
          errors.push(`Model at index ${index} cannot be empty`);
        } else if (!model.includes('/')) {
          errors.push(`Model "${model}" must be in provider/model format`);
        }
      });
    }
    
    if (typeof settings.apiUrl !== 'string') {
      errors.push('API URL must be a string');
    } else if (!settings.apiUrl.trim()) {
      errors.push('API URL cannot be empty');
    }
    
    if (typeof settings.lastUpdated !== 'number') {
      errors.push('Last updated must be a number');
    }
    
    return {
      valid: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined
    };
  }
  
  /**
   * Reset settings to defaults
   */
  resetSettings(): void {
    localStorage.removeItem(this.STORAGE_KEY);
    console.log('[SettingsStorage] Settings reset to defaults');
  }
}

export const settingsStorageService = new SettingsStorageService();
