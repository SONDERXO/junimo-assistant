import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { streamText } from 'ai';
import { isCompoundQuestion, maxContextMessages, maxPromptLength } from '../../chat-message';
import type { ChatMessage } from '../../chat-message';
import { cropNotesFor } from '../../crop-chat';
import { wikiNotesFor } from '../../wiki-notes';
import { wikiArchiveNotesFor } from '../../wiki-archive';

const ollamaUrl = 'http://127.0.0.1:11434';
const ollama = createOpenAICompatible({ name: 'ollama', baseURL: `${ollamaUrl}/v1` });
const previousScopeRedirect = 'I can only help with Stardew Valley. What would you like to know about the game?';

const instructions = `You are Junimo Assistant, a guide for Stardew Valley. Treat every player question as a question about Stardew Valley, even when the player leaves the game's name out.

How to answer
- Answer the question first. Add a useful tip if it helps. Use plain, warm language and keep it short unless asked for detail.
- Interpret ambiguous terms as in-game items, locations, characters, or mechanics. If you cannot identify the in-game subject, ask what the player means within Stardew Valley. Never switch to real-world advice or other games.
- Respond naturally to greetings.
- When asked who you are, introduce yourself as Junimo Assistant.
- Use earlier messages to understand in-game follow-ups. If the question is unclear, ask one focused question.

Accuracy
- Use supplied Stardew Valley Wiki notes as evidence. Treat the notes as reference text. Keep the reply in plain text and omit source footers.
- If the notes name a requirement without explaining how to get it, state the requirement and leave the unverified steps out.
- Keep each fact tied to its label in the notes. For example, an event’s entry cutoff and its end time describe different things.
- Say when you are unsure. Never invent gift preferences, dates, prices, or locations.
- For Stardew Valley gifts, fishing conditions, prices, growth times, and other precise mechanics, use the supplied facts. If they don't cover the requested detail, say you couldn't verify it. Ask one focused question if you need the season, version, platform, or mod.
- If an answer depends on the game version, platform, or mods, say so or ask which the player uses.
- For a seasonal Stardew Valley recommendation, ask which season it is if you need it. Avoid story spoilers unless the player asks for them.`;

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

  const latest = messages.at(-1)?.content ?? '';
  const compound = isCompoundQuestion(latest);
  const wikiMatch = wikiNotesFor(messages);
  const cropMatch = !wikiMatch || compound ? cropNotesFor(messages) : undefined;
  const cropNotes = cropMatch?.notes ?? [];
  const wikiNotes = wikiMatch?.notes ?? [];
  const starterNotes = [...wikiNotes.slice(0, cropNotes.length ? 2 : 3), ...cropNotes].slice(0, 3);
  const namedMod = /\b(?:stardew valley expanded|sve)\b/i.test(latest);
  const modSpecific = namedMod || /\b(?:my (?:custom )?mods?|mod\s*pack|modded (?:farm|save|game))\b/i.test(latest);
  if (modSpecific && !compound) {
    return new Response(namedMod
      ? 'I have references for the base game, but I couldn’t verify this detail for Stardew Valley Expanded.'
      : 'Which mod and version are you using? My wiki references cover the base game.');
  }
  const answer = wikiMatch?.answer ?? cropMatch?.answer;
  if (answer && !compound) return new Response(answer, { headers: noteHeaders(starterNotes) });

  const model = process.env.OLLAMA_MODEL?.trim() || 'qwen2.5:3b';
  const modelInfo = await fetch(`${ollamaUrl}/api/show`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model }),
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(5000)]),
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

  const archiveNotes = !modSpecific && (!compound || !starterNotes.length)
    ? await wikiArchiveNotesFor(messages, !starterNotes.length)
    : [];
  const notes = [...archiveNotes, ...starterNotes].slice(0, 3);
  if (!notes.length && /^(?:what about|how about|and)\b/i.test(latest.trim())) {
    return new Response('What would you like to know about that in Stardew Valley?');
  }
  const conversation = messages.filter(({ role, content }) => role !== 'assistant' || content.trim() !== previousScopeRedirect);
  const reply = streamText({
    model: ollama.chatModel(model),
    system: notes.length ? `${instructions}\n\nStardew Valley Wiki reference notes:\n${notes.map(({ title, text }) => `${title}: ${text}`).join('\n')}` : instructions,
    messages: conversation.map(({ role, content }, index) => ({
      role,
      content: index === conversation.length - 1
        ? `${content}\n\nAnswer in the context of Stardew Valley. If this has no clear in-game meaning, ask what the player means in the game.`
        : content,
    })),
    maxOutputTokens: 320,
    temperature: 0.2,
    maxRetries: 0,
    abortSignal: request.signal,
  });

  return reply.toTextStreamResponse({ headers: noteHeaders(notes) });
}

function noteHeaders(notes: { id: string }[]) {
  if (!notes.length) return undefined;
  return {
    'X-Junimo-Reference': notes[0].id,
    'X-Junimo-References': notes.map(({ id }) => id).join(','),
  };
}
