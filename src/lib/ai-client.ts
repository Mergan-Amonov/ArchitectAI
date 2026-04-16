import Anthropic from '@anthropic-ai/sdk';
import { buildSystemPrompt } from '@/lib/prompts';
import { SCENARIOS } from '@/data/scenarios';
import type { AIMode } from '@/hooks/useAIConfig';

export type AIChunk = { text: string } | { done: true } | { error: string };

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface AIConfig {
  getMode: () => AIMode;
  getAnthropicKey: () => string;
  getOllamaUrl: () => string;
  getOllamaModel: () => string;
}

export async function* analyzeStream(
  messages: Message[],
  scenarioId: string | undefined,
  config: AIConfig,
  signal?: AbortSignal
): AsyncGenerator<AIChunk> {
  const mode = config.getMode();

  if (mode === 'server') {
    yield* streamFromServer(messages, scenarioId, signal);
  } else if (mode === 'byok') {
    yield* streamFromBYOK(messages, scenarioId, config.getAnthropicKey(), signal);
  } else {
    yield* streamFromOllama(messages, scenarioId, config.getOllamaUrl(), config.getOllamaModel(), signal);
  }
}

// --- Server mode (existing /api/analyze route) ---

async function* streamFromServer(
  messages: Message[],
  scenarioId: string | undefined,
  signal?: AbortSignal
): AsyncGenerator<AIChunk> {
  let res: Response;
  try {
    res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, scenarioId }),
      signal,
    });
  } catch {
    yield { error: 'Server unreachable. Switch to BYOK or Ollama in Settings.' };
    return;
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    if ((err as { error?: string }).error === 'context_window_exceeded') {
      yield { error: 'context_window_exceeded' };
    } else if (res.status === 429) {
      yield { error: 'Too many requests. Wait a moment and try again.' };
    } else {
      yield { error: `Server error (${res.status}). Try again or switch to BYOK in Settings.` };
    }
    return;
  }

  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split('\n\n');
    buffer = parts.pop() ?? '';
    for (const part of parts) {
      const line = part.trim();
      if (!line.startsWith('data:')) continue;
      try {
        const json = JSON.parse(line.slice(5).trim()) as { done?: boolean; error?: string; text?: string };
        if (json.done) { yield { done: true }; return; }
        if (json.error) { yield { error: json.error }; return; }
        if (json.text) yield { text: json.text.replace(/\\n/g, '\n') };
      } catch { /* malformed chunk */ }
    }
  }
}

// --- BYOK mode (client-side Anthropic SDK) ---
// Safe to use dangerouslyAllowBrowser: the key belongs to the user, not the operator.

async function* streamFromBYOK(
  messages: Message[],
  scenarioId: string | undefined,
  apiKey: string,
  signal?: AbortSignal
): AsyncGenerator<AIChunk> {
  if (!apiKey) {
    yield { error: 'No API key set. Enter your Anthropic key in Settings.' };
    return;
  }

  const scenario = scenarioId ? SCENARIOS[scenarioId] : undefined;
  const systemPrompt = buildSystemPrompt(scenario);

  let client: Anthropic;
  try {
    client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  } catch {
    yield { error: 'Failed to initialize Anthropic client. Check your API key.' };
    return;
  }

  try {
    const stream = client.messages.stream({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system: systemPrompt,
      messages,
    });

    for await (const event of stream) {
      if (signal?.aborted) return;
      if (
        event.type === 'content_block_delta' &&
        event.delta.type === 'text_delta'
      ) {
        yield { text: event.delta.text };
      }
    }
    yield { done: true };
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) {
      yield { error: 'Invalid API key. Check your key in Settings.' };
    } else if (err instanceof Anthropic.RateLimitError) {
      yield { error: 'Rate limit reached. Wait a moment and try again.' };
    } else if (err instanceof Anthropic.APIError) {
      yield { error: `Anthropic error (${err.status}): ${err.message}` };
    } else {
      yield { error: 'Unexpected error during analysis.' };
    }
  }
}

// --- Ollama mode (local model via localhost) ---

interface OllamaChunk {
  message?: { content?: string };
  done?: boolean;
}

async function* streamFromOllama(
  messages: Message[],
  scenarioId: string | undefined,
  ollamaUrl: string,
  model: string,
  signal?: AbortSignal
): AsyncGenerator<AIChunk> {
  const scenario = scenarioId ? SCENARIOS[scenarioId] : undefined;
  const systemPrompt = buildSystemPrompt(scenario);

  const ollamaMessages = [
    { role: 'system', content: systemPrompt },
    ...messages,
  ];

  let res: Response;
  try {
    res = await fetch(`${ollamaUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages: ollamaMessages, stream: true }),
      signal,
    });
  } catch {
    yield {
      error: `Cannot connect to Ollama at ${ollamaUrl}. Make sure it's running:\n  OLLAMA_ORIGINS=* ollama serve`,
    };
    return;
  }

  if (!res.ok) {
    yield { error: `Ollama error (${res.status}). Check model name and try again.` };
    return;
  }

  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const json = JSON.parse(line) as OllamaChunk;
        if (json.message?.content) yield { text: json.message.content };
        if (json.done) { yield { done: true }; return; }
      } catch { /* malformed NDJSON */ }
    }
  }

  yield { done: true };
}
