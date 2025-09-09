import React, { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { Button } from './ui/Button';
import { Input } from './ui/Input';

export const ApiKeyModal: React.FC = () => {
  const { showApiKeyModal, setShowApiKeyModal, setApiKey, apiKey } = useAppStore();
  const [inputValue, setInputValue] = useState(apiKey || '');
  const [isValidating, setIsValidating] = useState(false);

  const handleSave = async () => {
    if (!inputValue.trim()) {
      alert('Please enter a valid API key');
      return;
    }

    setIsValidating(true);
    
    try {
      // Basic validation - just check if it looks like a valid API key format
      if (!inputValue.startsWith('AIza') || inputValue.length < 20) {
        throw new Error('Invalid API key format. Gemini API keys should start with "AIza" and be at least 20 characters long.');
      }

      setApiKey(inputValue.trim());
      setShowApiKeyModal(false);
      setInputValue('');
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Invalid API key');
    } finally {
      setIsValidating(false);
    }
  };

  const handleClose = () => {
    setShowApiKeyModal(false);
    setInputValue(apiKey || '');
  };

  const handleClear = () => {
    setApiKey(null);
    setInputValue('');
    setShowApiKeyModal(false);
  };

  if (!showApiKeyModal) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-white">Gemini API Key</h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="mb-4">
          <div className="text-gray-300 text-sm mb-4">
            <p className="mb-3">
              To use this image editor, you need to provide your own Google Gemini API key. 
              Your API key will be stored locally in your browser and never sent to our servers.
            </p>
            <div className="bg-yellow-900/30 border border-yellow-500/50 rounded-lg p-3 mb-3">
              <p className="text-yellow-200 text-xs">
                ⚠️ <strong>Important:</strong> This app requires <strong>Vertex AI</strong> access for image generation. 
                Regular Google AI Studio API keys only support text generation, not image generation.
              </p>
            </div>
          </div>
          
          <div className="mb-4">
            <label htmlFor="apiKey" className="block text-sm font-medium text-gray-300 mb-2">
              API Key
            </label>
            <Input
              id="apiKey"
              type="password"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Enter your Gemini API key (AIza...)"
              className="w-full"
              disabled={isValidating}
            />
          </div>

          <div className="text-xs text-gray-400 mb-4">
            <p className="mb-2">For image generation, you need Vertex AI:</p>
            <ol className="list-decimal list-inside space-y-1">
              <li>Set up a <a href="https://console.cloud.google.com/" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300">Google Cloud Project</a></li>
              <li>Enable Vertex AI API and billing</li>
              <li>Create service account credentials</li>
              <li>Use Vertex AI authentication (not simple API keys)</li>
            </ol>
            <p className="mt-2 text-yellow-300">
              Or try a <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300">Google AI Studio key</a> to see the limitation message.
            </p>
          </div>
        </div>

        <div className="flex gap-3">
          <Button
            onClick={handleSave}
            disabled={isValidating || !inputValue.trim()}
            className="flex-1"
          >
            {isValidating ? 'Validating...' : 'Save Key'}
          </Button>
          
          {apiKey && (
            <Button
              onClick={handleClear}
              variant="outline"
              className="flex-1"
            >
              Clear Key
            </Button>
          )}
          
          <Button
            onClick={handleClose}
            variant="outline"
          >
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
};
