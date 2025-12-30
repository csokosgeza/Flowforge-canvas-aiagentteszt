import type { LLMResponse, LLMConfig, LLMModel } from '../types';

class OllamaService {
  private endpoint: string;
  private isAvailable: boolean = false;

  constructor(endpoint: string = 'http://localhost:11434') {
    this.endpoint = endpoint;
    this.checkAvailability();
  }

  /**
   * Check if Ollama is available
   */
  async checkAvailability(): Promise<boolean> {
    try {
      const response = await fetch(`${this.endpoint}/api/tags`);
      this.isAvailable = response.ok;
      return this.isAvailable;
    } catch {
      this.isAvailable = false;
      return false;
    }
  }

  /**
   * Generate text using Ollama
   */
  async generateText(prompt: string, config: LLMConfig): Promise<LLMResponse> {
    if (!this.isAvailable) {
      await this.checkAvailability();
    }

    if (!this.isAvailable) {
      throw new Error('Ollama is not available. Please ensure Ollama is running.');
    }

    const response = await fetch(`${this.endpoint}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: config.model,
        prompt,
        stream: false,
        options: {
          temperature: config.parameters?.temperature || 0.7,
          num_predict: config.parameters?.maxTokens || 2048,
          top_p: config.parameters?.topP || 0.9,
          top_k: config.parameters?.topK || 40,
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Ollama request failed: ${response.statusText}`);
    }

    const data = await response.json();

    return {
      text: data.response,
      usage: {
        promptTokens: data.prompt_eval_count || 0,
        completionTokens: data.eval_count || 0,
        totalTokens: (data.prompt_eval_count || 0) + (data.eval_count || 0)
      },
      model: config.model,
      provider: 'ollama'
    };
  }

  /**
   * Generate text with streaming
   */
  async *generateTextStream(prompt: string, config: LLMConfig): AsyncGenerator<string, void, unknown> {
    if (!this.isAvailable) {
      await this.checkAvailability();
    }

    if (!this.isAvailable) {
      throw new Error('Ollama is not available. Please ensure Ollama is running.');
    }

    const response = await fetch(`${this.endpoint}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: config.model,
        prompt,
        stream: true,
        options: {
          temperature: config.parameters?.temperature || 0.7,
          num_predict: config.parameters?.maxTokens || 2048,
          top_p: config.parameters?.topP || 0.9,
          top_k: config.parameters?.topK || 40,
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Ollama request failed: ${response.statusText}`);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('Response body is not readable');
    }

    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.trim()) {
          try {
            const data = JSON.parse(line);
            if (data.response) {
              yield data.response;
            }
          } catch {
            // Skip invalid JSON
          }
        }
      }
    }
  }

  /**
   * List available models
   */
  async listModels(): Promise<LLMModel[]> {
    if (!this.isAvailable) {
      await this.checkAvailability();
    }

    if (!this.isAvailable) {
      return [];
    }

    const response = await fetch(`${this.endpoint}/api/tags`);
    if (!response.ok) {
      throw new Error(`Failed to list models: ${response.statusText}`);
    }

    const data = await response.json();

    return (data.models || []).map((model: any) => ({
      id: model.name,
      name: model.name,
      provider: 'ollama',
      description: model.details?.family || 'Local model',
      contextLength: model.details?.context_length,
      isFree: true
    }));
  }

  /**
   * Pull a model
   */
  async pullModel(modelName: string, onProgress?: (progress: number) => void): Promise<void> {
    const response = await fetch(`${this.endpoint}/api/pull`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: modelName,
        stream: true
      })
    });

    if (!response.ok) {
      throw new Error(`Failed to pull model: ${response.statusText}`);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('Response body is not readable');
    }

    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.trim()) {
          try {
            const data = JSON.parse(line);
            if (data.status === 'success' && onProgress) {
              onProgress(100);
            } else if (data.completed && onProgress) {
              const total = data.total || 100;
              const completed = data.completed || 0;
              onProgress(Math.round((completed / total) * 100));
            }
          } catch {
            // Skip invalid JSON
          }
        }
      }
    }
  }

  /**
   * Check if service is available
   */
  getServiceAvailable(): boolean {
    return this.isAvailable;
  }
}

// Export singleton instance
export const ollamaService = new OllamaService();
