import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { Handle, Position, NodeProps, useReactFlow, useEdges } from 'reactflow';
import { marked } from 'marked';
import {
  generateText,
  analyzeVision,
  generateImage
} from '../../services/geminiService';
import type {
  NodeData,
  AIMode,
  AspectRatio,
  FileData,
  VariableMap,
  LLMProvider,
  LLMConfig,
  LLMModel,
  UniversalAINodeData
} from '../../types';
import { resolveAllVariables, resolveTemplate } from '../../utils/variableResolver';
import { unifiedLLMService } from '../../services/unifiedLLMService';
import { ollamaService } from '../../services/ollamaService';
import { secureStorageService } from '../../services/secureStorageService';
import VariablePicker from '../VariablePicker';
import ResizableNodeWrapper from './ResizableNodeWrapper';
import '../../styles/glassmorphism.css';

export default function UniversalAINode({ data, id, selected }: NodeProps<UniversalAINodeData>) {
  const [mode, setMode] = useState<AIMode>(() => {
    // Initialize mode from data.nodeType, default to 'text' if invalid
    const validModes: AIMode[] = ['text', 'vision', 'image'];
    const nodeType = data.nodeType as AIMode;
    return validModes.includes(nodeType) ? nodeType : 'text';
  });
  const [prompt, setPrompt] = useState(data.prompt || '');
  const [isEditingLabel, setIsEditingLabel] = useState(false);
  const [labelValue, setLabelValue] = useState(data.label || 'AI Processor');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(data.aspectRatio || '1:1');
  const [useSearch, setUseSearch] = useState(data.useSearch || false);
  const [syncEnabled, setSyncEnabled] = useState(data.syncEnabled || false);
  const [loading, setLoading] = useState(data.loading || false);
  const [error, setError] = useState(data.error || '');
  const [preview, setPreview] = useState(data.value || '');
  const [sources, setSources] = useState(data.sources || []);
  const [insertPosition, setInsertPosition] = useState<number | null>(null);
  const [showVariablePicker, setShowVariablePicker] = useState(false);
  const [pickerPosition, setPickerPosition] = useState({ x: 0, y: 0 });
  const [collapsed, setCollapsed] = useState(data.collapsed || false);
  const [contentMinHeight, setContentMinHeight] = useState(450);
  const promptRef = useRef<HTMLTextAreaElement>(null);
 
  // Multi-LLM support
  const [provider, setProvider] = useState<LLMProvider>((data.provider as LLMProvider) || 'gemini');
  const [model, setModel] = useState(data.model || 'gemini-3-flash-preview');
  const [availableModels, setAvailableModels] = useState<LLMModel[]>([]);
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(2048);
  const [ollamaAvailable, setOllamaAvailable] = useState(false);
   
  // LiteLLM specific state
  const [litellmApiUrl, setLitellmApiUrl] = useState(data.litellmApiUrl || '');
  const [litellmApiKey, setLitellmApiKey] = useState(data.litellmApiKey || '');
  const [refreshingModels, setRefreshingModels] = useState(false);
 
  const { getNodes, getEdges } = useReactFlow();
  const edges = useEdges();
  
  // Track edge count changes to force re-render
  const edgeCount = edges.filter(e => e.target === id).length;
 
  // Load available models on mount and when provider changes
  useEffect(() => {
    loadModels();
    checkOllamaAvailability();
  }, [provider]);
 
  // Refresh models when LiteLLM API URL changes
  useEffect(() => {
    if (provider === 'litellm' && litellmApiUrl) {
      loadModels();
    }
  }, [litellmApiUrl]);
 
  const loadModels = async () => {
    try {
      setRefreshingModels(true);
      console.log('[UniversalAINode] Loading models for provider:', provider);
      const models = await unifiedLLMService.getAvailableModels(provider);
      console.log('[UniversalAINode] Loaded models:', models);
      setAvailableModels(models);
      
      // Set default model if current model not in list
      if (models.length > 0 && !models.find(m => m.id === model)) {
        console.log('[UniversalAINode] Setting default model:', models[0].id);
        setModel(models[0].id);
      }
    } catch (error) {
      console.error('[UniversalAINode] Failed to load models:', error);
    } finally {
      setRefreshingModels(false);
    }
  };
 
  const checkOllamaAvailability = async () => {
    const available = await ollamaService.checkAvailability();
    setOllamaAvailable(available);
  };
   
  // Resolve variables from connected nodes and global variables
  const variables = useMemo<VariableMap>(() => {
    return resolveAllVariables(id, getNodes() as any, edges as any);
  }, [id, edges, getNodes, edgeCount]);

  // Force re-render when edges change to update RUN button state
  useEffect(() => {
    // This effect runs whenever edges change, ensuring the component re-renders
    // and the RUN button state is updated based on connected variables
  }, [edges]);

  // Kiszámoljuk a tartalom minimális magasságát
  const calculateContentMinHeight = useCallback(() => {
    if (collapsed) {
      // Ha összecsukva, csak a header magassága (~45px)
      return 45;
    }

    let minHeight = 0;

    // Header: ~45px
    minHeight += 45;

    // Mode selector: ~40px (label + select)
    minHeight += 150;

    // Provider selector (csak text mode): ~40px
    if (mode === 'text') {
      minHeight += 40;

      // Model selector (nem Gemini): ~40px
      if (provider !== 'gemini') {
        minHeight += 40;

        // LiteLLM specific fields: ~80px
        if (provider === 'litellm') {
          minHeight += 180;
        }

        // Advanced Parameters (Ollama, OpenAI, Anthropic, Cohere): ~100px
        if (provider === 'openai' || provider === 'anthropic' || provider === 'cohere') {
          minHeight += 100;
        }

        // Ollama Model Management: ~120px
        if (provider === 'ollama') {
          minHeight += 360;
        }
      }
    }

    // Mode-specific options: ~40px
    minHeight += 40;

    // Connected Variables: ~30px (ha vannak változók)
    if (Object.keys(variables).length > 0) {
      minHeight += 30;
    }

    // Prompt: ~100px (h-24 = 6 * 16px + padding)
    minHeight += 100;

    // RUN button: ~40px
    minHeight += 40;

    // Error: ~30px (ha van hiba)
    if (error) {
      minHeight += 30;
    }

    // Preview: ~200px (ha van preview)
    if (preview) {
      minHeight += 200;
    }

    // Sources: ~30px (ha vannak források)
    if (sources && sources.length > 0) {
      minHeight += 30;
    }

    // Content padding: 32px (16px * 2)
    minHeight += 32;

    // Border/box-shadow: ~4px
    minHeight += 4;

    return minHeight;
  }, [collapsed, mode, provider, variables, error, preview, sources]);

  // Frissítjük a tartalom minimális magasságát, amikor a releváns állapotok változnak
  useEffect(() => {
    setContentMinHeight(calculateContentMinHeight());
  }, [collapsed, mode, provider, calculateContentMinHeight]);
 
  // Insert variable into prompt
  const handleInsertVariable = useCallback((label: string) => {
    if (promptRef.current) {
      const textarea = promptRef.current;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const text = prompt;
      const variable = `{{${label}}`;
       
      const newPrompt = text.substring(0, start) + variable + text.substring(end);
      setPrompt(newPrompt);
       
      // Update data
      if (data.onDataUpdate) {
        data.onDataUpdate(id, { prompt: newPrompt });
      }
       
      // Restore cursor position
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start + variable.length, start + variable.length);
      }, 0);
    }
  }, [prompt, id, data]);
 
  // Resolve variables in prompt
  const resolvePrompt = useCallback((text: string): string => {
    return text.replace(/\{\{(\w+)\}\}/g, (match, label) => {
      const value = variables[label];
      if (typeof value === 'string') {
        return value;
      } else if (Array.isArray(value)) {
        // For files, include metadata
        return value.map(f => `[File: ${f.name}]`).join(', ');
      }
      return match;
    });
  }, [variables]);
 
  // Check if API key is available for the selected provider/model
  const checkAPIKeyAvailability = useCallback((): { available: boolean; provider: string; message: string } => {
    if (provider === 'gemini' || provider === 'ollama') {
      return { available: true, provider, message: '' };
    }
     
    try {
      const keys = secureStorageService.getAllLiteLLMKeys();
      let requiredKey: string | null = null;
       
      if (model.startsWith('openai/')) {
        requiredKey = 'openai';
      } else if (model.startsWith('anthropic/')) {
        requiredKey = 'anthropic';
      } else if (model.startsWith('cohere/')) {
        requiredKey = 'cohere';
      } else if (model.startsWith('groq/')) {
        requiredKey = 'groq';
      } else if (model.startsWith('moonshotai/')) {
        requiredKey = 'moonshotai';
      } else if (model.startsWith('google/')) {
        requiredKey = 'google';
      } else if (model.startsWith('mistral/')) {
        requiredKey = 'mistral';
      } else if (model.startsWith('ollama/')) {
        requiredKey = 'ollama';
      } else if (model.startsWith('ai21/')) {
        requiredKey = 'ai21';
      } else if (model.startsWith('replicate/')) {
        requiredKey = 'replicate';
      } else if (model.startsWith('deepinfra/')) {
        requiredKey = 'deepinfra';
      } else if (model.startsWith('together_ai/')) {
        requiredKey = 'together_ai';
      } else if (model.startsWith('huggingface/')) {
        requiredKey = 'huggingface';
      }
       
      if (requiredKey) {
        const apiKey = keys.get(requiredKey);
        if (!apiKey) {
          return {
            available: false,
            provider: requiredKey,
            message: `${requiredKey.toUpperCase()} API key is missing. Please add it in the API Key Manager (LiteLLM section).`
          };
        }
      }
       
      return { available: true, provider, message: '' };
    } catch (error) {
      console.warn('[UniversalAINode] Failed to check API key availability:', error);
      return { available: true, provider, message: '' };
    }
  }, [provider, model]);
   
  // Handle RUN
  const handleRun = useCallback(async () => {
    setLoading(true);
    setError('');
    setPreview('');
    setSources([]);
   
    // Check API key availability for LiteLLM providers
    if (provider === 'litellm') {
      const keyCheck = checkAPIKeyAvailability();
      if (!keyCheck.available) {
        setError(keyCheck.message);
        if (data.onDataUpdate) {
          data.onDataUpdate(id, { error: keyCheck.message, loading: false });
        }
        return;
      }
    }
   
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { loading: true, error: '', value: '', sources: [] });
    }
 
    try {
      // If prompt is empty, try to use the first connected variable as the prompt
      let finalPrompt = prompt;
      if (!finalPrompt.trim() && Object.keys(variables).length > 0) {
        const firstVariableKey = Object.keys(variables)[0];
        const firstVariableValue = variables[firstVariableKey];
        if (typeof firstVariableValue === 'string') {
          finalPrompt = firstVariableValue;
        }
      }
      
      const resolvedPrompt = resolvePrompt(finalPrompt);
 
      // For text mode with non-Gemini providers, use unified service
      if (mode === 'text' && provider !== 'gemini') {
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
        console.log('[UniversalAINode] Generated text length:', result.text.length);
        console.log('[UniversalAINode] First 200 chars:', result.text.substring(0, 200));
        if (result.usage) {
          console.log('Token usage:', result.usage);
        }

        if (data.onDataUpdate) {
          console.log('[UniversalAINode] Calling onDataUpdate with value');
          data.onDataUpdate(id, {
            value: result.text,
            loading: false
          });
        }
      } else {
        // Use existing geminiService for vision, image, and Gemini text
        switch (mode) {
          case 'text': {
            const result = await generateText(resolvedPrompt, { useSearch });
            setPreview(result.text);
            setSources(result.sources || []);
            if (data.onDataUpdate) {
              data.onDataUpdate(id, {
                value: result.text,
                sources: result.sources,
                loading: false
              });
            }
            break;
          }
          case 'vision': {
            // Find image from variables
            const imageValue = Object.values(variables).find(v =>
              typeof v === 'string' && v.startsWith('data:image/')
            );
             
            if (!imageValue) {
              throw new Error('No image connected. Please connect a FileInput node with an image.');
            }
             
            // Handle both string and FileData[] cases
            const imageInput = Array.isArray(imageValue) ? imageValue[0] : imageValue;
            const result = await analyzeVision(imageInput, resolvedPrompt);
            setPreview(result.text);
            if (data.onDataUpdate) {
              data.onDataUpdate(id, { value: result.text, loading: false });
            }
            break;
          }
          case 'image': {
            // Find optional image for image-to-image
            const optionalImage = Object.values(variables).find(v => 
              typeof v === 'string' && v.startsWith('data:image/')
            ) as string | undefined;
             
            const result = await generateImage(resolvedPrompt, {
              aspectRatio,
              optionalImage,
              useSearch
            });
            setPreview(result.image);
            if (data.onDataUpdate) {
              data.onDataUpdate(id, { value: result.image, loading: false });
            }
            break;
          }
          default:
            throw new Error(`Mode ${mode} not implemented yet`);
        }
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
  }, [mode, prompt, provider, model, temperature, maxTokens, aspectRatio, useSearch, variables, id, data, resolvePrompt]);
 
  // Handle label changes
  const handleLabelChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setLabelValue(e.target.value);
  }, []);
 
  const handleLabelBlur = useCallback(() => {
    setIsEditingLabel(false);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { label: labelValue });
    }
  }, [id, labelValue, data]);
 
  const handleLabelKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleLabelBlur();
    }
  }, [handleLabelBlur]);
 
  // Handle prompt changes
  const handlePromptChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setPrompt(e.target.value);
  }, []);
 
  const handlePromptBlur = useCallback(() => {
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { prompt });
    }
  }, [id, prompt, data]);

  // Handle delete
  const handleDelete = useCallback(() => {
    if (data.onDelete) {
      data.onDelete(id);
    }
  }, [id, data]);

  const handleToggleCollapse = useCallback(() => {
    const newCollapsed = !collapsed;
    setCollapsed(newCollapsed);
    if (data.onDataUpdate) {
      data.onDataUpdate(id, { collapsed: newCollapsed });
    }
  }, [collapsed, id, data]);

  // Mode-specific UI
  const renderModeSpecificOptions = () => {
    switch (mode) {
      case 'text':
        return (
          <div className="flex items-center gap-2 mb-3">
            <input
              type="checkbox"
              id={`search-${id}`}
              checked={useSearch}
              onChange={(e) => {
                setUseSearch(e.target.checked);
                if (data.onDataUpdate) {
                  data.onDataUpdate(id, { useSearch: e.target.checked });
                }
              }}
              className="w-4 h-4 rounded"
            />
            <label htmlFor={`search-${id}`} className="text-sm text-gray-300">
              Web Search
            </label>
          </div>
        );
      case 'image':
        return (
          <div className="space-y-3 mb-3">
            <div>
              <label className="text-xs text-gray-400 block mb-1">Aspect Ratio:</label>
              <select
                value={aspectRatio}
                onChange={(e) => {
                  setAspectRatio(e.target.value as AspectRatio);
                  if (data.onDataUpdate) {
                    data.onDataUpdate(id, { aspectRatio: e.target.value as AspectRatio });
                  }
                }}
                className="glass-input w-full"
              >
                <option value="1:1">1:1 (Square)</option>
                <option value="3:4">3:4 (Portrait)</option>
                <option value="4:3">4:3 (Landscape)</option>
                <option value="9:16">9:16 (Mobile Portrait)</option>
                <option value="16:9">16:9 (Widescreen)</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id={`image-search-${id}`}
                checked={useSearch}
                onChange={(e) => {
                  setUseSearch(e.target.checked);
                  if (data.onDataUpdate) {
                    data.onDataUpdate(id, { useSearch: e.target.checked });
                  }
                }}
                className="w-4 h-4 rounded"
              />
              <label htmlFor={`image-search-${id}`} className="text-sm text-gray-300">
                Web Search
              </label>
            </div>
          </div>
        );
      default:
        return null;
    }
  };
 
  return (
    <ResizableNodeWrapper
      nodeId={id}
      selected={selected}
      minWidth={380}
      minHeight={contentMinHeight}
      contentMinHeight={contentMinHeight}
      onDataUpdate={data.onDataUpdate}
    >
      <div
        className={`glass-node ${loading ? 'glass-node-loading' : ''} ${
          selected ? 'ring-2 ring-blue-500' : ''
        } ${collapsed ? 'glass-node-collapsed' : ''}`}
        style={{
          minWidth: '380px',
          padding: '0',
          width: data.width || 'auto',
          height: data.height || 'auto',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
      {/* Header */}
      <div className="glass-node-header relative">
        <div className="flex items-center gap-2">
          <button
            onClick={handleToggleCollapse}
            className="text-gray-400 hover:text-white transition-colors text-sm"
            title={collapsed ? 'Expand' : 'Collapse'}
          >
            {collapsed ? '▶' : '▼'}
          </button>
          {isEditingLabel ? (
            <input
              type="text"
              value={labelValue}
              onChange={handleLabelChange}
              onBlur={handleLabelBlur}
              onKeyDown={handleLabelKeyDown}
              className="bg-transparent text-white font-semibold text-sm outline-none w-full"
              autoFocus
            />
          ) : (
            <span
              className="text-white font-semibold text-sm cursor-pointer hover:text-blue-400"
              onClick={() => setIsEditingLabel(true)}
            >
              {data.label || 'AI Processor'}
            </span>
          )}
        </div>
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
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h-1M21 12a9 9 0 11-9 9 9 0 011-9 9-9 0 01-9-9z" />
              </svg>
            </a>
          )}
        </div>
        <button
          onClick={handleDelete}
          className="text-gray-400 hover:text-red-500 transition-colors ml-2 text-lg font-bold"
          title="Delete node"
        >
          ×
        </button>
      </div>
 
      {/* Content */}
      {!collapsed && (
        <div className="glass-node-content flex-grow">
          {/* Mode Selector */}
          <div className="mb-3">
            <label className="text-xs text-gray-400 block mb-1">Mode:</label>
            <select
              value={mode}
              onChange={(e) => {
                setMode(e.target.value as AIMode);
                if (data.onDataUpdate) {
                  data.onDataUpdate(id, { nodeType: e.target.value as AIMode });
                }
              }}
              className="glass-input w-full"
            >
              <option value="text">Text Generation</option>
              <option value="vision">Vision Analysis</option>
              <option value="image">Image Generation</option>
              <option value="docx" disabled>DOCX Generation (Coming Soon)</option>
              <option value="pdf" disabled>PDF Generation (Coming Soon)</option>
            </select>
          </div>
 
          {/* Provider Selector (for text mode) */}
          {mode === 'text' && (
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
                    } as any);
                  }
                   
                  // Load models for new provider
                  const models = await unifiedLLMService.getAvailableModels(newProvider);
                  setAvailableModels(models);
                  if (models.length > 0) {
                    setModel(models[0].id);
                  }
                }}
                className="glass-input w-full"
              >
                <option value="gemini">Google Gemini (Cloud)</option>
                <option value="ollama" disabled={!ollamaAvailable}>
                  Ollama (Local) {!ollamaAvailable && '- Not Running'}
                </option>
                <option value="litellm">LiteLLM (Multi-Provider)</option>
                <option value="openai" disabled>OpenAI (Coming Soon)</option>
                <option value="anthropic" disabled>Anthropic (Coming Soon)</option>
                <option value="cohere" disabled>Cohere (Coming Soon)</option>
              </select>
            </div>
          )}
 
          {/* Model Selector (for text mode with non-Gemini providers) */}
          {(() => {
            const isVisible = mode === 'text' && provider !== 'gemini';
            if (!isVisible) return null;
            
            return (
              <div className="mb-3">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-gray-400">Model:</label>
                  <button
                    onClick={loadModels}
                    disabled={refreshingModels}
                    className="glass-button px-2 py-1 text-xs"
                    title="Refresh model list"
                  >
                    {refreshingModels ? '...' : '↻'}
                  </button>
                </div>
                <select
                  value={model}
                  onChange={(e) => {
                    setModel(e.target.value);
                    if (data.onDataUpdate) {
                      data.onDataUpdate(id, { model: e.target.value } as any);
                    }
                  }}
                  className="glass-input w-full"
                >
                  {availableModels.map(m => (
                    <option key={m.id} value={m.id}>
                      {m.name} {m.isFree ? '(Free)' : '(Paid)'} {m.contextLength && `(${m.contextLength} tokens)`}
                    </option>
                  ))}
                </select>
              </div>
            );
          })()}
 
          {/* LiteLLM specific fields */}
          {mode === 'text' && provider === 'litellm' && (
            <div className="mb-3 p-3 bg-indigo-500/10 border border-indigo-500/30 rounded">
              <label className="text-xs text-gray-400 block mb-2">LiteLLM Configuration:</label>
               
              <div className="space-y-2">
                <div>
                  <label className="text-xs text-gray-400 block mb-1">
                    API URL (optional):
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={litellmApiUrl}
                      onChange={(e) => {
                        setLitellmApiUrl(e.target.value);
                        if (data.onDataUpdate) {
                          data.onDataUpdate(id, { litellmApiUrl: e.target.value } as any);
                        }
                      }}
                      className="glass-input flex-1"
                      placeholder="https://your-litellm-proxy.com"
                    />
                    <button
                      onClick={loadModels}
                      disabled={refreshingModels}
                      className="glass-button px-2 py-1 text-xs"
                      title="Refresh model list"
                    >
                      {refreshingModels ? '...' : '↻'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
 
          {/* Advanced Parameters (for text mode with non-Gemini providers) */}
          {mode === 'text' && provider !== 'gemini' && provider !== 'litellm' && (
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
          )}
 
          {/* Ollama Model Management */}
          {provider === 'ollama' && (
            <div className="mb-3 p-3 bg-green-500/10 border border-green-500/30 rounded">
              <label className="text-xs text-gray-400 block mb-2">Ollama Models:</label>
               
              <div className="space-y-2">
                <button
                  onClick={async () => {
                    const modelName = window.prompt('Enter model name to pull (e.g., llama3, mistral):');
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
                  className="glass-button w-full py-2 text-sm"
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
                  className="glass-button w-full py-2 text-sm"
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
 
          {/* Auto-run */}
          <div className="flex items-center gap-2 mb-3">
            <input
              type="checkbox"
              id={`auto-run-${id}`}
              checked={syncEnabled}
              onChange={(e) => {
                setSyncEnabled(e.target.checked);
                if (data.onDataUpdate) {
                  data.onDataUpdate(id, { syncEnabled: e.target.checked });
                }
              }}
              className="w-4 h-4 rounded"
            />
            <label htmlFor={`auto-run-${id}`} className="text-sm text-gray-300">
              Auto-run
            </label>
          </div>
 
          {/* Mode-specific options */}
          {renderModeSpecificOptions()}
 
          {/* Connected Variables */}
          {Object.keys(variables).length > 0 && (
            <div className="mb-3">
              <label className="text-xs text-gray-400 block mb-1">Connected Variables:</label>
              <div className="flex flex-wrap gap-2">
                {Object.keys(variables).map(label => (
                  <button
                    key={label}
                    onClick={() => handleInsertVariable(label)}
                    className="glass-badge hover:bg-blue-500/30 transition-colors"
                    title={`Insert {{${label}}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
 
          {/* Prompt */}
          <div className="mb-3">
            <label className="text-xs text-gray-400 block mb-1">
              {mode === 'vision' ? 'Analysis Prompt:' : 'Prompt:'}
            </label>
            <textarea
              ref={promptRef}
              value={prompt}
              onChange={handlePromptChange}
              onBlur={handlePromptBlur}
              placeholder={mode === 'vision' ? 'Describe what to analyze...' : 'Enter your prompt...'}
              className="glass-input w-full h-24 resize-y"
              style={{ fontFamily: 'Inter, sans-serif' }}
            />
            {!prompt.trim() && Object.keys(variables).length > 0 && (
              <div className="mt-1 text-xs text-blue-400">
                ℹ️ Using first connected input as prompt
              </div>
            )}
          </div>
 
          {/* RUN Button */}
          <button
            onClick={handleRun}
            disabled={loading || (!prompt.trim() && Object.keys(variables).length === 0)}
            className="glass-button w-full py-2 font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Processing...' : 'RUN'}
          </button>
 
          {/* Error */}
          {error && (
            <div className="mt-3 p-2 bg-red-500/20 border border-red-500/50 rounded text-red-400 text-xs">
              {error}
            </div>
          )}
        </div>
      )}
 
      {/* Preview */}
      {preview && !loading && !collapsed && (
        <div className="mt-3 pt-3 border-t border-gray-600">
          <label className="text-xs text-gray-400 block mb-2">Preview:</label>
          {mode === 'image' ? (
            <div className="glass-node-content rounded overflow-hidden">
              <img
                src={preview}
                alt="Generated preview"
                className="w-full h-40 object-contain"
              />
            </div>
          ) : (
            <div className="max-h-48 overflow-y-auto glass-node-content rounded p-3">
              <div
                className="markdown-body text-sm"
                dangerouslySetInnerHTML={{ __html: marked.parse(preview) as string }}
              />
            </div>
          )}
        </div>
      )}
 
      {/* Sources */}
      {sources && sources.length > 0 && !collapsed && (
        <div className="mt-3 pt-3 border-t border-gray-600">
          <label className="text-xs text-gray-400 block mb-2">Sources:</label>
          <div className="flex flex-wrap gap-2">
            {sources.map((source, index) => (
              <a
                key={index}
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-badge hover:bg-blue-500/30 transition-colors"
              >
                {source.title}
              </a>
            ))}
          </div>
        </div>
      )}
 
      {/* Handles */}
      <Handle
        type="target"
        position={Position.Left}
        className="glass-handle"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="glass-handle"
      />
      </div>
    </ResizableNodeWrapper>
  );
}
