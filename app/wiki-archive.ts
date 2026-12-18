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
const stopWords = new Set('a about an and are as at be can could did do does for from get have how i in is it me my of on or should so stardew tell that the their them there this to valley was were what when where which who why will with would you your'.split(' '));
const genericTitles = new Set(['stardew valley', 'spring', 'summer', 'fall', 'winter', 'fish', 'fishing', 'crops', 'seeds']);
const followUp = /^(?:and\b|what about\b|how about\b|(?:can|where|when|does|is)\b.*\b(?:it|they|them|he|she|his|her)\b)/i;
let archiveIndex: Promise<WikiArchive | undefined> | undefined;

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

function buildSearch(passages: ArticlePassage[]) {
  const index = new MiniSearch<ArticlePassage>({
    fields: ['title', 'heading', 'text'],
    storeFields: ['title', 'heading', 'text'],
    processTerm: (term) => {
      const word = term.toLowerCase();
      return stopWords.has(word) ? null : word;
    },
  });
  index.addAll(passages);
  return index;
}

function namedArticles(articles: WikiArchive['articles'], question: string, allowSingleWord: boolean) {
  const query = ` ${searchText(question)} `;
  const titles = [...articles.keys()].filter((title) =>
    title && !genericTitles.has(title) && (allowSingleWord || title.includes(' ')) && query.includes(` ${title} `),
  ).sort((a, b) => b.length - a.length);
  return titles.filter((title, index) => !titles.slice(0, index).some((longer) => ` ${longer} `.includes(` ${title} `))).slice(0, 3);
}

export async function wikiArchiveNotesFor(messages: ChatMessage[], allowRelated: boolean) {
  const archive = await (archiveIndex ??= loadArchive());
  if (!archive) {
    archiveIndex = undefined;
    return [];
  }

  const questions = messages.filter(({ role }) => role === 'user');
  const latest = questions.at(-1)?.content.trim() ?? '';
  const previous = followUp.test(latest) ? questions.at(-2)?.content ?? '' : '';
  const specific = allowRelated || /\b(?:catch|craft|unlock|defeat)\b/i.test(latest);
  const named = namedArticles(archive.articles, `${latest} ${previous}`, specific);
  const permitsSpoilers = /\b(?:spoilers?|story|cutscenes?|heart events?|ending)\b/i.test(latest);
  const relevantSection = (heading: string) => {
    if (!permitsSpoilers && /\b(?:spoilers?|cutscenes?|heart events?|ending|dialogue|quotes)\b/i.test(heading)) return false;
    return !/^history$/i.test(heading) || /\b(?:history|version|patch|update)\b/i.test(latest);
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
    const detail = searchText(latest.slice(0, 300)).split(' ').filter((word) =>
      !stopWords.has(word) && word !== 'unlock' && !named.some((title) => title.split(' ').includes(word)),
    ).join(' ');
    if (detail && candidates.length < 3) {
      const passages = articles.flatMap((article) => article.slice(1).filter(({ heading }) => relevantSection(heading)));
      const results = buildSearch(passages).search(detail, { boost: { heading: 4, text: 2 } });
      candidates.push(...results.map(({ id, title, heading, text }) => ({ id: Number(id), title, heading, text })));
    }
  } else if (allowRelated && searchText(latest).split(' ').some((term) => term && !stopWords.has(term))) {
    const index = archive.index ??= buildSearch([...archive.articles.values()].flat());
    candidates = index.search(latest.slice(0, 300), { combineWith: 'AND', boost: { title: 4, heading: 2, text: 1 } }).map(
      ({ id, title, heading, text }) => ({ id: Number(id), title, heading, text }),
    );
  }

  const sections = new Set<string>();
  const notes: WikiNote[] = [];
  for (const result of candidates) {
    if (!relevantSection(result.heading)) continue;
    const section = `${result.title} / ${result.heading}`;
    if (sections.has(section)) continue;
    sections.add(section);
    notes.push({ id: `archive-${result.id}`, title: section, url: wikiPage(result.title), text: result.text });
    if (notes.length === 3) break;
  }
  return notes;
}
