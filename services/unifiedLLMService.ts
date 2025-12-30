import type { LLMResponse, LLMConfig, LLMModel } from '../types';
import { generateText as geminiGenerateText, initializeGemini } from './geminiService';
import { ollamaService } from './ollamaService';
import { litellmService } from './litellmService';
import { secureStorageService } from './secureStorageService';

class UnifiedLLMService {
  private providerConfigs: Map<string, LLMConfig> = new Map();

  /**
   * Set configuration for a provider
   */
  setProviderConfig(provider: string, config: LLMConfig): void {
    this.providerConfigs.set(provider, config);
  }

  /**
   * Get configuration for a provider
   */
  getProviderConfig(provider: string): LLMConfig | undefined {
    return this.providerConfigs.get(provider);
  }

  /**
   * Generate text using specified provider
   */
  async generateText(prompt: string, config: LLMConfig): Promise<LLMResponse> {
    switch (config.provider) {
      case 'gemini':
        return this.generateWithGemini(prompt, config);
      case 'ollama':
        return this.generateWithOllama(prompt, config);
      case 'openai':
        return this.generateWithOpenAI(prompt, config);
      case 'anthropic':
        return this.generateWithAnthropic(prompt, config);
      case 'cohere':
        return this.generateWithCohere(prompt, config);
      case 'litellm':
        return this.generateWithLiteLLM(prompt, config);
      default:
        throw new Error(`Unsupported provider: ${config.provider}`);
    }
  }

  /**
   * Generate with Gemini
   */
  private async generateWithGemini(prompt: string, config: LLMConfig): Promise<LLMResponse> {
    // Get API key from secure storage
    const apiKey = secureStorageService.getAPIKey('gemini');
    if (!apiKey) {
      throw new Error('Gemini API key not found. Please set it in the API Key Manager.');
    }

    // Initialize Gemini with API key
    initializeGemini(apiKey);

    const result = await geminiGenerateText(prompt, {
      useSearch: false,
      context: config.parameters?.topK ? `Top-K: ${config.parameters.topK}` : undefined
    });

    return {
      text: result.text,
      usage: {
        promptTokens: 0, // Gemini doesn't provide token counts
        completionTokens: 0,
        totalTokens: 0
      },
      model: config.model,
      provider: 'gemini'
    };
  }

  /**
   * Generate with Ollama
   */
  private async generateWithOllama(prompt: string, config: LLMConfig): Promise<LLMResponse> {
    return await ollamaService.generateText(prompt, config);
  }

  /**
   * Generate with OpenAI (placeholder)
   */
  private async generateWithOpenAI(prompt: string, config: LLMConfig): Promise<LLMResponse> {
    // Get API key from secure storage
    const apiKey = secureStorageService.getAPIKey('openai');
    if (!apiKey) {
      throw new Error('OpenAI API key not found. Please set it in API Key Manager.');
    }

    // This is a placeholder - implement with OpenAI SDK
    // npm install openai
    throw new Error('OpenAI integration not yet implemented. Install openai package and implement.');
  }

  /**
   * Generate with Anthropic (placeholder)
   */
  private async generateWithAnthropic(prompt: string, config: LLMConfig): Promise<LLMResponse> {
    // Get API key from secure storage
    const apiKey = secureStorageService.getAPIKey('anthropic');
    if (!apiKey) {
      throw new Error('Anthropic API key not found. Please set it in API Key Manager.');
    }

    // This is a placeholder - implement with Anthropic SDK
    // npm install @anthropic-ai/sdk
    throw new Error('Anthropic integration not yet implemented. Install @anthropic-ai/sdk package and implement.');
  }

  /**
   * Generate with Cohere (placeholder)
   */
  private async generateWithCohere(prompt: string, config: LLMConfig): Promise<LLMResponse> {
    // Get API key from secure storage
    const apiKey = secureStorageService.getAPIKey('cohere');
    if (!apiKey) {
      throw new Error('Cohere API key not found. Please set it in API Key Manager.');
    }

    // This is a placeholder - implement with Cohere SDK
    // npm install cohere-ai
    throw new Error('Cohere integration not yet implemented. Install cohere-ai package and implement.');
  }

  /**
   * Generate with LiteLLM
   */
  private async generateWithLiteLLM(prompt: string, config: LLMConfig): Promise<LLMResponse> {
    // Get API key from secure storage
    const apiKey = secureStorageService.getAPIKey('litellm');
    // Get API URL from config (optional)
    const apiUrl = config.endpoint;

    // Configure LiteLLM service
    litellmService.setConfig({
      apiKey: apiKey || undefined,
      apiUrl: apiUrl || undefined,
    });

    const temperature = config.parameters?.temperature ?? 0.7;
    const maxTokens = config.parameters?.maxTokens ?? 1000;

    const text = await litellmService.generateText(
      config.model,
      prompt,
      { temperature, maxTokens }
    );

    return {
      text,
      usage: {
        promptTokens: 0, // LiteLLM doesn't provide token counts
        completionTokens: 0,
        totalTokens: 0
      },
      model: config.model,
      provider: 'litellm'
    };
  }

  /**
   * Get available models for a provider
   */
  async getAvailableModels(provider: string): Promise<LLMModel[]> {
    switch (provider) {
      case 'gemini':
        return [
          { id: 'gemini-3-flash-preview', name: 'Gemini 3 Flash', provider: 'gemini', isFree: true },
          { id: 'gemini-3-pro-preview', name: 'Gemini 3 Pro', provider: 'gemini', isFree: true },
        ];
      case 'ollama':
        return await ollamaService.listModels();
      case 'openai':
        return [
          { id: 'gpt-4', name: 'GPT-4', provider: 'openai', contextLength: 8192, isFree: false },
          { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo', provider: 'openai', contextLength: 4096, isFree: false },
        ];
      case 'anthropic':
        return [
          { id: 'claude-3-opus', name: 'Claude 3 Opus', provider: 'anthropic', contextLength: 200000, isFree: false },
          { id: 'claude-3-sonnet', name: 'Claude 3 Sonnet', provider: 'anthropic', contextLength: 200000, isFree: false },
        ];
      case 'cohere':
        return [
          { id: 'command-r-plus', name: 'Command R+', provider: 'cohere', contextLength: 128000, isFree: false },
          { id: 'command-r', name: 'Command R', provider: 'cohere', contextLength: 128000, isFree: false },
        ];
      case 'litellm':
        const models = await litellmService.getAvailableModels();
        return models.map(model => ({
          id: model,
          name: model,
          provider: 'litellm',
        }));
      default:
        return [];
    }
  }

  /**
   * Check if provider is available
   */
  async isProviderAvailable(provider: string): Promise<boolean> {
    switch (provider) {
      case 'ollama':
        return ollamaService.getServiceAvailable();
      case 'gemini':
      case 'openai':
      case 'anthropic':
      case 'cohere':
      case 'litellm':
        return true; // Cloud providers are always available (if API key is set)
      default:
        return false;
    }
  }
}

// Export singleton instance
export const unifiedLLMService = new UnifiedLLMService();
