import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { settingsStorageService, type LiteLLMSettings } from '../services/settingsStorageService';

interface SettingsProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
}

type Tab = 'litellm' | 'ui' | 'advanced';

export default function Settings({ isOpen, onClose, onSave }: SettingsProps) {
  const [activeTab, setActiveTab] = useState<Tab>('litellm');
  const [settings, setSettings] = useState<LiteLLMSettings>(settingsStorageService.getDefaultSettings());
  const [newModelInput, setNewModelInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  
  // Load settings on mount
  useEffect(() => {
    if (isOpen) {
      const savedSettings = settingsStorageService.getLiteLLMSettings();
      if (savedSettings) {
        setSettings(savedSettings);
      } else {
        setSettings(settingsStorageService.getDefaultSettings());
      }
    }
  }, [isOpen]);
  
  // Save settings
  const handleSave = async () => {
    setIsSaving(true);
    setError(null);
    setSuccess(false);
    
    const result = await settingsStorageService.saveLiteLLMSettings(settings);
    
    setIsSaving(false);
    
    if (result.success) {
      setSuccess(true);
      onSave();
      setTimeout(() => {
        onClose();
        setSuccess(false);
      }, 1000);
    } else {
      setError(result.error || 'Failed to save settings');
    }
  };
  
  // Add model
  const handleAddModel = () => {
    setError(null);
    
    if (!newModelInput.trim()) {
      setError('Please enter a model name');
      return;
    }
    
    if (!newModelInput.includes('/')) {
      setError('Model must be in provider/model format (e.g., openai/gpt-4o)');
      return;
    }
    
    if (settings.models.includes(newModelInput.trim())) {
      setError('Model already exists in the list');
      return;
    }
    
    setSettings({
      ...settings,
      models: [...settings.models, newModelInput.trim()],
      lastUpdated: Date.now()
    });
    setNewModelInput('');
  };
  
  // Remove model
  const handleRemoveModel = (model: string) => {
    setSettings({
      ...settings,
      models: settings.models.filter(m => m !== model),
      lastUpdated: Date.now()
    });
  };
  
  // Reset to defaults
  const handleReset = () => {
    if (confirm('Are you sure you want to reset to default settings?')) {
      setSettings(settingsStorageService.getDefaultSettings());
      setError(null);
    }
  };
  
  // Export settings
  const handleExport = () => {
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `neuroflow-settings-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };
  
  // Import settings
  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      
      try {
        const text = await file.text();
        const importedSettings: LiteLLMSettings = JSON.parse(text);
        
        const validation = settingsStorageService.validateSettings(importedSettings);
        if (!validation.valid) {
          setError('Invalid settings file: ' + validation.errors?.join(', '));
          return;
        }
        
        setSettings(importedSettings);
        setSuccess(true);
        setError(null);
        setTimeout(() => setSuccess(false), 2000);
      } catch (error) {
        setError('Failed to import settings: ' + (error instanceof Error ? error.message : 'Unknown error'));
      }
    };
    input.click();
  };
  
  // Popular models
  const popularModels = [
    { id: 'openai/gpt-4o', name: 'GPT-4o (OpenAI)' },
    { id: 'openai/gpt-4-turbo', name: 'GPT-4 Turbo (OpenAI)' },
    { id: 'openai/gpt-3.5-turbo', name: 'GPT-3.5 Turbo (OpenAI)' },
    { id: 'anthropic/claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet (Anthropic)' },
    { id: 'anthropic/claude-3-opus-20240229', name: 'Claude 3 Opus (Anthropic)' },
    { id: 'cohere/command-r-plus', name: 'Command R+ (Cohere)' },
    { id: 'google/gemini-pro', name: 'Gemini Pro (Google)' },
    { id: 'ollama/llama3', name: 'Llama 3 (Ollama - Local)' },
    { id: 'ollama/mistral', name: 'Mistral (Ollama - Local)' },
    { id: 'mistral/mistral-large-latest', name: 'Mistral Large (Mistral AI)' },
    { id: 'groq/llama-3.1-8b-instant', name: 'Llama 3.1 8B Instant (Groq - Fast)' },
    { id: 'groq/llama-3.1-70b-versatile', name: 'Llama 3.1 70B Versatile (Groq - Fast)' },
    { id: 'groq/llama3-8b-8192', name: 'Llama 3 8B (Groq - Fast)' },
    { id: 'groq/llama3-70b-8192', name: 'Llama 3 70B (Groq - Fast)' },
    { id: 'groq/llama2-70b-4096', name: 'Llama 2 70B (Groq - Fast)' },
    { id: 'groq/mixtral-8x7b-32768', name: 'Mixtral 8x7B (Groq - Fast)' },
    { id: 'groq/gemma-7b-it', name: 'Gemma 7B (Groq - Fast)' },
    { id: 'groq/moonshotai/kimi-k2-instruct', name: 'Kimi K2 Instruct (Groq - Moonshot AI)' },
    { id: 'groq/qwen/qwen3-32b', name: 'Qwen 3 32B (Groq - Fast)' },
    { id: 'together_ai/mistralai/Mixtral-8x7B-Instruct-v0.1', name: 'Mixtral 8x7B (Together AI)' },
  ];
  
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
            className="glass-node max-w-4xl w-full max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="glass-node-header flex items-center justify-between px-6 py-4">
              <h2 className="text-white font-bold text-lg">⚙️ Settings</h2>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-white transition-colors text-2xl"
              >
                ×
              </button>
            </div>
            
            {/* Tabs */}
            <div className="flex border-b border-white/10">
              <button
                onClick={() => setActiveTab('litellm')}
                className={`flex-1 px-6 py-3 text-sm font-medium transition-colors ${
                  activeTab === 'litellm'
                    ? 'text-blue-400 border-b-2 border-blue-400'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                LiteLLM Models
              </button>
              <button
                onClick={() => setActiveTab('ui')}
                className={`flex-1 px-6 py-3 text-sm font-medium transition-colors ${
                  activeTab === 'ui'
                    ? 'text-blue-400 border-b-2 border-blue-400'
                    : 'text-gray-400 hover:text-white'
                }`}
                disabled
              >
                UI Preferences (Coming Soon)
              </button>
              <button
                onClick={() => setActiveTab('advanced')}
                className={`flex-1 px-6 py-3 text-sm font-medium transition-colors ${
                  activeTab === 'advanced'
                    ? 'text-blue-400 border-b-2 border-blue-400'
                    : 'text-gray-400 hover:text-white'
                }`}
                disabled
              >
                Advanced (Coming Soon)
              </button>
            </div>
            
            {/* Content */}
            <div className="glass-node-content p-6 flex-1 overflow-y-auto">
              {activeTab === 'litellm' && (
                <div className="space-y-6">
                  {/* API URL Configuration */}
                  <div>
                    <label className="text-xs text-gray-400 block mb-2">LiteLLM Proxy URL:</label>
                    <input
                      type="text"
                      value={settings.apiUrl}
                      onChange={(e) => setSettings({ ...settings, apiUrl: e.target.value })}
                      placeholder="http://localhost:4000"
                      className="w-full bg-black/30 text-gray-200 text-sm p-3 rounded border border-white/20 focus:border-blue-500 focus:outline-none"
                    />
                    <p className="text-xs text-gray-500 mt-2">
                      The URL of your LiteLLM proxy server. Default: http://localhost:4000
                    </p>
                  </div>
                  
                  {/* Model List Editor */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs text-gray-400">Available Models:</label>
                      <span className="text-xs text-gray-500">{settings.models.length} models</span>
                    </div>
                    
                    {/* Add Model Input */}
                    <div className="flex gap-2 mb-4">
                      <input
                        type="text"
                        value={newModelInput}
                        onChange={(e) => {
                          setNewModelInput(e.target.value);
                          setError(null);
                        }}
                        onKeyPress={(e) => e.key === 'Enter' && handleAddModel()}
                        placeholder="provider/model (e.g., openai/gpt-4o)"
                        className="flex-1 bg-black/30 text-gray-200 text-sm p-3 rounded border border-white/20 focus:border-blue-500 focus:outline-none"
                      />
                      <button
                        onClick={handleAddModel}
                        disabled={!newModelInput.trim()}
                        className="bg-blue-500/80 text-white px-4 rounded font-semibold text-sm hover:bg-blue-600/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors backdrop-blur-sm"
                      >
                        Add
                      </button>
                    </div>
                    
                    {/* Model List */}
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {settings.models.length === 0 ? (
                        <div className="text-center py-8 text-gray-500 text-sm">
                          No models configured. Add models below or click on popular models.
                        </div>
                      ) : (
                        settings.models.map((model, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between bg-black/20 p-3 rounded border border-white/10"
                          >
                            <div className="flex-1">
                              <code className="text-sm text-gray-300">{model}</code>
                            </div>
                            <button
                              onClick={() => handleRemoveModel(model)}
                              className="text-red-400 hover:text-red-300 text-sm"
                              title="Remove model"
                            >
                              ×
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                  
                  {/* Popular Models */}
                  <div>
                    <label className="text-xs text-gray-400 block mb-2">Popular Models (click to add):</label>
                    <div className="grid grid-cols-1 gap-2">
                      {popularModels.map((model) => (
                        <button
                          key={model.id}
                          onClick={() => {
                            if (!settings.models.includes(model.id)) {
                              setSettings({
                                ...settings,
                                models: [...settings.models, model.id],
                                lastUpdated: Date.now()
                              });
                              setError(null);
                            }
                          }}
                          disabled={settings.models.includes(model.id)}
                          className={`text-left p-3 rounded border transition-all ${
                            settings.models.includes(model.id)
                              ? 'border-green-500/30 bg-green-500/10 text-gray-500 cursor-not-allowed'
                              : 'border-white/20 bg-white/5 hover:border-white/30 text-gray-300'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="text-xs font-semibold">{model.name}</div>
                              <code className="text-[10px] text-gray-500">{model.id}</code>
                            </div>
                            {settings.models.includes(model.id) && (
                              <span className="text-green-400">✓</span>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  {/* Import/Export */}
                  <div className="flex gap-2">
                    <button
                      onClick={handleExport}
                      className="flex-1 bg-white/10 text-white py-2 rounded font-semibold text-sm hover:bg-white/20 transition-colors backdrop-blur-sm"
                    >
                      Export Settings
                    </button>
                    <button
                      onClick={handleImport}
                      className="flex-1 bg-white/10 text-white py-2 rounded font-semibold text-sm hover:bg-white/20 transition-colors backdrop-blur-sm"
                    >
                      Import Settings
                    </button>
                    <button
                      onClick={handleReset}
                      className="flex-1 bg-red-500/20 text-red-400 py-2 rounded font-semibold text-sm hover:bg-red-500/30 transition-colors backdrop-blur-sm"
                    >
                      Reset to Defaults
                    </button>
                  </div>
                </div>
              )}
            </div>
            
            {/* Footer */}
            <div className="glass-node-footer px-6 py-4 border-t border-white/10 flex justify-between items-center">
              <div>
                {error && (
                  <div className="p-2 bg-red-500/10 border border-red-500/30 rounded">
                    <p className="text-xs text-red-400">{error}</p>
                  </div>
                )}
                {success && (
                  <div className="p-2 bg-green-500/10 border border-green-500/30 rounded">
                    <p className="text-xs text-green-400">Settings saved successfully!</p>
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={onClose}
                  className="bg-white/10 text-white px-6 py-2 rounded font-semibold text-sm hover:bg-white/20 transition-colors backdrop-blur-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="bg-blue-500/80 text-white px-6 py-2 rounded font-semibold text-sm hover:bg-blue-600/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors backdrop-blur-sm"
                >
                  {isSaving ? 'Saving...' : 'Save Settings'}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
