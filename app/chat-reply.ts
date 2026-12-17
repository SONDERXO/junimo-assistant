const charactersPerSecond = 90;
const catchUpSeconds = 2.2;

export async function readReply(body: ReadableStream<Uint8Array<ArrayBuffer>>, onText: (text: string) => void) {
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const characters: string[] = [];
  let shown = 0;
  let pace = charactersPerSecond;
  let progress = 0;
  let lastFrame = 0;
  let frame: number | undefined;
  let finishTyping: (() => void) | undefined;

  function showThrough(end: number) {
    if (end > shown) {
      shown = end;
      onText(characters.slice(0, shown).join(''));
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

  document.addEventListener('visibilitychange', revealInBackground);
  try {
    while (true) {
      const { done, value } = await reader.read();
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
    return characters.join('');
  } finally {
    if (frame !== undefined) cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange', revealInBackground);
    reader.releaseLock();
  }
}
