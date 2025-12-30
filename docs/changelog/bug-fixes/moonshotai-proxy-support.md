# Moonshot AI Proxy Support Fix

## Problem

The user is trying to use the `moonshotai/kimi-k2-instruct-0905` model, but the LiteLLM proxy server doesn't support the Moonshot AI provider.

**Error:**
```
LiteLLM API error: 400 - {"error":"Unknown model: moonshotai/kimi-k2-instruct-0905"}
```

## Solution

Update the LiteLLM proxy server (`server/litellm-proxy.js`) to support Moonshot AI models.

### Required Changes

#### 1. Update `/v1/models` endpoint (around line 32-61)

Add Moonshot AI models to the model list:

```javascript
// List available models
app.get('/v1/models', (req, res) => {
  const models = [
    // OpenAI models
    { id: 'gpt-4o', object: 'model', owned_by: 'openai' },
    { id: 'gpt-4-turbo', object: 'model', owned_by: 'openai' },
    { id: 'gpt-4', object: 'model', owned_by: 'openai' },
    { id: 'gpt-3.5-turbo', object: 'model', owned_by: 'openai' },
    
    // Anthropic models
    { id: 'claude-3-opus-20240229', object: 'model', owned_by: 'anthropic' },
    { id: 'claude-3-sonnet-20240229', object: 'model', owned_by: 'anthropic' },
    { id: 'claude-3-haiku-20240307', object: 'model', owned_by: 'anthropic' },
    { id: 'claude-3-5-sonnet-20241022', object: 'model', owned_by: 'anthropic' },
    
    // Cohere models
    { id: 'command', object: 'model', owned_by: 'cohere' },
    { id: 'command-light', object: 'model', owned_by: 'cohere' },
    { id: 'command-r-plus', object: 'model', owned_by: 'cohere' },
    { id: 'command-r', object: 'model', owned_by: 'cohere' },
    
    // Moonshot AI models (NEW)
    { id: 'moonshotai/kimi-k2-instruct-0905', object: 'model', owned_by: 'moonshotai' },
    { id: 'moonshotai/kimi-k2-instruct-0904', object: 'model', owned_by: 'moonshotai' },
    { id: 'moonshotai/kimi-k2-instruct-0903', object: 'model', owned_by: 'moonshotai' },
    { id: 'moonshotai/kimi-k2-instruct-0902', object: 'model', owned_by: 'moonshotai' },
    
    // Ollama models
    { id: 'ollama/llama2', object: 'model', owned_by: 'ollama' },
    { id: 'ollama/mistral', object: 'model', owned_by: 'ollama' },
    { id: 'ollama/phi', object: 'model', owned_by: 'ollama' },
    { id: 'ollama/gemma', object: 'model', owned_by: 'ollama' },
    { id: 'ollama/qwen2', object: 'model', owned_by: 'ollama' },
  ];
  
  res.json({ object: 'list', data: models });
});
```

#### 2. Update provider detection logic (around line 72-90)

Add Moonshot AI provider detection:

```javascript
// Determine provider based on model name
let provider;
let providerModel;

if (model.startsWith('gpt-') || model.startsWith('o1-')) {
  provider = 'openai';
  providerModel = model;
} else if (model.startsWith('claude-')) {
  provider = 'anthropic';
  providerModel = model;
} else if (model.startsWith('command') || model.startsWith('embed-')) {
  provider = 'cohere';
  providerModel = model;
} else if (model.startsWith('moonshotai/')) {
  provider = 'moonshotai';
  providerModel = model.replace('moonshotai/', '');
} else if (model.startsWith('ollama/')) {
  provider = 'ollama';
  providerModel = model.replace('ollama/', '');
} else {
  return res.status(400).json({ error: `Unknown model: ${model}` });
}
```

#### 3. Add Moonshot AI case to switch statement (around line 92-108)

Add Moonshot AI handler:

```javascript
// Route to appropriate provider
switch (provider) {
  case 'openai':
    await handleOpenAI(req, res, providerModel, messages, temperature, max_tokens, stream);
    break;
  case 'anthropic':
    await handleAnthropic(req, res, providerModel, messages, temperature, max_tokens, stream);
    break;
  case 'cohere':
    await handleCohere(req, res, providerModel, messages, temperature, max_tokens, stream);
    break;
  case 'moonshotai':
    await handleMoonshotAI(req, res, providerModel, messages, temperature, max_tokens, stream);
    break;
  case 'ollama':
    await handleOllama(req, res, providerModel, messages, temperature, max_tokens, stream);
    break;
  default:
    res.status(400).json({ error: `Unsupported provider: ${provider}` });
}
```

#### 4. Add Moonshot AI handler function (add after Cohere handler, around line 305)

Add the Moonshot AI handler:

```javascript
// Moonshot AI handler
async function handleMoonshotAI(req, res, model, messages, temperature, max_tokens, stream) {
  const apiKey = process.env.MOONSHOTAI_API_KEY;
  if (!apiKey) {
    return res.status(400).json({ error: 'MOONSHOTAI_API_KEY environment variable is required' });
  }
  
  const response = await fetch('https://api.moonshot.cn/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature,
      max_tokens,
      stream,
    }),
  });
  
  if (stream) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      
      const chunk = decoder.decode(value);
      res.write(chunk);
    }
    
    res.end();
  } else {
    const data = await response.json();
    
    // Moonshot AI already returns OpenAI-compatible format
    res.json(data);
  }
}
```

#### 5. Update server startup message (around line 401-405)

Add Moonshot AI API key status:

```javascript
// Start server
app.listen(PORT, () => {
  console.log(`LiteLLM Proxy Server is running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`API endpoint: http://localhost:${PORT}/v1/chat/completions`);
  console.log(`Models endpoint: http://localhost:${PORT}/v1/models`);
  console.log('\nEnvironment variables:');
  console.log(`  OPENAI_API_KEY: ${process.env.OPENAI_API_KEY ? '✓ Set' : '✗ Not set'}`);
  console.log(`  ANTHROPIC_API_KEY: ${process.env.ANTHROPIC_API_KEY ? '✓ Set' : '✗ Not set'}`);
  console.log(`  COHERE_API_KEY: ${process.env.COHERE_API_KEY ? '✓ Set' : '✗ Not set'}`);
  console.log(`  MOONSHOTAI_API_KEY: ${process.env.MOONSHOTAI_API_KEY ? '✓ Set' : '✗ Not set'}`);
  console.log(`  OLLAMA_BASE_URL: ${process.env.OLLAMA_BASE_URL || 'http://localhost:11434'}`);
});
```

#### 6. Update documentation comment (around line 9-14)

Add Moonshot AI to supported providers:

```javascript
/**
 * Simple LiteLLM Proxy Server
 * This server provides a unified interface to multiple LLM providers
 * 
 * Usage: node server/litellm-proxy.js
 * 
 * Default port: 4000
 * 
 * Supported providers:
 * - OpenAI (requires OPENAI_API_KEY)
 * - Anthropic (requires ANTHROPIC_API_KEY)
 * - Cohere (requires COHERE_API_KEY)
 * - Moonshot AI (requires MOONSHOTAI_API_KEY)
 * - Ollama (requires OLLAMA_BASE_URL, default: http://localhost:11434)
 */
```

## Moonshot AI API Information

- **API URL**: https://api.moonshot.cn/v1/chat/completions
- **Documentation**: https://platform.moonshot.cn/docs
- **Models**:
  - `kimi-k2-instruct-0905` (latest)
  - `kimi-k2-instruct-0904`
  - `kimi-k2-instruct-0903`
  - `kimi-k2-instruct-0902`

## Usage

1. Set the `MOONSHOTAI_API_KEY` environment variable:
   ```bash
   export MOONSHOTAI_API_KEY=your_api_key_here
   ```

2. Restart the proxy server:
   ```bash
   node server/litellm-proxy.js
   ```

3. The Moonshot AI models will now be available in the model list.

## Testing

Test the Moonshot AI integration:

```bash
curl -X POST http://localhost:4000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{
    "model": "moonshotai/kimi-k2-instruct-0905",
    "messages": [{"role": "user", "content": "Hello!"}],
    "temperature": 0.7,
    "max_tokens": 100
  }'
```
