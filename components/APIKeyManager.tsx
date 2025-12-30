import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { LLMProvider } from '../types';
import { secureStorageService } from '../services/secureStorageService';
import { encryptionService } from '../services/encryptionService';

interface APIKeyManagerProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (provider: LLMProvider, apiKey: string) => void;
}

const PROVIDER_NAMES: Record<LLMProvider, string> = {
  gemini: 'Google Gemini',
  ollama: 'Ollama (Local - No API Key Needed)',
  litellm: 'LiteLLM (Multi-Provider)',
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  cohere: 'Cohere'
};

const PROVIDER_URLS: Record<LLMProvider, string> = {
  gemini: 'https://makersuite.google.com/app/apikey',
  ollama: 'https://ollama.com',
  litellm: 'https://docs.litellm.ai/docs/supported',
  openai: 'https://platform.openai.com/api-keys',
  anthropic: 'https://console.anthropic.com/',
  cohere: 'https://dashboard.cohere.com/api-keys'
};

// LiteLLM provider names and URLs
const LITELLM_PROVIDERS: Record<string, { name: string; url: string }> = {
  openai: { name: 'OpenAI', url: 'https://platform.openai.com/api-keys' },
  anthropic: { name: 'Anthropic', url: 'https://console.anthropic.com/' },
  cohere: { name: 'Cohere', url: 'https://dashboard.cohere.com/api-keys' },
  google: { name: 'Google', url: 'https://makersuite.google.com/app/apikey' },
  mistral: { name: 'Mistral AI', url: 'https://console.mistral.ai/' },
  groq: { name: 'Groq', url: 'https://console.groq.com/keys' },
  moonshotai: { name: 'Moonshot AI', url: 'https://platform.moonshot.cn/console/api-keys' },
  ollama: { name: 'Ollama', url: 'https://ollama.com' },
  ai21: { name: 'AI21', url: 'https://studio.ai21.com/account/api-keys' },
  replicate: { name: 'Replicate', url: 'https://replicate.com/account/api-tokens' },
  deepinfra: { name: 'DeepInfra', url: 'https://deepinfra.com/dashboard' },
  together_ai: { name: 'Together AI', url: 'https://api.together.xyz/settings/api-keys' },
  huggingface: { name: 'Hugging Face', url: 'https://huggingface.co/settings/tokens' }
};

type View = 'setup' | 'unlock' | 'manage';

export default function APIKeyManager({ isOpen, onClose, onSave }: APIKeyManagerProps) {
  const [view, setView] = useState<View>('manage');
  const [selectedProvider, setSelectedProvider] = useState<LLMProvider>('gemini');
  const [apiKey, setApiKey] = useState('');
  const [savedKeys, setSavedKeys] = useState<Map<LLMProvider, string>>(new Map());
  const [error, setError] = useState('');
  
  // Setup state
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirmPassword, setSetupConfirmPassword] = useState('');
  const [passwordErrors, setPasswordErrors] = useState<string[]>([]);
  
  // Unlock state
  const [unlockPassword, setUnlockPassword] = useState('');
  
  // Change password state
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  
  // LiteLLM provider-key pairs state
  const [litellmProviderKeys, setLitellmProviderKeys] = useState<Map<string, string>>(new Map());
  const [newLiteLLMProvider, setNewLiteLLMProvider] = useState('');
  const [newLiteLLMKey, setNewLiteLLMKey] = useState('');

  useEffect(() => {
    if (isOpen) {
      const state = secureStorageService.getState();
      
      if (!state.isSetup) {
        setView('setup');
      } else if (!state.isUnlocked) {
        setView('unlock');
      } else {
        setView('manage');
        loadSavedKeys();
      }
    }
  }, [isOpen]);

  const loadSavedKeys = () => {
    const keys = secureStorageService.getAllAPIKeys();
    setSavedKeys(new Map(keys));
    
    // Also load LiteLLM provider keys
    const litellmKeys = secureStorageService.getAllLiteLLMKeys();
    setLitellmProviderKeys(new Map(litellmKeys));
  };

  const handleSetup = async () => {
    setError('');
    setPasswordErrors([]);
    
    // Validate passwords match
    if (setupPassword !== setupConfirmPassword) {
      setError('Passwords do not match');
      return;
    }

    // Validate password strength
    const validation = encryptionService.validatePassword(setupPassword);
    if (!validation.valid) {
      setPasswordErrors(validation.errors);
      return;
    }

    const result = await secureStorageService.setup(setupPassword);
    if (result.success) {
      setSetupPassword('');
      setSetupConfirmPassword('');
      setView('manage');
    } else {
      setError(result.error || 'Setup failed');
    }
  };

  const handleUnlock = async () => {
    setError('');
    
    const result = await secureStorageService.unlock(unlockPassword);
    if (result.success) {
      setUnlockPassword('');
      loadSavedKeys();
      setView('manage');
    } else {
      setError(result.error || 'Invalid password');
    }
  };

  const handleSave = async () => {
    if (apiKey.trim()) {
      const result = await secureStorageService.storeAPIKey(selectedProvider, apiKey.trim());
      if (result.success) {
        onSave(selectedProvider, apiKey.trim());
        loadSavedKeys();
        setApiKey('');
        setError('');
      } else {
        setError(result.error || 'Failed to save API key');
      }
    }
  };

  const handleDelete = async (provider: LLMProvider) => {
    const result = await secureStorageService.deleteAPIKey(provider);
    if (result.success) {
      loadSavedKeys();
      setError('');
    } else {
      setError(result.error || 'Failed to delete API key');
    }
  };

  // LiteLLM provider-key pairs handlers
  const handleAddLiteLLMKey = async () => {
    if (newLiteLLMProvider.trim() && newLiteLLMKey.trim()) {
      const result = await secureStorageService.storeLiteLLMKey(newLiteLLMProvider.trim(), newLiteLLMKey.trim());
      if (result.success) {
        loadSavedKeys();
        setNewLiteLLMProvider('');
        setNewLiteLLMKey('');
        setError('');
      } else {
        setError(result.error || 'Failed to save LiteLLM API key');
      }
    } else {
      setError('Please enter both provider and API key');
    }
  };

  const handleDeleteLiteLLMKey = async (provider: string) => {
    const result = await secureStorageService.deleteLiteLLMKey(provider);
    if (result.success) {
      loadSavedKeys();
      setError('');
    } else {
      setError(result.error || 'Failed to delete LiteLLM API key');
    }
  };

  const handleChangePassword = async () => {
    setError('');
    setPasswordErrors([]);
    
    // Validate passwords match
    if (newPassword !== confirmNewPassword) {
      setError('New passwords do not match');
      return;
    }

    // Validate new password strength
    const validation = encryptionService.validatePassword(newPassword);
    if (!validation.valid) {
      setPasswordErrors(validation.errors);
      return;
    }

    const result = await secureStorageService.changePassword(oldPassword, newPassword);
    if (result.success) {
      setOldPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setShowChangePassword(false);
      setError('');
    } else {
      setError(result.error || 'Failed to change password');
    }
  };

  const handleLock = () => {
    secureStorageService.lock();
    setSavedKeys(new Map());
    setView('unlock');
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
            className="glass-node max-w-3xl w-full max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Setup View */}
            {view === 'setup' && (
              <>
                <div className="glass-node-header flex items-center justify-between px-6 py-4">
                  <h2 className="text-white font-bold text-lg">🔐 Setup Encryption</h2>
                  <button
                    onClick={onClose}
                    className="text-gray-400 hover:text-white transition-colors text-2xl"
                  >
                    ×
                  </button>
                </div>
                <div className="glass-node-content p-6">
                  <p className="text-sm text-gray-300 mb-4">
                    Create a master password to encrypt your API keys. This password will be required to unlock your API keys.
                  </p>
                  
                  <div className="mb-4">
                    <label className="text-xs text-gray-400 block mb-2">Master Password:</label>
                    <input
                      type="password"
                      value={setupPassword}
                      onChange={(e) => setSetupPassword(e.target.value)}
                      placeholder="Enter master password..."
                      className="w-full bg-black/30 text-gray-200 text-sm p-3 rounded border border-white/20 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  
                  <div className="mb-4">
                    <label className="text-xs text-gray-400 block mb-2">Confirm Password:</label>
                    <input
                      type="password"
                      value={setupConfirmPassword}
                      onChange={(e) => setSetupConfirmPassword(e.target.value)}
                      placeholder="Confirm master password..."
                      className="w-full bg-black/30 text-gray-200 text-sm p-3 rounded border border-white/20 focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  {error && (
                    <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded">
                      <p className="text-sm text-red-400">{error}</p>
                    </div>
                  )}

                  {passwordErrors.length > 0 && (
                    <div className="mb-4 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded">
                      <p className="text-xs text-yellow-400 font-semibold mb-2">Password Requirements:</p>
                      <ul className="text-xs text-yellow-300 space-y-1">
                        {passwordErrors.map((err, idx) => (
                          <li key={idx}>• {err}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <button
                    onClick={handleSetup}
                    disabled={!setupPassword || !setupConfirmPassword}
                    className="w-full bg-blue-500/80 text-white py-3 rounded font-semibold text-sm hover:bg-blue-600/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors backdrop-blur-sm"
                  >
                    Setup Encryption
                  </button>
                </div>
              </>
            )}

            {/* Unlock View */}
            {view === 'unlock' && (
              <>
                <div className="glass-node-header flex items-center justify-between px-6 py-4">
                  <h2 className="text-white font-bold text-lg">🔓 Unlock API Keys</h2>
                  <button
                    onClick={onClose}
                    className="text-gray-400 hover:text-white transition-colors text-2xl"
                  >
                    ×
                  </button>
                </div>
                <div className="glass-node-content p-6">
                  <p className="text-sm text-gray-300 mb-4">
                    Enter your master password to access your API keys.
                  </p>
                  
                  <div className="mb-4">
                    <label className="text-xs text-gray-400 block mb-2">Master Password:</label>
                    <input
                      type="password"
                      value={unlockPassword}
                      onChange={(e) => setUnlockPassword(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleUnlock()}
                      placeholder="Enter master password..."
                      className="w-full bg-black/30 text-gray-200 text-sm p-3 rounded border border-white/20 focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  {error && (
                    <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded">
                      <p className="text-sm text-red-400">{error}</p>
                    </div>
                  )}

                  <button
                    onClick={handleUnlock}
                    disabled={!unlockPassword}
                    className="w-full bg-blue-500/80 text-white py-3 rounded font-semibold text-sm hover:bg-blue-600/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors backdrop-blur-sm"
                  >
                    Unlock
                  </button>
                </div>
              </>
            )}

            {/* Manage View */}
            {view === 'manage' && (
              <>
                <div className="glass-node-header flex items-center justify-between px-6 py-4">
                  <h2 className="text-white font-bold text-lg">API Key Manager</h2>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleLock}
                      className="text-gray-400 hover:text-white transition-colors text-sm"
                      title="Lock session"
                    >
                      🔒 Lock
                    </button>
                    <button
                      onClick={() => setShowChangePassword(true)}
                      className="text-gray-400 hover:text-white transition-colors text-sm"
                      title="Change password"
                    >
                      🔑 Change Password
                    </button>
                    <button
                      onClick={onClose}
                      className="text-gray-400 hover:text-white transition-colors text-2xl"
                    >
                      ×
                    </button>
                  </div>
                </div>

                {/* Change Password Modal */}
                {showChangePassword && (
                  <div className="glass-node-content p-6 border-b border-white/10">
                    <h3 className="text-white font-semibold text-sm mb-4">Change Master Password</h3>
                    
                    <div className="mb-3">
                      <label className="text-xs text-gray-400 block mb-2">Current Password:</label>
                      <input
                        type="password"
                        value={oldPassword}
                        onChange={(e) => setOldPassword(e.target.value)}
                        placeholder="Enter current password..."
                        className="w-full bg-black/30 text-gray-200 text-sm p-3 rounded border border-white/20 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    
                    <div className="mb-3">
                      <label className="text-xs text-gray-400 block mb-2">New Password:</label>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Enter new password..."
                        className="w-full bg-black/30 text-gray-200 text-sm p-3 rounded border border-white/20 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    
                    <div className="mb-3">
                      <label className="text-xs text-gray-400 block mb-2">Confirm New Password:</label>
                      <input
                        type="password"
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        placeholder="Confirm new password..."
                        className="w-full bg-black/30 text-gray-200 text-sm p-3 rounded border border-white/20 focus:border-blue-500 focus:outline-none"
                      />
                    </div>

                    {error && (
                      <div className="mb-3 p-3 bg-red-500/10 border border-red-500/30 rounded">
                        <p className="text-sm text-red-400">{error}</p>
                      </div>
                    )}

                    {passwordErrors.length > 0 && (
                      <div className="mb-3 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded">
                        <p className="text-xs text-yellow-400 font-semibold mb-2">Password Requirements:</p>
                        <ul className="text-xs text-yellow-300 space-y-1">
                          {passwordErrors.map((err, idx) => (
                            <li key={idx}>• {err}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="flex gap-2">
                      <button
                        onClick={handleChangePassword}
                        disabled={!oldPassword || !newPassword || !confirmNewPassword}
                        className="flex-1 bg-blue-500/80 text-white py-2 rounded font-semibold text-sm hover:bg-blue-600/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors backdrop-blur-sm"
                      >
                        Change Password
                      </button>
                      <button
                        onClick={() => {
                          setShowChangePassword(false);
                          setOldPassword('');
                          setNewPassword('');
                          setConfirmNewPassword('');
                          setError('');
                          setPasswordErrors([]);
                        }}
                        className="flex-1 bg-white/10 text-white py-2 rounded font-semibold text-sm hover:bg-white/20 transition-colors backdrop-blur-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                <div className="glass-node-content p-6 flex-1 overflow-y-auto">
                  {/* Provider Selection */}
                  <div className="mb-4">
                    <label className="text-xs text-gray-400 block mb-2">Select Provider:</label>
                    <div className="grid grid-cols-2 gap-2">
                      {(Object.keys(PROVIDER_NAMES) as LLMProvider[]).map(provider => (
                        <button
                          key={provider}
                          onClick={() => setSelectedProvider(provider)}
                          className={`p-2 rounded-lg border transition-all ${
                            selectedProvider === provider
                              ? 'border-blue-500 bg-blue-500/20'
                              : 'border-white/20 bg-white/5 hover:border-white/30'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="text-left flex-1">
                              <div className="text-white font-semibold text-xs">
                                {PROVIDER_NAMES[provider]}
                              </div>
                              <div className="text-[10px] text-gray-400 mt-0.5">
                                {savedKeys.get(provider) ? '✓ API Key Set' : 'No API Key'}
                              </div>
                            </div>
                            {provider === 'ollama' && (
                              <span className="text-green-400 text-[10px] ml-2">🏠 Local</span>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* LiteLLM Provider-Key Pairs Section */}
                  {selectedProvider === 'litellm' && (
                    <div className="mb-4 p-4 bg-indigo-500/10 border border-indigo-500/30 rounded">
                      <h3 className="text-white font-semibold text-sm mb-3">LiteLLM Provider Keys</h3>
                      <p className="text-xs text-gray-400 mb-3">
                        Add API keys for each LiteLLM provider you want to use. These keys are encrypted and stored securely.
                      </p>
                      
                      {/* Add New Provider-Key Pair */}
                      <div className="mb-4 p-3 bg-black/20 rounded">
                        <div className="grid grid-cols-2 gap-2 mb-2">
                          <div>
                            <label className="text-xs text-gray-400 block mb-1">Provider:</label>
                            <select
                              value={newLiteLLMProvider}
                              onChange={(e) => setNewLiteLLMProvider(e.target.value)}
                              className="w-full bg-black/30 text-gray-200 text-xs p-2 rounded border border-white/20 focus:border-blue-500 focus:outline-none"
                            >
                              <option value="">Select provider...</option>
                              {Object.keys(LITELLM_PROVIDERS).map(provider => (
                                <option key={provider} value={provider}>
                                  {LITELLM_PROVIDERS[provider].name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="text-xs text-gray-400 block mb-1">API Key:</label>
                            <input
                              type="password"
                              value={newLiteLLMKey}
                              onChange={(e) => setNewLiteLLMKey(e.target.value)}
                              placeholder="Enter API key..."
                              className="w-full bg-black/30 text-gray-200 text-xs p-2 rounded border border-white/20 focus:border-blue-500 focus:outline-none"
                            />
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={handleAddLiteLLMKey}
                            disabled={!newLiteLLMProvider.trim() || !newLiteLLMKey.trim()}
                            className="flex-1 bg-indigo-500/80 text-white py-2 rounded text-xs font-semibold hover:bg-indigo-600/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors backdrop-blur-sm"
                          >
                            Add Key
                          </button>
                          {newLiteLLMProvider && LITELLM_PROVIDERS[newLiteLLMProvider] && (
                            <a
                              href={LITELLM_PROVIDERS[newLiteLLMProvider].url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 bg-white/10 text-white py-2 rounded text-xs text-center hover:bg-white/20 transition-colors backdrop-blur-sm"
                            >
                              Get API Key →
                            </a>
                          )}
                        </div>
                      </div>
                      
                      {/* Existing Provider-Key Pairs List */}
                      {litellmProviderKeys.size > 0 && (
                        <div>
                          <label className="text-xs text-gray-400 block mb-2">Saved Keys:</label>
                          <div className="space-y-2 max-h-40 overflow-y-auto">
                            {Array.from(litellmProviderKeys.entries()).map(([provider, key]) => (
                              <div key={provider} className="flex items-center justify-between p-2 bg-black/20 rounded border border-white/10">
                                <div className="flex-1">
                                  <div className="text-white font-semibold text-xs">
                                    {LITELLM_PROVIDERS[provider]?.name || provider}
                                  </div>
                                  <div className="text-[10px] text-gray-400 mt-0.5">
                                    {key.substring(0, 8)}***{key.length > 8 ? key.substring(key.length - 4) : ''}
                                  </div>
                                </div>
                                <button
                                  onClick={() => handleDeleteLiteLLMKey(provider)}
                                  className="text-xs text-red-400 hover:text-red-300 ml-2"
                                  title="Delete key"
                                >
                                  ×
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {litellmProviderKeys.size === 0 && (
                        <div className="p-3 bg-yellow-500/10 border border-yellow-500/30 rounded">
                          <p className="text-xs text-yellow-400">
                            No LiteLLM provider keys added yet. Add your first key above.
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* API Key Input for non-LiteLLM providers */}
                  {selectedProvider !== 'ollama' && selectedProvider !== 'litellm' && (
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
                        {savedKeys.get(selectedProvider) && (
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

                  {error && !showChangePassword && (
                    <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded">
                      <p className="text-sm text-red-400">{error}</p>
                    </div>
                  )}

                  {/* Save Button */}
                  {selectedProvider !== 'litellm' && (
                    <button
                      onClick={handleSave}
                      disabled={selectedProvider !== 'ollama' && !apiKey.trim()}
                      className="w-full bg-blue-500/80 text-white py-3 rounded font-semibold text-sm hover:bg-blue-600/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors backdrop-blur-sm"
                    >
                      {selectedProvider === 'ollama' ? 'Close' : 'Save API Key'}
                    </button>
                  )}
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
