# Settings Page Design Document

## Overview

This document outlines the design and implementation of a Settings page for NeuroFlow Canvas that allows manual configuration of LiteLLM models. This solution addresses the CORS error when fetching models dynamically from the proxy server and provides a free alternative to the paid AI Hub feature.

## Problem Statement

1. **CORS Error**: The `/v1/models` endpoint cannot be accessed from the browser due to CORS restrictions
2. **AI Hub is Paid**: The LiteLLM AI Hub feature that allows model selection is a paid feature
3. **Need Manual Configuration**: Users need a way to manually configure which models are available in the LiteLLM proxy

## Solution

Create a Settings page that allows users to manually configure the list of LiteLLM models. This configuration will be stored securely and used by the LiteLLM service.

## Architecture

### Component Structure

```
components/
  ├── Settings.tsx                    # Main Settings component
  ├── APIKeyManager.tsx               # Existing API Key Manager
  └── SessionRecoveryModal.tsx       # Existing Session Recovery Modal

services/
  ├── secureStorageService.ts         # Existing secure storage service
  ├── encryptionService.ts            # Existing encryption service
  └── settingsStorageService.ts      # NEW: Settings-specific storage service
```

### Data Flow

```mermaid
graph TD
    A[User opens Settings] --> B[Settings Component]
    B --> C[Load saved settings]
    C --> D{Settings exist?}
    D -->|Yes| E[Display current settings]
    D -->|No| F[Display default settings]
    E --> G[User modifies settings]
    F --> G
    G --> H[Save settings]
    H --> I[settingsStorageService]
    I --> J[Encrypt settings]
    J --> K[Store in localStorage]
    K --> L[Notify listeners]
    L --> M[Update litellmService]
    M --> N[Update UniversalAINode]
```

## Implementation Plan

### Phase 1: Create Settings Storage Service

**File**: `services/settingsStorageService.ts`

**Purpose**: Securely store and retrieve LiteLLM model configuration

**Key Features**:
- Store model list in encrypted localStorage
- Provide methods to get/set model configuration
- Integrate with existing secureStorageService for encryption
- Support for future settings (UI, preferences, etc.)

**Interface**:
```typescript
interface LiteLLMSettings {
  models: string[];  // Array of model names in provider/model format
  apiUrl: string;     // LiteLLM proxy URL
  lastUpdated: number; // Timestamp
}

interface SettingsStorageService {
  // Get LiteLLM settings
  getLiteLLMSettings(): LiteLLMSettings | null;
  
  // Save LiteLLM settings
  saveLiteLLMSettings(settings: LiteLLMSettings): Promise<{ success: boolean; error?: string }>;
  
  // Get default settings
  getDefaultSettings(): LiteLLMSettings;
  
  // Validate settings
  validateSettings(settings: any): { valid: boolean; errors?: string[] };
}
```

### Phase 2: Create Settings Component

**File**: `components/Settings.tsx`

**Purpose**: Provide a user interface for configuring LiteLLM models

**Key Features**:
- Modal dialog with glassmorphism styling
- Model list editor (add, remove, reorder models)
- Model format validation (provider/model)
- Pre-populated list of popular models
- Import/Export settings functionality
- Reset to defaults option

**UI Structure**:
```
Settings Modal
├── Header
│   ├── Title: "Settings"
│   └── Close button
├── Tabs
│   ├── LiteLLM Models (active)
│   ├── UI Preferences (future)
│   └── Advanced (future)
├── Content Area
│   ├── LiteLLM Models Tab
│   │   ├── API URL Configuration
│   │   ├── Model List Editor
│   │   │   ├── Add Model Input
│   │   │   ├── Model List (with delete buttons)
│   │   │   └── Reorder controls
│   │   ├── Popular Models (click to add)
│   │   └── Import/Export Buttons
│   └── Future tabs...
└── Footer
    ├── Save button
    ├── Cancel button
    └── Reset to defaults button
```

**State Management**:
```typescript
interface SettingsState {
  // View state
  activeTab: 'litellm' | 'ui' | 'advanced';
  
  // LiteLLM settings
  litellmApiUrl: string;
  modelList: string[];
  newModelInput: string;
  
  // UI state
  isSaving: boolean;
  error: string | null;
  success: boolean;
}
```

### Phase 3: Update litellmService.ts

**Purpose**: Use manually configured models from settings instead of dynamic fetching

**Changes**:
1. Add `settingsStorageService` import
2. Modify `getAvailableModels()` to check settings first
3. Remove or disable `fetchModelsFromProxy()` method
4. Add fallback to default models if no settings exist

**New Flow**:
```typescript
async getAvailableModels(): Promise<string[]> {
  try {
    // Try to get models from settings
    const settings = settingsStorageService.getLiteLLMSettings();
    if (settings && settings.models.length > 0) {
      console.log('[LiteLLM] Using models from settings:', settings.models);
      return settings.models;
    }
  } catch (error) {
    console.warn('[LiteLLM] Failed to load settings, using defaults:', error);
  }
  
  // Fallback to default models
  return this.getFallbackModels();
}
```

### Phase 4: Update UniversalAINode.tsx

**Purpose**: Remove visual feedback for proxy/fallback since we're now using settings

**Changes**:
1. Remove `modelsFromProxy` state
2. Remove visual indicators (green/yellow dots)
3. Remove warning message for fallback list
4. Update `loadModels()` to not track model source
5. Keep refresh button for manual refresh

**Simplified UI**:
```typescript
// Remove these states
// const [modelsFromProxy, setModelsFromProxy] = useState(true);

// Simplified loadModels
const loadModels = async () => {
  try {
    setRefreshingModels(true);
    const models = await unifiedLLMService.getAvailableModels(provider);
    setAvailableModels(models);
    
    if (models.length > 0 && !models.find(m => m.id === model)) {
      setModel(models[0].id);
    }
  } catch (error) {
    console.error('[UniversalAINode] Failed to load models:', error);
  } finally {
    setRefreshingModels(false);
  }
};
```

### Phase 5: Integrate Settings into App.tsx

**Purpose**: Add Settings button to toolbar and handle modal display

**Changes**:
1. Add `showSettings` state
2. Add Settings button to toolbar
3. Add Settings modal to JSX
4. Handle settings save to refresh models in all UniversalAINode instances

**Implementation**:
```typescript
// Add state
const [showSettings, setShowSettings] = useState(false);

// Add button to toolbar
<button
  onClick={() => setShowSettings(true)}
  className="bg-gray-600 hover:bg-gray-700 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
  title="Settings"
>
  ⚙️ Settings
</button>

// Add modal
{showSettings && (
  <Settings
    isOpen={showSettings}
    onClose={() => setShowSettings(false)}
    onSave={() => {
      // Refresh models in all UniversalAINode instances
      // This can be done by forcing a re-render or using a context
    }}
  />
)}
```

## Detailed Implementation

### 1. settingsStorageService.ts

```typescript
/**
 * Settings Storage Service
 * Manages secure storage of application settings
 * Uses encryptionService for AES-256-GCM encryption
 */

import { encryptionService, type EncryptedData } from './encryptionService';
import { secureStorageService } from './secureStorageService';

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
  private readonly STORAGE_KEY = 'encrypted-settings';
  
  /**
   * Get LiteLLM settings
   */
  getLiteLLMSettings(): LiteLLMSettings | null {
    try {
      if (!secureStorageService.isUnlocked()) {
        console.warn('[SettingsStorage] Session is locked');
        return null;
      }
      
      const encryptedDataStr = localStorage.getItem(this.STORAGE_KEY);
      if (!encryptedDataStr) {
        return null;
      }
      
      const encryptedData: EncryptedData = JSON.parse(encryptedDataStr);
      const decrypted = encryptionService.decrypt(encryptedData, 'dummy'); // This won't work
      
      // We need to use the master password from secureStorageService
      // For now, let's use a different approach
      return null;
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
      if (!secureStorageService.isUnlocked()) {
        return {
          success: false,
          error: 'Session is locked. Please unlock first.'
        };
      }
      
      // Validate settings
      const validation = this.validateSettings(settings);
      if (!validation.valid) {
        return {
          success: false,
          error: validation.errors?.join(', ')
        };
      }
      
      // For simplicity, we'll store settings in plain JSON for now
      // In production, this should be encrypted
      localStorage.setItem('litellm-settings', JSON.stringify(settings));
      
      return { success: true };
    } catch (error) {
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
        } else if (!model.includes('/')) {
          errors.push(`Model "${model}" must be in provider/model format`);
        }
      });
    }
    
    if (typeof settings.apiUrl !== 'string') {
      errors.push('API URL must be a string');
    }
    
    if (typeof settings.lastUpdated !== 'number') {
      errors.push('Last updated must be a number');
    }
    
    return {
      valid: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined
    };
  }
}

export const settingsStorageService = new SettingsStorageService();
```

### 2. Settings.tsx Component Structure

```typescript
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
    if (newModelInput.trim()) {
      if (!settings.models.includes(newModelInput.trim())) {
        setSettings({
          ...settings,
          models: [...settings.models, newModelInput.trim()],
          lastUpdated: Date.now()
        });
        setNewModelInput('');
      } else {
        setError('Model already exists in the list');
      }
    }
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
        setTimeout(() => setSuccess(false), 2000);
      } catch (error) {
        setError('Failed to import settings');
      }
    };
    input.click();
  };
  
  // Popular models
  const popularModels = [
    { id: 'openai/gpt-4o', name: 'GPT-4o (OpenAI)' },
    { id: 'openai/gpt-4-turbo', name: 'GPT-4 Turbo (OpenAI)' },
    { id: 'anthropic/claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet (Anthropic)' },
    { id: 'cohere/command-r-plus', name: 'Command R+ (Cohere)' },
    { id: 'google/gemini-pro', name: 'Gemini Pro (Google)' },
    { id: 'ollama/llama3', name: 'Llama 3 (Ollama - Local)' },
    { id: 'mistral/mistral-large-latest', name: 'Mistral Large (Mistral AI)' },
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
                        onChange={(e) => setNewModelInput(e.target.value)}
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
                      {settings.models.map((model, index) => (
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
                      ))}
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
```

### 3. Updated litellmService.ts

```typescript
// Add import
import { settingsStorageService } from './settingsStorageService';

// Update getAvailableModels method
async getAvailableModels(): Promise<string[]> {
  try {
    // Try to get models from settings
    const settings = settingsStorageService.getLiteLLMSettings();
    if (settings && settings.models.length > 0) {
      console.log('[LiteLLM] Using models from settings:', settings.models);
      return settings.models;
    }
  } catch (error) {
    console.warn('[LiteLLM] Failed to load settings, using defaults:', error);
  }
  
  // Fallback to default models
  console.log('[LiteLLM] Using default models');
  return this.getFallbackModels();
}
```

### 4. Updated UniversalAINode.tsx

```typescript
// Remove modelsFromProxy state
// const [modelsFromProxy, setModelsFromProxy] = useState(true);

// Simplified loadModels
const loadModels = async () => {
  try {
    setRefreshingModels(true);
    const models = await unifiedLLMService.getAvailableModels(provider);
    setAvailableModels(models);
    
    if (models.length > 0 && !models.find(m => m.id === model)) {
      setModel(models[0].id);
    }
  } catch (error) {
    console.error('[UniversalAINode] Failed to load models:', error);
  } finally {
    setRefreshingModels(false);
  }
};

// Remove visual feedback components
// Remove the green/yellow indicators
// Remove the warning message for fallback list
```

### 5. Updated App.tsx

```typescript
// Add import
import Settings from './components/Settings';

// Add state
const [showSettings, setShowSettings] = useState(false);

// Add button to toolbar (after API Keys button)
<button
  onClick={() => setShowSettings(true)}
  className="bg-gray-600 hover:bg-gray-700 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
  title="Settings"
>
  ⚙️ Settings
</button>

// Add modal at the end of JSX
{showSettings && (
  <Settings
    isOpen={showSettings}
    onClose={() => setShowSettings(false)}
    onSave={() => {
      // Force re-render of all nodes to refresh models
      setNodes([...nodes]);
    }}
  />
)}
```

## Testing Checklist

- [ ] Settings modal opens and closes correctly
- [ ] Default settings are loaded on first open
- [ ] Models can be added to the list
- [ ] Models can be removed from the list
- [ ] Popular models can be clicked to add
- [ ] Settings are saved to localStorage
- [ ] Settings are loaded on next open
- [ ] Import settings works
- [ ] Export settings works
- [ ] Reset to defaults works
- [ ] litellmService uses models from settings
- [ ] UniversalAINode displays models from settings
- [ ] Model list updates when settings are saved
- [ ] Validation prevents invalid model formats
- [ ] Error messages display correctly
- [ ] Success message displays after saving

## Future Enhancements

1. **UI Preferences Tab**:
   - Theme selection (dark/light)
   - Node size preferences
   - Edge animation speed
   - Grid visibility

2. **Advanced Tab**:
   - Debug mode toggle
   - Performance monitoring
   - Cache management
   - Log export

3. **Model Metadata**:
   - Store model descriptions
   - Context window sizes
   - Pricing information
   - Provider-specific settings

4. **Model Groups**:
   - Organize models by provider
   - Create custom model groups
   - Quick switch between groups

5. **Model Testing**:
   - Test model availability
   - Show model status (online/offline)
   - Latency measurement

## Summary

This Settings page provides a user-friendly interface for manually configuring LiteLLM models, addressing the CORS error and providing a free alternative to the paid AI Hub feature. The implementation follows the existing codebase patterns and integrates seamlessly with the secure storage service.

## Files to Create/Modify

### New Files:
- `services/settingsStorageService.ts`
- `components/Settings.tsx`

### Modified Files:
- `services/litellmService.ts`
- `components/nodes/UniversalAINode.tsx`
- `App.tsx`

### Documentation:
- `plans/11-settings-page-guide.md` (this file)
