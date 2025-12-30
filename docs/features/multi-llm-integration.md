# Module 6: Multi-LLM Integration Implementation Guide

## Overview
This guide provides step-by-step instructions for integrating multiple LLM providers including Ollama (local) and cloud-based providers in NeuroFlow Canvas.

## Prerequisites
- Completed Module 1 (Glassmorphism UI)
- Completed Module 3 (Advanced Variable Injection)
- Ollama installed (for local LLM support)
- Understanding of LLM API concepts

---

## Part 1: Type Definitions

### Step 1: Add LLM Types to types.ts
Update `types.ts`:

```typescript
// Add to existing types.ts

export type LLMProvider = 'gemini' | 'ollama' | 'openai' | 'anthropic' | 'cohere';

export interface LLMConfig {
  provider: LLMProvider;
  model: string;
  apiKey?: string;
  endpoint?: string;  // For custom endpoints
  parameters?: {
    temperature?: number;
    maxTokens?: number;
    topP?: number;
    topK?: number;
    frequencyPenalty?: number;
    presencePenalty?: number;
  };
}

export interface LLMResponse {
  text: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  model: string;
  provider: LLMProvider;
}

export interface LLMModel {
  id: string;
  name: string;
  provider: LLMProvider;
  contextLength?: number;
  description?: string;
  isFree?: boolean;
}
```

---

## Part 2: Ollama Service

### Step 1: Install Ollama JS Library
```bash
npm install ollama-js
```

### Step 2: Create Ollama Service
Create `services/ollamaService.ts`:

```typescript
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
```

---

## Part 3: Unified LLM Service

### Step 1: Create Unified Service
Create `services/unifiedLLMService.ts`:

```typescript
import type { LLMResponse, LLMConfig, LLMModel } from '../types';
import { generateText as geminiGenerateText } from './geminiService';
import { ollamaService } from './ollamaService';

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
      default:
        throw new Error(`Unsupported provider: ${config.provider}`);
    }
  }

  /**
   * Generate with Gemini
   */
  private async generateWithGemini(prompt: string, config: LLMConfig): Promise<LLMResponse> {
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
    // This is a placeholder - implement with OpenAI SDK
    // npm install openai
    throw new Error('OpenAI integration not yet implemented. Install openai package and implement.');
  }

  /**
   * Generate with Anthropic (placeholder)
   */
  private async generateWithAnthropic(prompt: string, config: LLMConfig): Promise<LLMResponse> {
    // This is a placeholder - implement with Anthropic SDK
    // npm install @anthropic-ai/sdk
    throw new Error('Anthropic integration not yet implemented. Install @anthropic-ai/sdk package and implement.');
  }

  /**
   * Generate with Cohere (placeholder)
   */
  private async generateWithCohere(prompt: string, config: LLMConfig): Promise<LLMResponse> {
    // This is a placeholder - implement with Cohere SDK
    // npm install cohere-ai
    throw new Error('Cohere integration not yet implemented. Install cohere-ai package and implement.');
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
        return true; // Cloud providers are always available (if API key is set)
      default:
        return false;
    }
  }
}

// Export singleton instance
export const unifiedLLMService = new UnifiedLLMService();
```

---

## Part 4: Enhanced UniversalAINode

### Step 1: Update UniversalAINode with Multi-LLM Support
Modify `components/nodes/UniversalAINode.tsx` to add provider selection:

```typescript
// Add to imports
import type { LLMProvider, LLMConfig, LLMModel } from '../../types';
import { unifiedLLMService } from '../../services/unifiedLLMService';
import { ollamaService } from '../../services/ollamaService';

// Add state for provider
const [provider, setProvider] = useState<LLMProvider>('gemini');
const [model, setModel] = useState('gemini-3-flash-preview');
const [availableModels, setAvailableModels] = useState<LLMModel[]>([]);
const [temperature, setTemperature] = useState(0.7);
const [maxTokens, setMaxTokens] = useState(2048);
const [ollamaAvailable, setOllamaAvailable] = useState(false);

// Load available models on mount
useEffect(() => {
  loadModels();
  checkOllamaAvailability();
}, [provider]);

const loadModels = async () => {
  try {
    const models = await unifiedLLMService.getAvailableModels(provider);
    setAvailableModels(models);
    
    // Set default model if current model not in list
    if (models.length > 0 && !models.find(m => m.id === model)) {
      setModel(models[0].id);
    }
  } catch (error) {
    console.error('Failed to load models:', error);
  }
};

const checkOllamaAvailability = async () => {
  const available = await ollamaService.checkAvailability();
  setOllamaAvailable(available);
};

// Update handleRun to use unified service
const handleRun = useCallback(async () => {
  setLoading(true);
  setError('');
  setPreview('');
  setSources([]);

  if (data.onDataUpdate) {
    data.onDataUpdate(id, { loading: true, error: '', value: '', sources: [] });
  }

  try {
    const resolvedPrompt = resolvePrompt(prompt);

    const config: LLMConfig = {
      provider,
      model,
      parameters: {
        temperature,
        maxTokens
      }
    };

    const result = await unifiedLLMService.generateText(resolvedPrompt, config);

    setPreview(result.text);
    if (result.usage) {
      console.log('Token usage:', result.usage);
    }

    if (data.onDataUpdate) {
      data.onDataUpdate(id, {
        value: result.text,
        loading: false
      });
    }
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'An error occurred';
    setError(errorMessage);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { error: errorMessage, loading: false });
    }
  } finally {
    setLoading(false);
  }
}, [mode, prompt, provider, model, temperature, maxTokens, variables, id, data, resolvePrompt]);

// Add provider selector to UI
<div className="mb-3">
  <label className="text-xs text-gray-400 block mb-1">Provider:</label>
  <select
    value={provider}
    onChange={async (e) => {
      const newProvider = e.target.value as LLMProvider;
      setProvider(newProvider);
      
      // Save provider to node data
      if (data.onDataUpdate) {
        data.onDataUpdate(id, { 
          nodeType: mode,
          provider: newProvider 
        });
      }
      
      // Load models for new provider
      const models = await unifiedLLMService.getAvailableModels(newProvider);
      setAvailableModels(models);
      if (models.length > 0) {
        setModel(models[0].id);
      }
    }}
    className="w-full bg-black/30 text-gray-200 text-sm p-2 rounded border border-white/20 focus:border-blue-500 focus:outline-none"
  >
    <option value="gemini">Google Gemini (Cloud)</option>
    <option value="ollama" disabled={!ollamaAvailable}>
      Ollama (Local) {!ollamaAvailable && '- Not Running'}
    </option>
    <option value="openai" disabled>OpenAI (Coming Soon)</option>
    <option value="anthropic" disabled>Anthropic (Coming Soon)</option>
    <option value="cohere" disabled>Cohere (Coming Soon)</option>
  </select>
</div>

// Add model selector
<div className="mb-3">
  <label className="text-xs text-gray-400 block mb-1">Model:</label>
  <select
    value={model}
    onChange={(e) => {
      setModel(e.target.value);
      if (data.onDataUpdate) {
        data.onDataUpdate(id, { model: e.target.value });
      }
    }}
    className="w-full bg-black/30 text-gray-200 text-sm p-2 rounded border border-white/20 focus:border-blue-500 focus:outline-none"
  >
    {availableModels.map(m => (
      <option key={m.id} value={m.id}>
        {m.name} {m.isFree ? '(Free)' : '(Paid)'} {m.contextLength && `(${m.contextLength} tokens)`}
      </option>
    ))}
  </select>
</div>

// Add advanced parameters
<div className="mb-3 p-3 bg-purple-500/10 border border-purple-500/30 rounded">
  <label className="text-xs text-gray-400 block mb-2">Advanced Parameters:</label>
  
  <div className="space-y-2">
    <div>
      <label className="text-xs text-gray-400 block mb-1">
        Temperature: {temperature.toFixed(1)}
      </label>
      <input
        type="range"
        min="0"
        max="2"
        step="0.1"
        value={temperature}
        onChange={(e) => setTemperature(parseFloat(e.target.value))}
        className="w-full"
      />
    </div>
    
    <div>
      <label className="text-xs text-gray-400 block mb-1">
        Max Tokens: {maxTokens}
      </label>
      <input
        type="range"
        min="128"
        max="8192"
        step="128"
        value={maxTokens}
        onChange={(e) => setMaxTokens(parseInt(e.target.value))}
        className="w-full"
      />
    </div>
  </div>
</div>

// Add Ollama model management (only show for Ollama)
{provider === 'ollama' && (
  <div className="mb-3 p-3 bg-green-500/10 border border-green-500/30 rounded">
    <label className="text-xs text-gray-400 block mb-2">Ollama Models:</label>
    
    <div className="space-y-2">
      <button
        onClick={async () => {
          const modelName = prompt('Enter model name to pull (e.g., llama3, mistral):');
          if (modelName) {
            try {
              await ollamaService.pullModel(modelName, (progress) => {
                console.log(`Pulling ${modelName}: ${progress}%`);
              });
              alert(`Model ${modelName} pulled successfully!`);
              await loadModels();
            } catch (error) {
              alert(`Failed to pull model: ${error}`);
            }
          }
        }}
        className="w-full bg-green-500/80 text-white py-2 rounded font-semibold text-sm hover:bg-green-600/80 transition-colors backdrop-blur-sm"
      >
        Pull New Model
      </button>
      
      <button
        onClick={async () => {
          try {
            const models = await ollamaService.listModels();
            const modelList = models.map(m => `- ${m.name}`).join('\n');
            alert(`Available Ollama models:\n\n${modelList}`);
          } catch (error) {
            alert(`Failed to list models: ${error}`);
          }
        }}
        className="w-full bg-blue-500/80 text-white py-2 rounded font-semibold text-sm hover:bg-blue-600/80 transition-colors backdrop-blur-sm"
      >
        List Models
      </button>
    </div>
    
    {!ollamaAvailable && (
      <div className="mt-2 p-2 bg-yellow-500/20 border border-yellow-500/50 rounded">
        <p className="text-xs text-yellow-400">
          ⚠️ Ollama is not running. Start Ollama with: <code className="text-yellow-300">ollama serve</code>
        </p>
      </div>
    )}
  </div>
)}
```

---

## Part 5: API Key Management

### Step 1: Create API Key Manager Component
Create `components/APIKeyManager.tsx`:

```typescript
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { LLMProvider } from '../types';

interface APIKeyManagerProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (provider: LLMProvider, apiKey: string) => void;
}

const PROVIDER_NAMES: Record<LLMProvider, string> = {
  gemini: 'Google Gemini',
  ollama: 'Ollama (Local - No API Key Needed)',
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  cohere: 'Cohere'
};

const PROVIDER_URLS: Record<LLMProvider, string> = {
  gemini: 'https://makersuite.google.com/app/apikey',
  ollama: 'https://ollama.com',
  openai: 'https://platform.openai.com/api-keys',
  anthropic: 'https://console.anthropic.com/',
  cohere: 'https://dashboard.cohere.com/api-keys'
};

export default function APIKeyManager({ isOpen, onClose, onSave }: APIKeyManagerProps) {
  const [selectedProvider, setSelectedProvider] = useState<LLMProvider>('gemini');
  const [apiKey, setApiKey] = useState('');
  const [savedKeys, setSavedKeys] = useState<Record<LLMProvider, string>>({} as any);

  useEffect(() => {
    // Load saved API keys from localStorage
    const keys: Record<LLMProvider, string> = {} as any;
    (Object.keys(PROVIDER_NAMES) as LLMProvider[]).forEach(provider => {
      const key = localStorage.getItem(`api-key-${provider}`);
      if (key) {
        keys[provider] = key;
      }
    });
    setSavedKeys(keys);
  }, []);

  const handleSave = () => {
    if (apiKey.trim()) {
      localStorage.setItem(`api-key-${selectedProvider}`, apiKey.trim());
      onSave(selectedProvider, apiKey.trim());
      setSavedKeys({ ...savedKeys, [selectedProvider]: apiKey.trim() });
      setApiKey('');
    }
  };

  const handleDelete = (provider: LLMProvider) => {
    localStorage.removeItem(`api-key-${provider}`);
    setSavedKeys({ ...savedKeys, [provider]: '' });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="glass-node max-w-lg w-full"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="glass-node-header flex items-center justify-between px-6 py-4">
              <h2 className="text-white font-bold text-lg">API Key Manager</h2>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-white transition-colors text-2xl"
              >
                ×
              </button>
            </div>

            {/* Content */}
            <div className="glass-node-content p-6">
              {/* Provider Selection */}
              <div className="mb-4">
                <label className="text-xs text-gray-400 block mb-2">Select Provider:</label>
                <div className="grid grid-cols-1 gap-2">
                  {(Object.keys(PROVIDER_NAMES) as LLMProvider[]).map(provider => (
                    <button
                      key={provider}
                      onClick={() => setSelectedProvider(provider)}
                      className={`p-3 rounded-lg border transition-all ${
                        selectedProvider === provider
                          ? 'border-blue-500 bg-blue-500/20'
                          : 'border-white/20 bg-white/5 hover:border-white/30'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="text-left">
                          <div className="text-white font-semibold text-sm">
                            {PROVIDER_NAMES[provider]}
                          </div>
                          <div className="text-xs text-gray-400 mt-1">
                            {savedKeys[provider] ? '✓ API Key Set' : 'No API Key'}
                          </div>
                        </div>
                        {provider === 'ollama' && (
                          <span className="text-green-400 text-xs">🏠 Local</span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* API Key Input */}
              {selectedProvider !== 'ollama' && (
                <div className="mb-4">
                  <label className="text-xs text-gray-400 block mb-2">API Key:</label>
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder={`Enter your ${PROVIDER_NAMES[selectedProvider]} API key...`}
                    className="w-full bg-black/30 text-gray-200 text-sm p-3 rounded border border-white/20 focus:border-blue-500 focus:outline-none"
                  />
                  <div className="mt-2 flex items-center gap-2">
                    <a
                      href={PROVIDER_URLS[selectedProvider]}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-400 hover:text-blue-300"
                    >
                      Get API Key →
                    </a>
                    {savedKeys[selectedProvider] && (
                      <button
                        onClick={() => handleDelete(selectedProvider)}
                        className="text-xs text-red-400 hover:text-red-300"
                      >
                        Delete Key
                      </button>
                    )}
                  </div>
                </div>
              )}

              {selectedProvider === 'ollama' && (
                <div className="mb-4 p-4 bg-green-500/10 border border-green-500/30 rounded">
                  <p className="text-sm text-gray-300 mb-2">
                    Ollama runs locally and doesn't require an API key. Make sure Ollama is running:
                  </p>
                  <code className="block bg-black/30 text-green-400 text-xs p-2 rounded">
                    ollama serve
                  </code>
                </div>
              )}

              {/* Save Button */}
              <button
                onClick={handleSave}
                disabled={selectedProvider !== 'ollama' && !apiKey.trim()}
                className="w-full bg-blue-500/80 text-white py-3 rounded font-semibold text-sm hover:bg-blue-600/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors backdrop-blur-sm"
              >
                {selectedProvider === 'ollama' ? 'Close' : 'Save API Key'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
```

---

## Testing Checklist

### Ollama Service
- [ ] Service checks availability correctly
- [ ] Text generation works
- [ ] Streaming generation works
- [ ] Models are listed correctly
- [ ] Model pulling works with progress
- [ ] Errors are handled gracefully
- [ ] Configuration parameters are applied

### Unified LLM Service
- [ ] Provider selection works
- [ ] Gemini integration works
- [ ] Ollama integration works
- [ ] Model loading works for each provider
- [ ] Token usage is tracked
- [ ] Provider availability checks work

### UI Components
- [ ] Provider selector displays correctly
- [ ] Model selector populates dynamically
- [ ] Advanced parameters work
- [ ] Ollama model management displays
- [ ] API key manager opens/closes correctly
- [ ] API keys are saved/loaded correctly
- [ ] Provider status indicators work

### Integration
- [ ] UniversalAINode uses selected provider
- [ ] Provider persists in node data
- [ ] Model selection updates correctly
- [ ] Temperature and max tokens work
- [ ] Error messages display correctly

---

## Troubleshooting

### Issue: Ollama not available
**Solution**: Ensure Ollama is running with `ollama serve`. Check that the endpoint (default: http://localhost:11434) is correct.

### Issue: Model not found in Ollama
**Solution**: Pull the model first using the "Pull New Model" button or run `ollama pull <model-name>` in terminal.

### Issue: API key not saving
**Solution**: Check browser localStorage permissions. Ensure API key is not empty before saving.

### Issue: Provider not working
**Solution**: Verify API key is correct and has sufficient permissions. Check provider status page for outages.

---

## Best Practices

1. **API Key Security**: Never expose API keys in client-side code. Use environment variables for server-side deployments.
2. **Model Selection**: Choose appropriate models based on task complexity and cost.
3. **Temperature Tuning**: Lower temperature (0.1-0.3) for factual tasks, higher (0.7-1.0) for creative tasks.
4. **Token Management**: Monitor token usage to control costs for paid providers.
5. **Local vs Cloud**: Use Ollama for privacy-sensitive tasks, cloud providers for better performance.
6. **Fallback Strategy**: Implement fallback to alternative providers if primary fails.

---

## Next Steps

After completing this module:
1. Test all LLM providers extensively
2. Create example workflows with different providers
3. Document provider-specific features
4. Add unit tests for each provider
5. Implement streaming responses for all providers
6. Add cost estimation for paid providers
7. Implement rate limiting and retry logic

---

## Additional Resources

### Ollama
- Official Website: https://ollama.com
- Documentation: https://github.com/ollama/ollama
- Model Library: https://ollama.com/library

### LiteLLM
- Documentation: https://docs.litellm.ai
- GitHub: https://github.com/BerriAI/litellm
- Supported Providers: https://docs.litellm.ai/docs/providers

### Other Providers
- Google Gemini: https://ai.google.dev
- OpenAI: https://platform.openai.com
- Anthropic: https://www.anthropic.com
- Cohere: https://cohere.com
