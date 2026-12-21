import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { gunzip } from 'node:zlib';
import { createArchiveSearch } from './archive-search';
import type { ChatMessage } from './chat-message';
import { searchText } from './wiki-notes';
import { wikiPage } from './wiki-reply';
import type { WikiNote } from './wiki-reply';

type ArticlePassage = { id: number; title: string; heading: string; text: string };
type WikiArchive = { articles: Map<string, ArticlePassage[]>; search: ReturnType<typeof createArchiveSearch> };

const indexPath = join(process.env.LOCALAPPDATA ?? homedir(), 'JunimoAssistant', 'wiki-index.json');
const decompress = promisify(gunzip);
let archiveIndex: Promise<WikiArchive | undefined> | undefined;

async function loadArchive(): Promise<WikiArchive | undefined> {
  try {
    const data = process.env.NEXT_PUBLIC_CHAT_PROVIDER === 'groq'
      ? await decompress(await readFile(join(process.cwd(), 'data', 'wiki-index.json.gz')))
      : await readFile(indexPath);
    const { version, documents } = JSON.parse(data.toString('utf8'));
    if (version !== 1 || !Array.isArray(documents)) return undefined;
    const articles = new Map<string, ArticlePassage[]>();
    documents.forEach((passage: Omit<ArticlePassage, 'id'>, id: number) => {
      const title = searchText(passage.title);
      const page = articles.get(title) ?? [];
      page.push({ ...passage, id });
      articles.set(title, page);
    });
    return { articles, search: createArchiveSearch(documents) };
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

// Give the model real article names to consider when a player's term isn't indexed.
export async function relatedTitles(subjects: string) {
  const archive = await archiveIndex;
  if (!archive) return undefined;
  const words = subjects.split(' ');
  return [...archive.articles.keys()].filter((title) => title.split(' ').some((part) =>
    part.length >= 3 && words.some((word) => word.startsWith(part) || word.endsWith(part)),
  )).slice(0, 12);
}

export async function wikiArchiveNotesFor(messages: ChatMessage[], suggestedTitle = ''): Promise<WikiNote[]> {
  const archive = await getArchive();
  if (!archive) return [];
  if (suggestedTitle && !archive.articles.has(searchText(suggestedTitle))) return [];
  return archive.search(messages, suggestedTitle).map(({ id, title, heading, text }) => ({
    id: `archive-${id}`, title: `${title} / ${heading}`, url: wikiPage(title),
    text: text.replace(/data-sort-value="[^"]*">?\s*/g, '').replace(/ +([.,!?])/g, '$1'),
  }));
}
