export const wikiOrigin = 'https://stardewvalleywiki.com';

export type WikiNote = { id: string; title: string; text: string; url: string };

export const unverifiedReply = 'I couldn’t verify that from the Stardew Valley Wiki references I have.';

export function wikiPage(title: string) {
  const path = encodeURIComponent(title.replaceAll(' ', '_')).replaceAll('(', '%28').replaceAll(')', '%29');
  return `${wikiOrigin}/${path}`;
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
    const draftText = leading ? leading[1] + line.slice(leading[0].length)
      : trailing ? line.slice(0, trailing.index).trimEnd() + (trailing[2] ?? '') : line;
    const text = draftText.replace(/^(\s*(?:[-*+] |\d+\. )?)(?:according to|based on) (?:the )?(?:(?:wiki )?(?:notes?|sources?|passages?) )?(?:\[\d+\]\s*)+,\s*([a-z])/i,
      (_, prefix, firstLetter: string) => prefix + firstLetter.toUpperCase(),
    ).replace(/\s*\[\d+\]/g, '').replace(/([.!?])\s+(?:and|or|but)\s*$/i, '$1');
    const trimmed = text.trim();
    if (/^(?:and|or|but)$/i.test(trimmed)) return [];
    if (notes.some(({ title }) => title === trimmed || title.split(' / ').at(-1) === trimmed) ||
        (previousReply && previousLines.has(trimmed.toLowerCase()))) return [];

    const inlineReferences = [...new Set(Array.from(line.matchAll(/\[(\d+)\]/g), ([, number]) => Number(number)))];
    const references = inlineReferences.length ? inlineReferences : pageReferences;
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
  return { answer: lines.join('\n').trim(), claims, evidence };
}
