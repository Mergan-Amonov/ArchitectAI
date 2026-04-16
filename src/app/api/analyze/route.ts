export const runtime = 'nodejs';

import Anthropic from '@anthropic-ai/sdk';
import { SCENARIOS } from '@/data/scenarios';
import { buildSystemPrompt } from '@/lib/prompts';

const client = new Anthropic();

interface Message {
  role: 'user' | 'assistant';
  content: string;
  _isDiagram?: boolean;
}

interface RequestBody {
  nodes?: unknown[];
  messages?: Message[];
  scenarioId?: string;
}

export async function POST(request: Request) {
  let body: RequestBody;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const { nodes, messages = [], scenarioId } = body;

  // Validate: need either nodes (initial call) or messages (follow-up)
  if (!nodes && messages.length === 0) {
    return Response.json({ error: 'Missing nodes or messages' }, { status: 400 });
  }

  const scenario = scenarioId ? SCENARIOS[scenarioId] : undefined;
  const systemPrompt = buildSystemPrompt(scenario);

  // Strip _isDiagram metadata before sending to Claude
  const claudeMessages: Anthropic.MessageParam[] = messages.map(({ role, content }) => ({
    role,
    content,
  }));

  try {
    const stream = client.messages.stream({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system: systemPrompt,
      messages: claudeMessages,
    });

    const readable = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        try {
          for await (const event of stream) {
            if (
              event.type === 'content_block_delta' &&
              event.delta.type === 'text_delta'
            ) {
              // Escape newlines inside the JSON value so the SSE envelope stays single-line
              const escaped = event.delta.text.replace(/\n/g, '\\n');
              const chunk = `data: ${JSON.stringify({ text: escaped })}\n\n`;
              controller.enqueue(encoder.encode(chunk));
            }
          }
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`));
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Stream error';
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ error: msg })}\n\n`)
          );
        } finally {
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    // context_window_exceeded → 400 so client shows "Conversation too long"
    if (msg.includes('context_window_exceeded')) {
      return Response.json({ error: 'context_window_exceeded' }, { status: 400 });
    }
    return Response.json({ error: msg }, { status: 500 });
  }
}
