export type AIMode = 'server' | 'byok' | 'ollama';

const KEYS = {
  mode: 'ai_mode',
  anthropicKey: 'anthropic_key',
  ollamaUrl: 'ollama_url',
  ollamaModel: 'ollama_model',
} as const;

export function useAIConfig() {
  const getMode = (): AIMode => {
    try {
      return (localStorage.getItem(KEYS.mode) as AIMode) ?? 'server';
    } catch {
      return 'server';
    }
  };

  const setMode = (mode: AIMode) => {
    try {
      localStorage.setItem(KEYS.mode, mode);
    } catch {}
  };

  const getAnthropicKey = (): string => {
    try {
      return localStorage.getItem(KEYS.anthropicKey) ?? '';
    } catch {
      return '';
    }
  };

  const setAnthropicKey = (key: string) => {
    try {
      if (key) {
        localStorage.setItem(KEYS.anthropicKey, key);
      } else {
        localStorage.removeItem(KEYS.anthropicKey);
      }
    } catch {}
  };

  const getOllamaUrl = (): string => {
    try {
      return localStorage.getItem(KEYS.ollamaUrl) ?? 'http://localhost:11434';
    } catch {
      return 'http://localhost:11434';
    }
  };

  const setOllamaUrl = (url: string) => {
    try {
      localStorage.setItem(KEYS.ollamaUrl, url);
    } catch {}
  };

  const getOllamaModel = (): string => {
    try {
      return localStorage.getItem(KEYS.ollamaModel) ?? 'llama3.2';
    } catch {
      return 'llama3.2';
    }
  };

  const setOllamaModel = (model: string) => {
    try {
      localStorage.setItem(KEYS.ollamaModel, model);
    } catch {}
  };

  return {
    getMode,
    setMode,
    getAnthropicKey,
    setAnthropicKey,
    getOllamaUrl,
    setOllamaUrl,
    getOllamaModel,
    setOllamaModel,
  };
}
