const charactersPerSecond = 100;
const catchUpSeconds = 1.6;

export function createReplyProgress(chatId: string) {
  let text = '';
  const listeners = new Set<() => void>();
  return {
    chatId,
    getSnapshot: () => text,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    show(partial: string) {
      text = partial;
      listeners.forEach((listener) => listener());
    },
  };
}

export type ReplyProgress = ReturnType<typeof createReplyProgress>;

export async function readReply(body: ReadableStream<Uint8Array<ArrayBuffer>>, onText: (text: string) => void, signal: AbortSignal) {
  signal.throwIfAborted();
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const characters: string[] = [];
  let shown = 0;
  let visibleText = '';
  let pace = charactersPerSecond;
  let progress = 0;
  let lastFrame = 0;
  let frame: number | undefined;
  let finishTyping: (() => void) | undefined;

  function showThrough(end: number) {
    if (end > shown) {
      visibleText += characters.slice(shown, end).join('');
      shown = end;
      onText(visibleText);
    }

    if (shown === characters.length) {
      pace = charactersPerSecond;
      progress = 0;
      finishTyping?.();
      finishTyping = undefined;
    }
  }

  function reveal(time: number) {
    frame = undefined;
    progress += Math.max(0, time - lastFrame) * pace / 1000;
    lastFrame = time;
    const nextCharacters = Math.floor(progress);
    progress -= nextCharacters;

    showThrough(reducedMotion.matches ? characters.length : Math.min(shown + nextCharacters, characters.length));
    if (shown < characters.length) frame = requestAnimationFrame(reveal);
  }

  function revealInBackground() {
    if (!document.hidden) return;
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    showThrough(characters.length);
  }

  function cancel() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    finishTyping?.();
    void reader.cancel().catch(() => {});
  }

  document.addEventListener('visibilitychange', revealInBackground);
  signal.addEventListener('abort', cancel, { once: true });
  try {
    while (true) {
      const { done, value } = await reader.read();
      signal.throwIfAborted();
      if (done) break;
      for (const character of value) characters.push(character);

      if (document.hidden) {
        revealInBackground();
      } else if (shown < characters.length) {
        pace = Math.max(pace, (characters.length - shown) / catchUpSeconds);
        if (frame === undefined) {
          lastFrame = performance.now();
          frame = requestAnimationFrame(reveal);
        }
      }
    }

    if (shown < characters.length) {
      await new Promise<void>((resolve) => { finishTyping = resolve; });
    }
    signal.throwIfAborted();
    return visibleText;
  } finally {
    if (frame !== undefined) cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange', revealInBackground);
    signal.removeEventListener('abort', cancel);
    reader.releaseLock();
  }
}
