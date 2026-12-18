export const wikiOrigin = 'https://stardewvalleywiki.com';

export type WikiNote = { id: string; title: string; text: string; url: string };

export const unverifiedReply = 'I couldn’t verify that from the Stardew Valley Wiki references I have.';

export function wikiPage(title: string) {
  const path = encodeURIComponent(title.replaceAll(' ', '_')).replaceAll('(', '%28').replaceAll(')', '%29');
  return `${wikiOrigin}/${path}`;
}

function link({ title, url }: WikiNote) {
  return `[${title.replace(/[\\[\]]/g, '\\$&')}](<${url}>)`;
}

export function withWikiSources(answer: string, notes: WikiNote[]) {
  const sources = [...new Map(notes.map((note) => [note.url, note])).values()];
  return sources.length ? `${answer}\n\n**Wiki sources** · ${sources.map(link).join(' · ')}` : answer;
}

export function checkWikiCitations(draft: string, notes: WikiNote[], previousReply = '') {
  const previousLines = new Set(previousReply.split('\n').map((line) =>
    line.replace(/\s*\[[^\]]*\]\(<https:\/\/[^>]+>\)/g, '').trim().toLowerCase(),
  ));
  const sources = new Set<number>();
  const claims: { text: string; references: number[] }[] = [];
  const samePage = notes.every((note) => note.url === notes[0]?.url);
  const pageReferences = samePage ? notes.map((_, index) => index + 1) : [];
  let incomplete = false;

  const lines = draft.trim().split('\n').flatMap((line) => {
    if (!line.trim()) return [''];
    const leading = /^([ \t]*(?:[-*+] |\d+\. )?)((?:\[\d+\]\s*)+)/.exec(line);
    const trailing = /((?:\s*\[\d+\])+)\s*([.!?])?\s*$/.exec(line);
    const markers = leading?.[2] ?? trailing?.[1] ?? '';
    const text = leading ? leading[1] + line.slice(leading[0].length)
      : trailing ? line.slice(0, trailing.index).trimEnd() + (trailing[2] ?? '') : line;
    const trimmed = text.trim();
    if (notes.some(({ title }) => title === trimmed) || (previousReply && previousLines.has(trimmed.toLowerCase()))) return [];

    const references = markers ? [...new Set(Array.from(markers.matchAll(/\[(\d+)\]/g), ([, number]) => Number(number)))] : pageReferences;
    if (!trimmed || !references.length || references.some((number) => !notes[number - 1]) ||
        /^unverified\b/i.test(trimmed) || /https?:\/\/|\]\(/i.test(trimmed)) {
      incomplete = true;
      return [];
    }
    if (trimmed.endsWith('?')) return [];

    for (const number of references) sources.add(number);
    claims.push({ text, references });
    return [text];
  });

  if (!claims.length) return undefined;
  if (incomplete) lines.push('', 'I couldn’t verify the remaining details from the wiki references I have.');
  const evidence = [...sources].map((number) => ({ number, ...notes[number - 1] }));
  return { answer: withWikiSources(lines.join('\n').trim(), evidence), claims, evidence };
}
