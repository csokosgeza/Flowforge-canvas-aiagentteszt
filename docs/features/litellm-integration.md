# LiteLLM Integration Guide

## Overview

This guide describes how to integrate LiteLLM into the NeuroFlow Canvas application using a proxy server. LiteLLM provides a unified interface to access 100+ LLMs through a single API.

## What is LiteLLM?

LiteLLM is a Python-based proxy server that provides:
- **Standardized completions** - Same API for all providers
- **Standardized embeddings** - Unified embedding interface
- **Streaming support** - Real-time response streaming
- **Multiple providers** - OpenAI, Cohere, Anthropic, Ollama, Mistral, AI21, Replicate, DeepInfra

## Architecture

```
NeuroFlow (Browser) → REST API → LiteLLM Proxy Server → Multiple LLM Providers
```

## Supported Providers

| Provider | Completion | Streaming | Embedding |
|----------|-----------|-----------|-----------|
| openai | ✅ | ✅ | ✅ |
| cohere | ✅ | ✅ | ❌ |
| anthropic | ✅ | ✅ | ❌ |
| ollama | ✅ | ✅ | ✅ |
| ai21 | ✅ | ✅ | ❌ |
| replicate | ✅ | ✅ | ❌ |
| deepinfra | ✅ | ✅ | ❌ |
| mistral | ✅ | ✅ | ✅ |

## Installation

### Step 1: Install Dependencies

The proxy server requires `express` and `cors` packages. These are already installed in the project.

```bash
npm install express cors --save-dev --legacy-peer-deps
```

### Step 2: Start LiteLLM Proxy Server

```bash
# Start proxy server on default port 4000
npm run proxy

# Or with custom port
PORT=4001 npm run proxy
```

### Step 3: Verify Proxy Server

```bash
# Test health endpoint
curl http://localhost:4000/health

# Should return: {"status":"ok","message":"LiteLLM Proxy Server is running"}
```

## Configuration

### Environment Variables

Set the following environment variables to use different LLM providers:

```bash
# OpenAI (required for OpenAI models)
set OPENAI_API_KEY=sk-...

# Anthropic (required for Anthropic models)
set ANTHROPIC_API_KEY=sk-ant-...

# Cohere (required for Cohere models)
set COHERE_API_KEY=...

# Ollama (required for Ollama models, default: http://localhost:11434)
set OLLAMA_BASE_URL=http://localhost:11434

# Custom port (optional, default: 4000)
set PORT=4000
```

**Note:** Only set the API keys for the providers you want to use. The proxy server will automatically route requests to the appropriate provider based on the model name.

## LiteLLM REST API Usage

### Basic Completion

```typescript
const response = await fetch('http://localhost:4000/v1/chat/completions', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer sk-...'  // Optional
  },
  body: JSON.stringify({
    model: 'gpt-3.5-turbo',
    messages: [{ role: 'user', content: 'Hello, how are you?' }],
    temperature: 0.7,
    max_tokens: 1000,
  }),
});

const data = await response.json();
const text = data.choices[0]?.message?.content;
```

### Streaming Completion

```typescript
const response = await fetch('http://localhost:4000/v1/chat/completions', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer sk-...'
  },
  body: JSON.stringify({
    model: 'gpt-3.5-turbo',
    messages: [{ role: 'user', content: 'Hello, how are you?' }],
    stream: true,
  }),
});

const reader = response.body.getReader();
const decoder = new TextDecoder();

while (true) {
  const { done, value } = await reader.read();
  if (done) break;

  const chunk = decoder.decode(value);
  const lines = chunk.split('\n');

  for (const line of lines) {
    if (line.startsWith('data: ')) {
      const data = line.slice(6);
      if (data === '[DONE]') continue;

      const parsed = JSON.parse(data);
      const content = parsed.choices[0]?.delta?.content || '';
      if (content) {
        console.log(content);
      }
    }
  }
}
```

### Model Format

LiteLLM uses a specific model format:
- **OpenAI**: `gpt-3.5-turbo`, `gpt-4`, etc.
- **Anthropic**: `claude-3-opus-20240229`, etc.
- **Cohere**: `command`, `command-light`, etc.
- **Ollama**: `ollama/llama2`, `ollama/mistral`, etc.
- **Mistral**: `mistral/mistral-tiny`, etc.

## Implementation Plan

### Step 1: Update types.ts

Add LiteLLM provider type and related interfaces:

```typescript
// Add to LLMProvider type
export type LLMProvider = 'gemini' | 'ollama' | 'openai' | 'anthropic' | 'cohere' | 'litellm';

// Add to UniversalAINodeData interface
export interface UniversalAINodeData extends NodeData {
  // ... existing fields
  provider?: LLMProvider;
  model?: string;
  
  // NEW: LiteLLM specific fields
  litellmApiUrl?: string;  // Custom LiteLLM proxy URL (default: http://localhost:4000)
  litellmApiKey?: string;  // LiteLLM API key (optional)
}
```

### Step 2: Create litellmService.ts

Create a new service for LiteLLM integration using REST API:

```typescript
// services/litellmService.ts
export interface LiteLLMConfig {
  apiUrl?: string; // LiteLLM proxy server URL (default: http://localhost:4000)
  apiKey?: string; // LiteLLM API key (optional)
}

export class LiteLLMService {
  private config: LiteLLMConfig;
  private defaultApiUrl: string = 'http://localhost:4000';

  constructor(config: LiteLLMConfig = {}) {
    this.config = config;
  }

  async generateText(
    model: string,
    prompt: string,
    options: {
      temperature?: number;
      maxTokens?: number;
      stream?: boolean;
      onChunk?: (chunk: string) => void;
    } = {}
  ): Promise<string> {
    const { temperature = 0.7, maxTokens = 1000, stream = false, onChunk } = options;

    if (stream && onChunk) {
      return this.generateTextStream(model, prompt, { temperature, maxTokens, onChunk });
    }

    const apiUrl = this.config.apiUrl || this.defaultApiUrl;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.config.apiKey) {
      headers['Authorization'] = `Bearer ${this.config.apiKey}`;
    }

    const requestBody = {
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature,
      max_tokens: maxTokens,
    };

    const response = await fetch(`${apiUrl}/v1/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify(requestBody),
    });

    const data = await response.json();
    return data.choices[0]?.message?.content || '';
  }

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

    if (this.config.apiKey) {
      headers['Authorization'] = `Bearer ${this.config.apiKey}`;
    }

    const requestBody = {
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature,
      max_tokens: maxTokens,
      stream: true,
    };

    const response = await fetch(`${apiUrl}/v1/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify(requestBody),
    });

    const reader = response.body.getReader();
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
            const parsed = JSON.parse(data);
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
  }

  async getAvailableModels(): Promise<string[]> {
    // Return a curated list of popular LiteLLM models
    return [
      // OpenAI models
      'gpt-4o',
      'gpt-4-turbo',
      'gpt-4',
      'gpt-3.5-turbo',
      
      // Anthropic models
      'claude-3-opus-20240229',
      'claude-3-sonnet-20240229',
      'claude-3-haiku-20240307',
      'claude-3-5-sonnet-20241022',
      
      // Cohere models
      'command',
      'command-light',
      'command-r-plus',
      'command-r',
      
      // Ollama models (via LiteLLM)
      'ollama/llama2',
      'ollama/mistral',
      'ollama/phi',
      'ollama/gemma',
      'ollama/qwen2',
      
      // Mistral models
      'mistral/mistral-large-latest',
      'mistral/mistral-medium-latest',
      'mistral/mistral-small-latest',
      'mistral/open-mistral-7b',
      
      // AI21 models
      'jamba-instruct',
      
      // Replicate models
      'replicate/meta/llama-2-70b-chat',
      'replicate/meta/llama-3-70b-instruct',
      
      // DeepInfra models
      'deepinfra/meta-llama/Llama-2-70b-chat-hf',
      'deepinfra/mistralai/Mistral-7B-Instruct-v0.2',
    ];
  }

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

  setConfig(config: Partial<LiteLLMConfig>): void {
    this.config = { ...this.config, ...config };
  }

  getConfig(): LiteLLMConfig {
    return { ...this.config };
  }

  isConfigured(): boolean {
    return !!this.config.apiKey || !!this.config.apiUrl;
  }
}

export const litellmService = new LiteLLMService();
```

### Step 3: Update unifiedLLMService.ts

Add LiteLLM provider support:

```typescript
// In unifiedLLMService.ts
import { litellmService } from './litellmService';

// Add 'litellm' to the provider switch
switch (provider) {
  case 'gemini':
    // ... existing code
  case 'ollama':
    // ... existing code
  case 'openai':
    // ... existing code
  case 'anthropic':
    // ... existing code
  case 'cohere':
    // ... existing code
  case 'litellm':  // NEW
    return await this.generateWithLiteLLM(prompt, config);

// Add generateWithLiteLLM method
private async generateWithLiteLLM(prompt: string, config: LLMConfig): Promise<LLMResponse> {
  const apiKey = secureStorageService.getAPIKey('litellm');
  const apiUrl = config.endpoint;
  
  litellmService.setConfig({
    apiKey: apiKey || undefined,
    apiUrl: apiUrl || undefined,
  });
  
  const temperature = config.parameters?.temperature ?? 0.7;
  const maxTokens = config.parameters?.maxTokens ?? 1000;
  
  const text = await litellmService.generateText(config.model, prompt, { temperature, maxTokens });
  
  return {
    text,
    usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
    model: config.model,
    provider: 'litellm'
  };
}

// Add 'litellm' to getAvailableModels
switch (provider) {
  case 'gemini':
    // ... existing code
  case 'ollama':
    // ... existing code
  case 'openai':
    // ... existing code
  case 'anthropic':
    // ... existing code
  case 'cohere':
    // ... existing code
  case 'litellm':  // NEW
    return await litellmService.getAvailableModels();
  default:
    return [];
}
```

### Step 4: Update UniversalAINode.tsx

Add LiteLLM provider option and new fields:

```typescript
// Add LiteLLM to provider options
<select
  value={provider}
  onChange={(e) => updateNodeData(id, { provider: e.target.value as LLMProvider })}
  className="w-full bg-gray-700/50 border border-gray-600 rounded px-2 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500"
>
  <option value="gemini">Gemini (Google)</option>
  <option value="ollama">Ollama (Local)</option>
  <option value="openai">OpenAI</option>
  <option value="anthropic">Anthropic</option>
  <option value="cohere">Cohere</option>
  <option value="litellm">LiteLLM (Multi-Provider)</option>  // NEW
</select>

// Add LiteLLM specific fields (only show when provider is 'litellm')
{provider === 'litellm' && (
  <div className="mt-4 p-3 bg-indigo-900/30 border border-indigo-500/30 rounded-lg">
    <div className="flex items-center gap-2 mb-2">
      <span className="text-indigo-400 font-semibold text-sm">LiteLLM Configuration</span>
    </div>
    
    <div className="mb-3">
      <label className="text-xs text-gray-400 block mb-1">
        LiteLLM API URL (optional):
      </label>
      <input
        type="text"
        value={litellmApiUrl}
        onChange={(e) => {
          setLitellmApiUrl(e.target.value);
          updateNodeData(id, { litellmApiUrl: e.target.value });
        }}
        className="w-full bg-gray-700/50 border border-gray-600 rounded px-2 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500"
        placeholder="http://localhost:4000"
      />
      <p className="text-xs text-gray-500 mt-1">
        Default: http://localhost:4000
      </p>
    </div>
    
    <div className="mb-3">
      <label className="text-xs text-gray-400 block mb-1">
        LiteLLM API Key (optional):
      </label>
      <input
        type="password"
        value={litellmApiKey}
        onChange={(e) => {
          setLitellmApiKey(e.target.value);
          updateNodeData(id, { litellmApiKey: e.target.value });
        }}
        className="w-full bg-gray-700/50 border border-gray-600 rounded px-2 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500"
        placeholder="sk-..."
      />
      <p className="text-xs text-gray-500 mt-1">
        Only required if proxy server has authentication
      </p>
    </div>
  </div>
)}

// Add documentation icon with tooltip
<div className="absolute top-2 right-8 flex items-center gap-1">
  {provider === 'litellm' && (
    <a
      href="https://docs.litellm.ai/docs/supported"
      target="_blank"
      rel="noopener noreferrer"
      className="text-gray-400 hover:text-blue-400 transition-colors"
      title="View LiteLLM supported models"
    >
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    </a>
  )}
</div>
```

### Step 5: Update APIKeyManager

Add LiteLLM API key support:

```typescript
// In APIKeyManager, add LiteLLM to the key types
const PROVIDER_NAMES: Record<LLMProvider, string> = {
  gemini: 'Google Gemini',
  ollama: 'Ollama (Local - No API Key Needed)',
  litellm: 'LiteLLM (Multi-Provider)',  // NEW
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  cohere: 'Cohere'
};

const PROVIDER_URLS: Record<LLMProvider, string> = {
  gemini: 'https://makersuite.google.com/app/apikey',
  ollama: 'https://ollama.com',
  litellm: 'https://docs.litellm.ai/docs/supported',  // NEW
  openai: 'https://platform.openai.com/api-keys',
  anthropic: 'https://console.anthropic.com/',
  cohere: 'https://dashboard.cohere.com/api-keys'
};
```

### Step 6: Update App.tsx

Add LiteLLM API key field to the API key manager modal:

```typescript
// Add LiteLLM API key input
<div className="space-y-4">
  {/* ... existing key inputs ... */}
  
  <div>
    <label className="text-sm text-gray-300">LiteLLM API Key (optional):</label>
    <input
      type="password"
      value={apiKeys.litellm || ''}
      onChange={(e) => setApiKeys({ ...apiKeys, litellm: e.target.value })}
      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white focus:outline-none focus:border-blue-500"
      placeholder="sk-..."
    />
    <p className="text-xs text-gray-500 mt-1">
      Only required if LiteLLM proxy server has authentication enabled
    </p>
  </div>
</div>
```

## LiteLLM Documentation Link

The documentation icon should link to:
- **Supported Models**: https://docs.litellm.ai/docs/supported
- **Getting Started**: https://docs.litellm.ai/docs/
- **GitHub**: https://github.com/BerriAI/litellm

## Quick Start

### 1. Install and Start LiteLLM Proxy Server

```bash
# Install globally
npm install -g litellm

# Start proxy server
litellm --port 4000
```

### 2. Configure LiteLLM in NeuroFlow

1. Add a UniversalAI node to the canvas
2. Select "LiteLLM (Multi-Provider)" as provider
3. Optionally set API URL (default: http://localhost:4000)
4. Optionally set API Key (if proxy server has authentication)
5. Select a model from the available models list
6. Run text generation

### 3. Test with Different Models

```typescript
// OpenAI
model: 'gpt-4'

// Anthropic
model: 'claude-3-opus-20240229'

// Cohere
model: 'command-r-plus'

// Ollama (requires Ollama running locally)
model: 'ollama/llama2'
```

## Testing Checklist

- [ ] Install LiteLLM proxy server globally
- [ ] Start LiteLLM proxy server on port 4000
- [ ] Verify proxy server health endpoint
- [ ] Create litellmService.ts with REST API calls
- [ ] Update types.ts with LiteLLM provider
- [ ] Update unifiedLLMService with LiteLLM support
- [ ] Add LiteLLM provider to UniversalAINode selector
- [ ] Add LiteLLM API URL and API Key fields
- [ ] Add documentation icon with tooltip
- [ ] Update APIKeyManager with LiteLLM key
- [ ] Test text generation with LiteLLM
- [ ] Test streaming with LiteLLM
- [ ] Test multiple models (OpenAI, Anthropic, Cohere, Ollama)
- [ ] Verify API key storage and encryption

## Common Issues

### Issue: Proxy Server Not Running

**Solution**: Ensure the LiteLLM proxy server is running on the specified port (default: 4000).

```bash
# Check if server is running
curl http://localhost:4000/health

# Start server if not running
litellm --port 4000
```

### Issue: CORS Errors

**Solution**: If using a custom LiteLLM proxy URL, ensure CORS is properly configured on the proxy server. Add the following to your `config.yaml`:

```yaml
litellm_settings:
  drop_params: true
  set_verbose: false
```

### Issue: Model Not Found

**Solution**: Verify the model name follows the LiteLLM format (e.g., `ollama/llama2` for Ollama models). Check the [supported models documentation](https://docs.litellm.ai/docs/supported).

### Issue: API Key Not Working

**Solution**: Ensure the API key is properly stored in the encrypted storage and passed to the LiteLLM service. Verify the API key format is correct for the provider.

### Issue: Connection Refused

**Solution**: Check that the LiteLLM proxy server is running and accessible. Ensure the API URL is correct and the port is not blocked by a firewall.

## Advanced Configuration

### Custom Model List

Create a `config.yaml` file to define custom models:

```yaml
model_list:
  - model_name: my-custom-model
    litellm_params:
      model: openai/gpt-4
      api_key: os.environ/OPENAI_API_KEY
      api_base: https://api.openai.com/v1
```

Start with custom config:

```bash
litellm --config config.yaml --port 4000
```

### Multiple Proxy Servers

You can run multiple LiteLLM proxy servers on different ports:

```bash
# Server 1 for OpenAI
litellm --config openai-config.yaml --port 4000

# Server 2 for Anthropic
litellm --config anthropic-config.yaml --port 4001
```

Then specify the API URL in the NeuroFlow node configuration.

### Docker Deployment

For production deployment, use Docker:

```bash
docker run -p 4000:4000 \
  -e OPENAI_API_KEY=sk-... \
  -e ANTHROPIC_API_KEY=sk-ant-... \
  ghcr.io/berriai/litellm:main
```

## Next Steps

1. Install LiteLLM proxy server globally
2. Start LiteLLM proxy server on port 4000
3. Create the litellmService.ts file with REST API calls
4. Update types.ts
5. Update unifiedLLMService.ts
6. Update UniversalAINode.tsx
7. Update APIKeyManager
8. Test the integration with different models
9. Configure custom models if needed
10. Deploy to production using Docker if required

## References

- [LiteLLM Documentation](https://docs.litellm.ai/)
- [LiteLLM GitHub](https://github.com/BerriAI/litellm)
- [Supported Models](https://docs.litellm.ai/docs/supported)
- [Configuration Guide](https://docs.litellm.ai/docs/config)
