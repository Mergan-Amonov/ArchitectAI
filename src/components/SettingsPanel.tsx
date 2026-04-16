'use client';

import { useState, useEffect } from 'react';
import { useAIConfig, type AIMode } from '@/hooks/useAIConfig';

interface SettingsPanelProps {
  onClose: () => void;
}

export function SettingsPanel({ onClose }: SettingsPanelProps) {
  const config = useAIConfig();
  const [mode, setModeState] = useState<AIMode>('server');
  const [apiKey, setApiKey] = useState('');
  const [ollamaUrl, setOllamaUrl] = useState('http://localhost:11434');
  const [ollamaModel, setOllamaModel] = useState('llama3.2');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setModeState(config.getMode());
    setApiKey(config.getAnthropicKey());
    setOllamaUrl(config.getOllamaUrl());
    setOllamaModel(config.getOllamaModel());
  }, []);

  const handleSave = () => {
    config.setMode(mode);
    config.setAnthropicKey(apiKey.trim());
    config.setOllamaUrl(ollamaUrl.trim() || 'http://localhost:11434');
    config.setOllamaModel(ollamaModel.trim() || 'llama3.2');
    setSaved(true);
    setTimeout(() => { setSaved(false); onClose(); }, 800);
  };

  const hasServerKey = process.env.NEXT_PUBLIC_HAS_SERVER_KEY === 'true';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={onClose}>
      <div
        className="bg-white rounded-xl shadow-xl w-96 p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-gray-800">AI Settings</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-lg leading-none">×</button>
        </div>

        {/* Mode tabs */}
        <div className="flex gap-1 mb-4 bg-gray-100 rounded-lg p-1">
          {(['server', 'byok', 'ollama'] as AIMode[]).map((m) => (
            <button
              key={m}
              onClick={() => setModeState(m)}
              className={`flex-1 text-xs py-1.5 rounded-md font-medium transition-colors ${
                mode === m
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {m === 'server' ? 'Server' : m === 'byok' ? 'My API Key' : 'Local (Ollama)'}
            </button>
          ))}
        </div>

        {/* Server mode */}
        {mode === 'server' && (
          <div className="space-y-3">
            {hasServerKey ? (
              <p className="text-xs text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                ✓ Server API key is configured. Requests go through the server.
              </p>
            ) : (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                ⚠ No server key configured. Switch to <strong>My API Key</strong> or <strong>Local (Ollama)</strong>.
              </p>
            )}
            <p className="text-xs text-gray-500">
              Server mode uses the deploy-time <code className="bg-gray-100 px-1 rounded">ANTHROPIC_API_KEY</code>.
            </p>
          </div>
        )}

        {/* BYOK mode */}
        {mode === 'byok' && (
          <div className="space-y-3">
            <p className="text-xs text-gray-500">
              Your key is stored in browser localStorage and sent directly to Anthropic.
              Get yours at{' '}
              <a href="https://console.anthropic.com" target="_blank" rel="noreferrer" className="text-indigo-600 underline">
                console.anthropic.com
              </a>
            </p>
            <div>
              <label className="text-xs font-medium text-gray-700 block mb-1">API Key</label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-ant-..."
                className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-300"
              />
            </div>
            {apiKey && (
              <button
                onClick={() => setApiKey('')}
                className="text-xs text-red-500 hover:underline"
              >
                Clear key
              </button>
            )}
          </div>
        )}

        {/* Ollama mode */}
        {mode === 'ollama' && (
          <div className="space-y-3">
            <p className="text-xs text-gray-500">
              Runs locally. Start Ollama first:
            </p>
            <pre className="text-xs bg-gray-900 text-green-400 rounded-lg px-3 py-2 overflow-x-auto">
              OLLAMA_ORIGINS=* ollama serve{'\n'}ollama pull llama3.2
            </pre>
            <div>
              <label className="text-xs font-medium text-gray-700 block mb-1">Ollama URL</label>
              <input
                type="text"
                value={ollamaUrl}
                onChange={(e) => setOllamaUrl(e.target.value)}
                placeholder="http://localhost:11434"
                className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-300"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-700 block mb-1">Model</label>
              <input
                type="text"
                value={ollamaModel}
                onChange={(e) => setOllamaModel(e.target.value)}
                placeholder="llama3.2"
                className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-300"
              />
            </div>
          </div>
        )}

        <div className="flex gap-2 mt-5">
          <button
            onClick={onClose}
            className="flex-1 text-xs px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={mode === 'byok' && !apiKey.trim()}
            title={mode === 'byok' && !apiKey.trim() ? 'Enter API key first' : ''}
            className="flex-1 text-xs px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {saved ? '✓ Saved' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}
