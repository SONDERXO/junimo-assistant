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
  if (!reference || !notes) {
    const needsSeason = /\b(?:which|what|best)\b.*\b(?:crops?|seeds?|plant)\b/i.test(latest);
    return new Response(needsSeason
      ? 'Which season are you in? I can use the Stardew Valley Wiki crop notes to suggest what to plant.'
      : 'I don’t have a verified Stardew Valley Wiki note for that question yet. Try naming the crop, fish, villager, or mechanic you’re asking about.');
  }

  const answer = wikiReference?.answer ?? (cropReference && seedPriceAnswerFor(latest, cropReference.season));
  const headers = { 'X-Junimo-Reference': reference };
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

  const instructions = 'You are Junimo Assistant. Use the conversation for context and the verified Stardew Valley Wiki notes below for game facts. If the notes do not answer the question, say what you could not verify. Ask one focused question if player context is missing. Lead with the answer in plain text. For a simple question, use one to three short sentences. Flag major spoilers and let the app provide the source link.';
  const reply = streamText({
    model: ollama.chatModel(model),
    system: `${instructions}\n\n${notes}`,
    messages: messages.map(({ role, content }) => ({ role, content })),
    maxOutputTokens: 320,
    maxRetries: 0,
    abortSignal: request.signal,
  });

  return reply.toTextStreamResponse({ headers });
}
