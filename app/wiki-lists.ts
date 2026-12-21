import type { ChatMessage } from './chat-message';
import { cropCatalog } from './crop-catalog';
import { rosterNames } from './npc-roster';
import { wikiTableNames } from './wiki-archive';
import { fish } from './wiki-data';
import { searchText } from './wiki-notes';

// Starter examples for installations without the optional archive.
// https://stardewvalleywiki.com/Weapons
const weapons: Record<string, string[]> = {
  Sword: ['Rusty Sword', 'Steel Smallsword', 'Wooden Blade', "Pirate's Sword", 'Silver Saber'],
  Dagger: ['Carving Knife', 'Iron Dirk', 'Wind Spire', 'Elf Blade', "Burglar's Shank"],
  Club: ['Femur', 'Wood Club', 'Wood Mallet', 'Lead Rod', 'Kudgel'],
  Slingshot: ['Slingshot', 'Master Slingshot'],
};

// Only use sections whose Name column holds members of the requested category.
const tables = new Map<string, [page: string, ...headings: string[]]>([
  ['weapons', ['Weapons', ...Object.keys(weapons)]],
  ['swords', ['Weapons', 'Sword']],
  ['daggers', ['Weapons', 'Dagger']],
  ['clubs', ['Weapons', 'Club']],
  ['slingshots', ['Weapons', 'Slingshot']],
  ['rings', ['Rings', 'Overview']],
  ['hats', ['Hats', 'Obtaining hats']],
  ['footwear', ['Footwear', 'Overview']],
  ['fish', ['Fish', 'Fishing Pole Fish', 'Night Market Fish', 'Legendary Fish', 'Crab Pot Fish']],
  ['gems', ['Minerals', 'Gems']],
  ['minerals', ['Minerals', 'Foraged Minerals', 'Gems', 'Geode Minerals']],
  ['artifacts', ['Artifacts', 'Artifacts']],
  ['books', ['Books', 'Power Books', 'Skill Books']],
  ['dishes', ['Cooking', 'Recipes']],
  ['vegetables', ['Vegetables', 'Overview']],
  ['fruits', ['Fruits', 'Overview']],
  ['flowers', ['Flowers', 'Overview']],
]);

async function examples(category: string) {
  if (category === 'crops') return cropCatalog.map((crop) => crop.name);
  if (category === 'villagers' || category === 'npcs') return rosterNames(category === 'npcs');
  const table = tables.get(category);
  if (!table) return [];
  const [page, ...headings] = table;
  const rows = await wikiTableNames(page, headings);
  if (category === 'fish' && !rows.some((group) => group.length)) return Object.values(fish).map(({ name }) => name);

  // Alternate categories so a short weapon list isn't all swords.
  const groups = headings.map((heading, index) => rows[index]?.length ? rows[index] : weapons[heading] ?? []);
  const names = new Set<string>();
  for (let row = 0; groups.some((group) => row < group.length); row++) {
    for (const group of groups) {
      if (group[row]) names.add(group[row]);
    }
  }
  return [...names];
}

const counts = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const lead = /^(?:please )?(?:(?:can|could|would) you )?(?:(?:list(?: down)?|give|show|tell|name)(?: me)? )?/;

function parseList(content: string) {
  const text = searchText(content).replace(lead, '').replace(/ please$/, '').replace(/ in (?:the game|stardew(?: valley)?)$/, '');
  const more = /^(?:(\w+) )?more(?: ([a-z]+))?$/.exec(text);
  const request = more ?? /^(\w+) (?:examples of )?([a-z]+)$/.exec(text);
  if (!request) return undefined;
  const [, word, category] = request;
  const count = !word ? undefined : /^\d+$/.test(word) ? Number(word) : counts.indexOf(word);
  if (count !== undefined && (!Number.isSafeInteger(count) || count < 1)) return undefined;
  return { count, category, more: Boolean(more) };
}

export async function wikiListAnswer(messages: ChatMessage[]) {
  const request = parseList(messages.at(-1)?.content ?? '');
  if (!request) return undefined;

  let { count, category } = request;
  const shown = new Set<string>();
  if (request.more) {
    // Only continue the adjacent list. A topic change starts a fresh selection.
    for (let i = messages.length - 2; i >= 1; i -= 2) {
      if (messages[i].role !== 'assistant' || messages[i - 1].role !== 'user') break;
      const previous = parseList(messages[i - 1].content);
      if (!previous || (category && previous.category && category !== previous.category)) break;
      count ??= previous.count;
      category ??= previous.category;
      for (const [, name] of messages[i].content.matchAll(/^\d+\. (.+)$/gm)) shown.add(searchText(name));
      if (!previous.more) break;
    }
  }
  if (!count || !category) return undefined;
  const names = await examples(category);
  if (!names.length) return undefined;
  const picks = names.filter((name) => !shown.has(searchText(name))).slice(0, count);
  if (!picks.length) return 'That covers every example I can verify in this category.';
  const limit = picks.length < count ? `I could only verify ${picks.length}${shown.size ? ' more' : ''}.\n\n` : '';
  return limit + picks.map((name, i) => `${i + 1}. ${name}`).join('\n');
}
