import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { streamText } from 'ai';
import { maxContextMessages, maxPromptLength } from '../../chat-message';
import type { ChatMessage } from '../../chat-message';
import { cropNotesFor, seedPriceAnswerFor } from '../../crops';
import { wikiNotesFor } from '../../wiki-notes';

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

  const wikiReference = wikiNotesFor(messages);
  const cropReference = wikiReference ? undefined : cropNotesFor(messages);
  const reference = wikiReference?.id ?? cropReference?.season;
  const notes = wikiReference?.notes ?? cropReference?.notes;
  const latest = messages.at(-1)?.content ?? '';
  const answer = wikiReference?.answer ?? (cropReference && seedPriceAnswerFor(latest, cropReference.season));
  const headers = reference ? { 'X-Junimo-Reference': reference } : undefined;
  if (answer) return new Response(answer, { headers });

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

  const instructions = [
    'You are Junimo Assistant, a friendly Stardew Valley guide. Respond naturally to greetings and give practical advice for general questions.',
    'Use earlier messages for context. Ask one focused question when a missing detail would change the advice. Flag major spoilers.',
    'Lead with the answer in plain text. Use one to three short sentences for simple questions.',
    'Use any supplied wiki notes for the facts they cover. Give general guidance when there is no matching note and mention uncertainty only when it affects a specific claim. The app handles citations, so do not invent sources or links.',
  ].join(' ');
  const reply = streamText({
    model: ollama.chatModel(model),
    system: notes ? `${instructions}\n\nStardew Valley Wiki notes:\n${notes}` : instructions,
    messages: messages.map(({ role, content }) => ({ role, content })),
    maxOutputTokens: 320,
    maxRetries: 0,
    abortSignal: request.signal,
  });

  return reply.toTextStreamResponse({ headers });
}
