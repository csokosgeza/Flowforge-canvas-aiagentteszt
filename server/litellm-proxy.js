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
 * - Groq (requires GROQ_API_KEY)
 * - Moonshot AI (requires MOONSHOTAI_API_KEY)
 * - Ollama (requires OLLAMA_BASE_URL, default: http://localhost:11434)
 */

import express from 'express';
import cors from 'cors';

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'LiteLLM Proxy Server is running' });
});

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
    
    // Groq models (including Moonshot AI via Groq)
    { id: 'groq/llama-3.1-8b-instant', object: 'model', owned_by: 'groq' },
    { id: 'groq/llama-3.1-70b-versatile', object: 'model', owned_by: 'groq' },
    { id: 'groq/llama3-8b-8192', object: 'model', owned_by: 'groq' },
    { id: 'groq/llama3-70b-8192', object: 'model', owned_by: 'groq' },
    { id: 'groq/llama2-70b-4096', object: 'model', owned_by: 'groq' },
    { id: 'groq/mixtral-8x7b-32768', object: 'model', owned_by: 'groq' },
    { id: 'groq/gemma-7b-it', object: 'model', owned_by: 'groq' },
    { id: 'groq/moonshotai/kimi-k2-instruct', object: 'model', owned_by: 'groq' },
    { id: 'groq/qwen/qwen3-32b', object: 'model', owned_by: 'groq' },
    
    // Moonshot AI models (direct)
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

// Chat completions endpoint
app.post('/v1/chat/completions', async (req, res) => {
  try {
    const { model, messages, temperature = 0.7, max_tokens = 1000, stream = false, api_keys = {} } = req.body;
    
    if (!model || !messages) {
      return res.status(400).json({ error: 'Missing required fields: model, messages' });
    }
    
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
    } else if (model.startsWith('groq/')) {
      provider = 'groq';
      providerModel = model.replace('groq/', '');
    } else if (model.startsWith('moonshotai/')) {
      provider = 'moonshotai';
      providerModel = model.replace('moonshotai/', '');
    } else if (model.startsWith('ollama/')) {
      provider = 'ollama';
      providerModel = model.replace('ollama/', '');
    } else {
      return res.status(400).json({ error: `Unknown model: ${model}` });
    }
    
    // Route to appropriate provider with API keys from request
    switch (provider) {
      case 'openai':
        await handleOpenAI(req, res, providerModel, messages, temperature, max_tokens, stream, api_keys);
        break;
      case 'anthropic':
        await handleAnthropic(req, res, providerModel, messages, temperature, max_tokens, stream, api_keys);
        break;
      case 'cohere':
        await handleCohere(req, res, providerModel, messages, temperature, max_tokens, stream, api_keys);
        break;
      case 'groq':
        await handleGroq(req, res, providerModel, messages, temperature, max_tokens, stream, api_keys);
        break;
      case 'moonshotai':
        await handleMoonshotAI(req, res, providerModel, messages, temperature, max_tokens, stream, api_keys);
        break;
      case 'ollama':
        await handleOllama(req, res, providerModel, messages, temperature, max_tokens, stream, api_keys);
        break;
      default:
        res.status(400).json({ error: `Unsupported provider: ${provider}` });
    }
  } catch (error) {
    console.error('Error in chat completions:', error);
    res.status(500).json({ error: error.message });
  }
});

// OpenAI handler
async function handleOpenAI(req, res, model, messages, temperature, max_tokens, stream, api_keys = {}) {
  // Use API key from request or fall back to environment variable
  const apiKey = api_keys.openai || process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(400).json({ error: 'OpenAI API key is required. Please add it in the API Key Manager.' });
  }
  
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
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
    res.json(data);
  }
}

// Anthropic handler
async function handleAnthropic(req, res, model, messages, temperature, max_tokens, stream, api_keys = {}) {
  // Use API key from request or fall back to environment variable
  const apiKey = api_keys.anthropic || process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(400).json({ error: 'Anthropic API key is required. Please add it in API Key Manager.' });
  }
  
  // Convert OpenAI format to Anthropic format
  const systemMessage = messages.find(m => m.role === 'system');
  const userMessages = messages.filter(m => m.role !== 'system');
  
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      system: systemMessage?.content || '',
      messages: userMessages.map(m => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content,
      })),
      max_tokens,
      temperature,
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
    
    // Convert Anthropic format to OpenAI format
    const openaiFormat = {
      id: data.id,
      object: 'chat.completion',
      created: Math.floor(Date.now() / 1000),
      model,
      choices: [{
        index: 0,
        message: {
          role: 'assistant',
          content: data.content[0]?.text || '',
        },
        finish_reason: data.stop_reason,
      }],
      usage: {
        prompt_tokens: data.usage?.input_tokens || 0,
        completion_tokens: data.usage?.output_tokens || 0,
        total_tokens: (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0),
      },
    };
    
    res.json(openaiFormat);
  }
}

// Cohere handler
async function handleCohere(req, res, model, messages, temperature, max_tokens, stream, api_keys = {}) {
  // Use API key from request or fall back to environment variable
  const apiKey = api_keys.cohere || process.env.COHERE_API_KEY;
  if (!apiKey) {
    return res.status(400).json({ error: 'Cohere API key is required. Please add it in API Key Manager.' });
  }
  
  const response = await fetch(`https://api.cohere.ai/v1/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      message: messages[messages.length - 1].content,
      chat_history: messages.slice(0, -1).map(m => ({
        role: m.role === 'assistant' ? 'CHATBOT' : 'USER',
        message: m.content,
      })),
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
    
    // Convert Cohere format to OpenAI format
    const openaiFormat = {
      id: data.generation_id || 'chatcmpl-' + Date.now(),
      object: 'chat.completion',
      created: Math.floor(Date.now() / 1000),
      model,
      choices: [{
        index: 0,
        message: {
          role: 'assistant',
          content: data.text || '',
        },
        finish_reason: data.finish_reason || 'stop',
      }],
      usage: {
        prompt_tokens: data.meta?.billed_units?.input_tokens || 0,
        completion_tokens: data.meta?.billed_units?.output_tokens || 0,
        total_tokens: (data.meta?.billed_units?.input_tokens || 0) + (data.meta?.billed_units?.output_tokens || 0),
      },
    };
    
    res.json(openaiFormat);
  }
}

// Groq handler (including Moonshot AI via Groq)
async function handleGroq(req, res, model, messages, temperature, max_tokens, stream, api_keys = {}) {
  // Use API key from request or fall back to environment variable
  const apiKey = api_keys.litellm || api_keys.groq || process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(400).json({ error: 'Groq API key is required. Please add it in API Key Manager (LiteLLM field).' });
  }
  
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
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
    
    // Groq already returns OpenAI-compatible format
    res.json(data);
  }
}

// Moonshot AI handler
async function handleMoonshotAI(req, res, model, messages, temperature, max_tokens, stream, api_keys = {}) {
  // Use API key from request or fall back to environment variable
  const apiKey = api_keys.litellm || api_keys.moonshotai || process.env.MOONSHOTAI_API_KEY;
  if (!apiKey) {
    return res.status(400).json({ error: 'Moonshot AI API key is required. Please add it in API Key Manager (LiteLLM field).' });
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

// Ollama handler
async function handleOllama(req, res, model, messages, temperature, max_tokens, stream, api_keys = {}) {
  const baseUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
  
  const response = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages,
      stream,
      options: {
        temperature,
        num_predict: max_tokens,
      },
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
      
      // Convert Ollama format to OpenAI format
      try {
        const ollamaChunk = JSON.parse(chunk);
        if (ollamaChunk.message?.content) {
          const openaiChunk = {
            id: 'chatcmpl-' + Date.now(),
            object: 'chat.completion.chunk',
            created: Math.floor(Date.now() / 1000),
            model,
            choices: [{
              index: 0,
              delta: {
                content: ollamaChunk.message.content,
              },
              finish_reason: ollamaChunk.done ? 'stop' : null,
            }],
          };
          res.write(`data: ${JSON.stringify(openaiChunk)}\n\n`);
        }
      } catch (e) {
        // Skip invalid JSON
      }
    }
    
    res.write('data: [DONE]\n\n');
    res.end();
  } else {
    const data = await response.json();
    
    // Convert Ollama format to OpenAI format
    const openaiFormat = {
      id: 'chatcmpl-' + Date.now(),
      object: 'chat.completion',
      created: Math.floor(Date.now() / 1000),
      model,
      choices: [{
        index: 0,
        message: {
          role: 'assistant',
          content: data.message?.content || '',
        },
        finish_reason: 'stop',
      }],
      usage: {
        prompt_tokens: data.prompt_eval_count || 0,
        completion_tokens: data.eval_count || 0,
        total_tokens: (data.prompt_eval_count || 0) + (data.eval_count || 0),
      },
    };
    
    res.json(openaiFormat);
  }
}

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
  console.log(`  GROQ_API_KEY: ${process.env.GROQ_API_KEY ? '✓ Set' : '✗ Not set'}`);
  console.log(`  MOONSHOTAI_API_KEY: ${process.env.MOONSHOTAI_API_KEY ? '✓ Set' : '✗ Not set'}`);
  console.log(`  OLLAMA_BASE_URL: ${process.env.OLLAMA_BASE_URL || 'http://localhost:11434'}`);
});
