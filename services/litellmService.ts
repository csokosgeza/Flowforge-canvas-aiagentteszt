// LiteLLM Service - Integration with LiteLLM proxy server for multi-provider LLM support
// This service uses REST API calls to communicate with a LiteLLM proxy server
//
// Model Format: LiteLLM uses "provider/model" format (e.g., "openai/gpt-4o", "anthropic/claude-3-sonnet")
//
// Supported Providers:
// - OpenAI: openai/gpt-4o, openai/gpt-4-turbo, openai/gpt-3.5-turbo
// - Anthropic: anthropic/claude-3-5-sonnet-20241022, anthropic/claude-3-opus-20240229
// - Cohere: cohere/command-r-plus, cohere/command-r
// - Google: google/gemini-pro, google/gemini-1.5-pro
// - Mistral: mistral/mistral-large-latest, mistral/codestral-latest
// - Ollama: ollama/llama3, ollama/mistral, ollama/gemma
// - Groq: groq/llama3-70b-8192, groq/mixtral-8x7b-32768
// - Together AI: together_ai/meta-llama/Llama-2-70b-chat-hf
// - Replicate: replicate/meta/llama-3-70b-instruct
// - DeepInfra: deepinfra/meta-llama/Llama-2-70b-chat-hf
// - Hugging Face: huggingface/mistralai/Mistral-7B-Instruct-v0.2
//
// For a complete list of supported models, visit: https://docs.litellm.ai/docs/supported

import { settingsStorageService } from './settingsStorageService';
import { secureStorageService } from './secureStorageService';
 
export interface LiteLLMConfig {
  apiUrl?: string; // LiteLLM proxy server URL (default: http://localhost:4000)
  apiKey?: string; // LiteLLM API key (optional)
}
 
export interface LiteLLMOptions {
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
  onChunk?: (chunk: string) => void;
}
 
export interface LiteLLMResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}
 
export interface LiteLLMStreamChunk {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    delta: {
      role?: string;
      content?: string;
    };
    finish_reason: string | null;
  }>;
}
 
export class LiteLLMService {
  private config: LiteLLMConfig;
  private defaultApiUrl: string = 'http://localhost:4000';
 
  constructor(config: LiteLLMConfig = {}) {
    this.config = config;
  }
 
  /**
   * Generate text using LiteLLM proxy server
   *
   * @param model - Model identifier in provider/model format (e.g., "openai/gpt-4o", "anthropic/claude-3-sonnet")
   * @param prompt - The prompt text to send to model
   * @param options - Optional parameters (temperature, maxTokens, stream, onChunk)
   * @returns Generated text response
   */
  async generateText(
    model: string,
    prompt: string,
    options: LiteLLMOptions = {}
  ): Promise<string> {
    const { temperature = 0.7, maxTokens = 1000, stream = false, onChunk } = options;
  
    if (stream && onChunk) {
      return this.generateTextStream(model, prompt, { temperature, maxTokens, onChunk });
    }
  
    const apiUrl = this.config.apiUrl || this.defaultApiUrl;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
  
    // Get all LiteLLM provider keys from secure storage
    let apiKeys: Record<string, string> = {};
    try {
      const keys = secureStorageService.getAllLiteLLMKeys();
      keys.forEach((key, provider) => {
        if (key) {
          apiKeys[provider] = key;
        }
      });
    } catch (error) {
      console.warn('[LiteLLM] Failed to get LiteLLM provider keys from secure storage:', error);
    }
  
    const requestBody = {
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature,
      max_tokens: maxTokens,
      api_keys: apiKeys, // Send all API keys to proxy server
    };
 
    try {
      const response = await fetch(`${apiUrl}/v1/chat/completions`, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody),
      });
 
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`LiteLLM API error: ${response.status} - ${errorText}`);
      }
 
      const data: LiteLLMResponse = await response.json();
      return data.choices[0]?.message?.content || '';
    } catch (error) {
      console.error('LiteLLM API error:', error);
      throw error;
    }
  }
 
  /**
   * Generate text with streaming support
   */
  private async generateTextStream(
    model: string,
    prompt: string,
    options: {
      temperature?: number;
      maxTokens?: number;
      onChunk: (chunk: string) => void;
    }
  ): Promise<string> {
    const { temperature = 0.7, maxTokens = 1000, onChunk } = options;
  
    const apiUrl = this.config.apiUrl || this.defaultApiUrl;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
  
    // Get all LiteLLM provider keys from secure storage
    let apiKeys: Record<string, string> = {};
    try {
      const keys = secureStorageService.getAllLiteLLMKeys();
      keys.forEach((key, provider) => {
        if (key) {
          apiKeys[provider] = key;
        }
      });
    } catch (error) {
      console.warn('[LiteLLM] Failed to get LiteLLM provider keys from secure storage:', error);
    }
  
    const requestBody = {
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature,
      max_tokens: maxTokens,
      stream: true,
      api_keys: apiKeys, // Send all API keys to proxy server
    };
 
    try {
      const response = await fetch(`${apiUrl}/v1/chat/completions`, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody),
      });
 
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`LiteLLM API error: ${response.status} - ${errorText}`);
      }
 
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Response body is not readable');
      }
 
      const decoder = new TextDecoder();
      let fullText = '';
 
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
 
        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');
 
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') continue;
 
            try {
              const parsed: LiteLLMStreamChunk = JSON.parse(data);
              const content = parsed.choices[0]?.delta?.content || '';
              if (content) {
                fullText += content;
                onChunk(content);
              }
            } catch (e) {
              // Skip invalid JSON
            }
          }
        }
      }
 
      return fullText;
    } catch (error) {
      console.error('LiteLLM streaming error:', error);
      throw error;
    }
  }
 
  /**
   * Generate image using LiteLLM
   * Note: LiteLLM doesn't support image generation directly
   * This would need to use underlying provider's API
   */
  async generateImage(
    model: string,
    prompt: string,
    options: {
      aspectRatio?: string;
    } = {}
  ): Promise<string> {
    // LiteLLM doesn't support image generation directly
    // This would need to use underlying provider's API
    throw new Error('Image generation not supported via LiteLLM. Please use a direct provider.');
  }
 
  /**
   * Analyze image using LiteLLM
   * Note: LiteLLM doesn't support vision directly
   * This would need to use underlying provider's API
   */
  async analyzeImage(
    model: string,
    image: string,
    prompt: string
  ): Promise<string> {
    // LiteLLM doesn't support vision directly
    // This would need to use underlying provider's API
    throw new Error('Vision analysis not supported via LiteLLM. Please use a direct provider.');
  }
 
  /**
   * Get available models for LiteLLM
   * First tries to load from user settings, falls back to curated list
   *
   * The settings are stored by user in Settings page
   * and contain a list of models in provider/model format
   *
   * If no settings are available, returns a curated list of popular models
   * in provider/model format (e.g., "openai/gpt-4o", "anthropic/claude-3-sonnet")
   */
  async getAvailableModels(): Promise<string[]> {
    // Try to load models from user settings
    try {
      const settings = settingsStorageService.getLiteLLMSettings();
      if (settings && settings.models.length > 0) {
        console.log('[LiteLLM] Using models from user settings:', settings.models);
        return settings.models;
      }
    } catch (error) {
      console.warn('[LiteLLM] Failed to load settings, using fallback list:', error);
    }

    // Fallback to curated list with provider/model format
    console.log('[LiteLLM] Using default models');
    return this.getFallbackModels();
  }
 
  /**
   * Get fallback list of popular LiteLLM models with provider/model format
   */
  private getFallbackModels(): string[] {
    return [
      // OpenAI models (provider/model format)
      'openai/gpt-4o',
      'openai/gpt-4-turbo',
      'openai/gpt-4',
      'openai/gpt-3.5-turbo',
      'openai/o1-preview',
      'openai/o1-mini',
      
      // Anthropic models (provider/model format)
      'anthropic/claude-3-5-sonnet-20241022',
      'anthropic/claude-3-opus-20240229',
      'anthropic/claude-3-sonnet-20240229',
      'anthropic/claude-3-haiku-20240307',
      
      // Cohere models (provider/model format)
      'cohere/command-r-plus',
      'cohere/command-r',
      'cohere/command',
      'cohere/command-light',
      
      // Google models (provider/model format)
      'google/gemini-pro',
      'google/gemini-1.5-pro',
      'google/gemini-1.5-flash',
      
      // Mistral models (provider/model format)
      'mistral/mistral-large-latest',
      'mistral/mistral-medium-latest',
      'mistral/mistral-small-latest',
      'mistral/open-mistral-7b',
      'mistral/codestral-latest',
      
      // Ollama models (provider/model format)
      'ollama/llama2',
      'ollama/llama3',
      'ollama/mistral',
      'ollama/phi',
      'ollama/gemma',
      'ollama/qwen2',
      'ollama/deepseek-coder',
      
      // AI21 models (provider/model format)
      'ai21/jamba-instruct',
      
      // Replicate models (provider/model format)
      'replicate/meta/llama-2-70b-chat',
      'replicate/meta/llama-3-70b-instruct',
      'replicate/meta/meta-llama-3.1-405b-instruct',
      
      // DeepInfra models (provider/model format)
      'deepinfra/meta-llama/Llama-2-70b-chat-hf',
      'deepinfra/mistralai/Mistral-7B-Instruct-v0.2',
      
      // Groq models (provider/model format)
      'groq/llama-3.1-8b-instant',
      'groq/llama-3.1-70b-versatile',
      'groq/llama3-8b-8192',
      'groq/llama3-70b-8192',
      'groq/llama2-70b-4096',
      'groq/mixtral-8x7b-32768',
      'groq/gemma-7b-it',
      'groq/moonshotai/kimi-k2-instruct',
      'groq/qwen/qwen3-32b',
      
      // Together AI models (provider/model format)
      'together_ai/meta-llama/Llama-2-70b-chat-hf',
      'together_ai/mistralai/Mistral-7B-Instruct-v0.2',
      
      // Hugging Face models (provider/model format)
      'huggingface/mistralai/Mistral-7B-Instruct-v0.2',
      'huggingface/meta-llama/Llama-2-7b-chat-hf',
    ];
  }
 
  /**
   * Test connection to LiteLLM proxy server
   */
  async testConnection(): Promise<boolean> {
    const apiUrl = this.config.apiUrl || this.defaultApiUrl;
      
    try {
      const response = await fetch(`${apiUrl}/health`, {
        method: 'GET',
      });
      return response.ok;
    } catch (error) {
      console.error('LiteLLM connection test failed:', error);
      return false;
    }
  }
 
  /**
   * Update LiteLLM configuration
   */
  setConfig(config: Partial<LiteLLMConfig>): void {
    this.config = { ...this.config, ...config };
  }
 
  /**
   * Get current LiteLLM configuration
   */
  getConfig(): LiteLLMConfig {
    return { ...this.config };
  }
 
  /**
   * Check if LiteLLM is configured
   */
  isConfigured(): boolean {
    return !!this.config.apiKey || !!this.config.apiUrl;
  }
}
 
// Export singleton instance
export const litellmService = new LiteLLMService();
