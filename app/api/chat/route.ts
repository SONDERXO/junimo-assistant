import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { streamText } from 'ai';
import { maxContextMessages, maxPromptLength } from '../../chat-message';
import type { ChatMessage } from '../../chat-message';
import { cropNotesFor } from '../../crops';

const ollamaUrl = 'http://127.0.0.1:11434';
const ollama = createOpenAICompatible({ name: 'ollama', baseURL: `${ollamaUrl}/v1` });

function isChatMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== 'object' || !('role' in value) || !('content' in value)) return false;

  return (value.role === 'user' || value.role === 'assistant') &&
    typeof value.content === 'string' && Boolean(value.content.trim()) &&
    (value.role === 'assistant' || value.content.length <= maxPromptLength);
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const messages: unknown = body?.messages;

  if (!Array.isArray(messages) || messages.length > maxContextMessages ||
      !messages.every(isChatMessage) || messages.at(-1)?.role !== 'user') {
    return Response.json({ error: 'Send a valid conversation ending in a question.' }, { status: 400 });
  }

  const model = process.env.OLLAMA_MODEL?.trim() || 'qwen2.5:3b';
  const modelInfo = await fetch(`${ollamaUrl}/api/show`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model }),
    signal: AbortSignal.timeout(5000),
  }).catch(() => null);

  if (modelInfo?.status === 404) {
    return Response.json({ error: `Model missing. Run ollama pull ${model}, then retry.` }, { status: 503 });
  }
  if (!modelInfo?.ok) {
    return Response.json({ error: 'Ollama is unavailable. Open Ollama on this computer, then retry.' }, { status: 503 });
  }
  const details = await modelInfo.json();
  if (details.remote_host || details.remote_model || model.endsWith(':cloud')) {
    return Response.json({ error: 'Choose a local model in OLLAMA_MODEL, then restart the app.' }, { status: 503 });
  }

  const cropReference = cropNotesFor(messages);
  const instructions = 'You are Junimo Assistant, an unofficial Stardew Valley guide. Use the player’s earlier messages to answer follow-up questions. Give concise, practical advice. Say when you are unsure about game mechanics and flag major spoilers.';
  const reply = streamText({
    model: ollama.chatModel(model),
    system: cropReference ? `${instructions}\n\n${cropReference.notes}` : instructions,
    messages: messages.map(({ role, content }) => ({ role, content })),
    maxOutputTokens: 700,
    maxRetries: 0,
    abortSignal: request.signal,
  });

  return reply.toTextStreamResponse(cropReference ? { headers: { 'X-Junimo-Reference': cropReference.season } } : undefined);
}
