import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import MiniSearch from 'minisearch';
import type { ChatMessage } from './chat-message';
import { searchText } from './wiki-notes';
import { wikiPage } from './wiki-reply';
import type { WikiNote } from './wiki-reply';

type ArticlePassage = { id: number; title: string; heading: string; text: string };
type WikiArchive = { articles: Map<string, ArticlePassage[]>; index?: MiniSearch<ArticlePassage> };

const indexPath = join(process.env.LOCALAPPDATA ?? homedir(), 'JunimoAssistant', 'wiki-index.json');
const stopWords = new Set('a about an and any are as at be can could did do does for from get has have how i in is it me my of on or please should so stardew tell that the their them there these they this those to valley was were what when where which who why will with would you your'.split(' '));
const genericTitles = new Set(['stardew valley', 'spring', 'summer', 'fall', 'winter', 'fish', 'fishing', 'crops', 'seeds']);
const followUp = /^(?:and\b|what about\b|how about\b|(?:can|where|when|does|is)\b.*\b(?:it|they|them|he|she|his|her)\b)/i;
let archiveIndex: Promise<WikiArchive | undefined> | undefined;

function singular(word: string) {
  return word.length < 4 ? word : word.replace(/ies$/, 'y').replace(/([^isu])s$/, '$1');
}

async function loadArchive(): Promise<WikiArchive | undefined> {
  try {
    const { version, documents } = JSON.parse(await readFile(indexPath, 'utf-8'));
    if (version !== 1 || !Array.isArray(documents)) return undefined;
    const articles = new Map<string, ArticlePassage[]>();
    documents.forEach((passage: Omit<ArticlePassage, 'id'>, id: number) => {
      const title = searchText(passage.title);
      const page = articles.get(title) ?? [];
      page.push({ ...passage, id });
      articles.set(title, page);
    });
    return { articles };
  } catch {
    return undefined;
  }
}

async function getArchive() {
  const archive = await (archiveIndex ??= loadArchive());
  if (!archive) archiveIndex = undefined;
  return archive;
}

export async function wikiTableNames(page: string, headings: string[]) {
  const archive = await getArchive();
  const passages = archive?.articles.get(searchText(page));
  if (!archive || !passages) return [];

  // A single table spans multiple passages. Its image column is empty in imported rows.
  const tables = new Map<string, string[]>();
  for (const { heading, text } of passages) {
    if (!headings.includes(heading)) continue;
    for (const line of text.split('\n')) {
      const [name, second, third] = line.split(' | ', 3);
      if (name === 'Image' && second === 'Name') {
        if (!tables.has(heading)) tables.set(heading, []);
      } else if (third && archive.articles.has(searchText(name))) {
        tables.get(heading)?.push(name);
      }
    }
  }
  return headings.map((heading) => tables.get(heading) ?? []);
}

function buildSearch(passages: ArticlePassage[]) {
  const index = new MiniSearch<ArticlePassage>({
    fields: ['title', 'heading', 'text'],
    storeFields: ['title', 'heading', 'text'],
    processTerm: (term) => {
      const word = term.toLowerCase();
      return stopWords.has(word) ? null : singular(word);
    },
  });
  index.addAll(passages);
  return index;
}

function namedArticles(articles: WikiArchive['articles'], question: string, allowSingleWord: boolean) {
  const singularWords = (text: string) => text.split(' ').map(singular).join(' ');
  const query = ` ${singularWords(searchText(question))} `;
  const titles = [...articles.keys()].filter((title) =>
    title && !genericTitles.has(title) && (allowSingleWord || title.includes(' ')) && query.includes(` ${singularWords(title)} `),
  ).sort((a, b) => b.length - a.length);
  return titles.filter((title, index) => !titles.slice(0, index).some((longer) => ` ${longer} `.includes(` ${title} `))).slice(0, 3);
}

// Give the model real article names to consider when a player's term isn't indexed.
export async function relatedTitles(subjects: string) {
  const archive = await archiveIndex;
  if (!archive) return undefined;
  const words = subjects.split(' ');
  return [...archive.articles.keys()].filter((title) => title.split(' ').some((part) =>
    part.length >= 3 && words.some((word) => word.startsWith(part) || word.endsWith(part)),
  )).slice(0, 12);
}

export async function wikiArchiveNotesFor(messages: ChatMessage[], allowRelated: boolean, subjects?: string, suggestedTitle?: string) {
  const archive = await getArchive();
  if (!archive) return [];

  const questions = messages.filter(({ role }) => role === 'user');
  const latest = questions.at(-1)?.content.trim() ?? '';
  const previous = followUp.test(latest) ? questions.at(-2)?.content ?? '' : '';
  const specific = allowRelated || /\b(?:catch|craft|unlock|defeat)\b/i.test(latest);
  const query = searchText((subjects || latest).slice(0, 300));
  let named = namedArticles(archive.articles, `${latest} ${previous}`, specific);
  // A suggested search term is never evidence. Only use an actual article with that title.
  if (suggestedTitle) {
    const key = searchText(suggestedTitle).replaceAll(' ', '');
    const title = [...archive.articles.keys()].find((article) => article.replaceAll(' ', '') === key);
    if (!title) return [];
    named = [title];
  } else if (subjects && !named.length && archive.articles.has(query)) {
    named.push(query);
  }
  const permitsSpoilers = /\b(?:spoilers?|story|cutscenes?|heart events?|ending)\b/i.test(latest);
  const asksAboutVersion = /\b(?:history|version|patch|update)\b/i.test(latest);
  const relevantSection = ({ title, heading }: Pick<ArticlePassage, 'title' | 'heading'>) => {
    if (!permitsSpoilers && /\b(?:spoilers?|cutscenes?|heart events?|ending|dialogue|quotes)\b/i.test(heading)) return false;
    return asksAboutVersion || (!/^history$/i.test(heading) && !/^version history\b/i.test(title));
  };

  let candidates: ArticlePassage[] = [];
  if (named.length) {
    const articles = named.map((title) => archive.articles.get(title)!);
    candidates = articles.map(([first]) => first);
    if (candidates.length < 3 && /\b(?:unlock|open|access|enter)\b/i.test(latest)) {
      const requirements = candidates.flatMap(({ text }) => [...text.matchAll(/\b(?:requires?|unlocked with)\s+([^.!?\n]+)/gi)]);
      const related = new Set(requirements.flatMap(([, phrase]) => namedArticles(archive.articles, phrase, false)));
      for (const title of related) {
        if (!named.includes(title)) candidates.push(archive.articles.get(title)![0]);
        if (candidates.length === 3) break;
      }
    }
    const titleTerms = new Set(named.flatMap((title) => title.split(' ').map(singular)));
    const detail = query.split(' ').filter((word) =>
      !stopWords.has(word) && !titleTerms.has(singular(word)),
    ).join(' ');
    if (detail && candidates.length < 3) {
      const passages = articles.flatMap((article) => article.slice(1).filter(relevantSection));
      const results = buildSearch(passages).search(detail, { boost: { heading: 4, text: 2 } });
      candidates.push(...results.map(({ id, title, heading, text }) => ({ id: Number(id), title, heading, text })));
    }
    // An article introduction can span multiple imported passages.
    candidates.push(...articles.flatMap(([first, ...rest]) => rest.filter(({ heading }) => heading === first.heading).slice(0, 2)));
  } else if (allowRelated) {
    const terms = new Set(query.split(' ').filter((term) => term && !stopWords.has(term)).map(singular));
    if (terms.size) {
      const index = archive.index ??= buildSearch([...archive.articles.values()].flat());
      const results = index.search(query, { combineWith: 'OR', boost: { title: 4, heading: 2, text: 1 } });
      const minimumMatches = Math.min(2, terms.size);
      candidates = results.filter(({ queryTerms }) => queryTerms.length >= minimumMatches).map(
        ({ id, title, heading, text }) => ({ id: Number(id), title, heading, text }),
      ).filter(relevantSection);
      if (/\bhow many\b/i.test(latest)) {
        // Totals often appear in the introduction, while detail sections list individual counts.
        const titles = [...new Set(candidates.map(({ title }) => searchText(title)))].slice(0, 2);
        candidates.unshift(...titles.flatMap((title) => archive.articles.get(title)?.slice(0, 1) ?? []));
      }
    }
  }

  const seenPassages = new Set<number>();
  const notes: WikiNote[] = [];
  for (const result of candidates) {
    if (!relevantSection(result) || seenPassages.has(result.id)) continue;
    const section = `${result.title} / ${result.heading}`;
    seenPassages.add(result.id);
    notes.push({ id: `archive-${result.id}`, title: section, url: wikiPage(result.title), text: result.text });
    if (notes.length === 3) break;
  }
  return notes;
}
