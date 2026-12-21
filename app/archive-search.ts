import MiniSearch from 'minisearch';
import type { ChatMessage } from './chat-message';

type Passage = { title: string; heading: string; text: string };
const ignored = new Set(('a about an and any are as at be best can could did do does explain find for from get getting give ' +
  'has have help how i im in is it its just like me much my of on or please should so stardew tell that the their them there ' +
  'these they this those to valley was way were what whats when where which who why will with would you your').split(' '));

function clean(text: string) {
  return text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/['’]s\b/g, '')
    .replace(/['’]/g, '').replace(/\W+/g, ' ').trim();
}

function term(word: string) {
  if (!word || ignored.has(word)) return null;
  return word.length < 4 ? word : word.replace(/ies$/, 'y').replace(/([^isu])s$/, '$1');
}

function keywords(text: string) {
  return clean(text).split(' ').map(term).filter((word): word is string => !!word);
}

// Keep the subject of a short follow-up. Previous answers supply search terms only.
function topic(messages: ChatMessage[]) {
  const questions = messages.filter(m => m.role === 'user').map(m => clean(m.content)).reverse();
  const latest = questions[0] ?? '';
  const refersBack = (s: string) => /\b(it|its|they|them|those|these|that|he|she|his|her|there)\b/.test(s)
    || /^(and|then|what else|tell me more|how much|how long|how many do i need|where exactly|why|more|what next)$/.test(s);
  if (!refersBack(latest)) return latest;
  const previous = questions.slice(1).find(s => !refersBack(s)) ?? questions[1] ?? '';
  const reply = messages.at(-2);
  const hint = reply?.role === 'assistant' && /\b(those|these|them|there)\b/.test(latest)
    ? clean(reply.content.slice(0, 110)) : '';
  return [latest, previous, hint].join(' ');
}

// Aliases expand the search only. Every result still comes from the imported documents.
function expand(query: string) {
  return query.replace(/\b(?:my |the )?(?:farm )?house\b/g, 'farmhouse')
    .replace(/\bhorse\b/g, 'horse stable')
    .replace(/\bbackpack\b/g, 'backpack inventory upgrades')
    .replace(/\b(?:married|marry)\b/g, 'marriage')
    .replace(/\bfirst (?:week|day)\b/g, 'getting started first harvest');
}

export function createArchiveSearch(documents: Passage[]) {
  const index = new MiniSearch<Passage & { id: number }>({
    fields: ['title', 'heading', 'text'],
    tokenize: value => clean(value).split(' '),
    processTerm: term,
  });
  index.addAll(documents.map((doc, id) => ({ ...doc, id })));

  return (messages: ChatMessage[], suggestedTitle = '') => {
    const latest = clean(messages.at(-1)?.content ?? '');
    const query = expand(topic(messages));
    const words = [...new Set(keywords(query))];
    if (!words.length && !suggestedTitle) return [];
    const focus = ' ' + keywords(query).join(' ') + ' ';
    const phrase = (label: string) => {
      const normalized = keywords(label).join(' ');
      return normalized.length >= 3 && focus.includes(' ' + normalized + ' ');
    };
    const spoilers = /\b(spoilers?|story|cutscenes?|heart events?|ending|dialogue|quotes)\b/.test(latest);
    const history = /\b(history|version|patch|update|added|changed)\b/.test(latest);
    const finding = /\b(find|get|obtain|where|source|gather|farm)\b/.test(latest);
    const islandTravel = /ginger island/.test(query) && /\b(get to|access|unlock|reach|travel|visit|go to|boat)\b/.test(query);
    const related = islandTravel ? "Willy's Boat" : '';
    const results = index.search([query, suggestedTitle, related].join(' '), { boost: { title: 4, heading: 3 } });
    const scored = results.flatMap(({ id, score, queryTerms }) => {
      const doc = documents[id];
      const title = clean(doc.title);
      const heading = clean(doc.heading);
      if (!spoilers && /\b(spoilers?|cutscenes?|heart events?|ending|dialogue|quotes)\b/.test(heading)) return [];
      const exactTitle = phrase(title) || (suggestedTitle && title === clean(suggestedTitle));
      const exactHeading = phrase(heading) || (related && heading === clean(related));
      if (title === 'remixed bundles' && !query.includes('remix')) return [];
      const versionNote = heading === 'history' || title.startsWith('version history');
      if (versionNote && !history && !(exactTitle && /\bmove\b/.test(latest))) return [];
      if (queryTerms.length < Math.min(2, words.length) && !exactTitle && !exactHeading) return [];
      let weight = score;
      if (exactTitle) weight += 35 + 12 * title.split(' ').length;
      if (exactHeading && heading !== 'overview') weight += 65;
      if (related && heading === clean(related)) weight += 250;
      if (heading === 'overview') weight += 12;
      if (finding && /^(locations?|sources?|obtaining|acquisition)$/.test(heading)) weight += 45;
      if (exactTitle && versionNote && /\bmove\b/.test(latest) && clean(doc.text).includes('move the ' + title)) weight += 90;
      for (const line of doc.text.split('\n')) {
        const cell = line.split(' | ', 1)[0];
        if (cell.length < 5 || cell.length > 70 || !phrase(cell)) continue;
        // A named table row can be the only primary entry for a quest or recipe.
        weight += line.includes(' | ') && keywords(cell).length > 1 ? 180 : 65;
        break;
      }
      if (/^(schedule|trivia|gallery|references|bugs)$/.test(heading) && !exactHeading) weight *= .45;
      return [{ ...doc, id: Number(id), weight }];
    }).sort((a, b) => b.weight - a.weight || a.id - b.id);

    const seen = new Set<string>();
    const sections = new Map<string, number>();
    const selected: typeof scored = [];
    for (const hit of scored) {
      const section = hit.title + '/' + hit.heading;
      if (seen.has(hit.text) || (sections.get(section) ?? 0) >= 2) continue;
      seen.add(hit.text);
      sections.set(section, (sections.get(section) ?? 0) + 1);
      selected.push(hit);
      if (selected.length >= 6) break;
    }
    return selected;
  };
}
