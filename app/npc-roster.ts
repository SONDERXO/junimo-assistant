import { searchText } from './wiki-notes';

// Stardew Valley 1.6 roster as listed at https://stardewvalleywiki.com/Villagers.
const groups = {
  Bachelors: ['Alex', 'Elliott', 'Harvey', 'Sam', 'Sebastian', 'Shane'],
  Bachelorettes: ['Abigail', 'Emily', 'Haley', 'Leah', 'Maru', 'Penny'],
  'Other giftable villagers': [
    'Caroline', 'Clint', 'Demetrius', 'Dwarf', 'Evelyn', 'George', 'Gus', 'Jas', 'Jodi', 'Kent',
    'Krobus', 'Leo', 'Lewis', 'Linus', 'Marnie', 'Pam', 'Pierre', 'Robin', 'Sandy', 'Vincent', 'Willy', 'Wizard',
  ],
  'Non-giftable NPCs': [
    'Birdie', 'Bouncer', 'Fizz', 'Gil', 'Governor', 'Grandpa', 'Gunther', 'Henchman', 'Marlon', 'Morris',
    'Mr. Qi', 'Professor Snail',
  ],
};

const roster = Object.entries(groups);
const names = new Map(roster.flatMap(([, characters]) => characters.map((name) => [searchText(name), name] as const)));

export function rosterNames(includeNonGiftable: boolean) {
  return roster.flatMap(([group, characters]) => includeNonGiftable || group !== 'Non-giftable NPCs' ? characters : []);
}

export const npcRosterReference = `Stardew Valley 1.6 base-game roster from the Stardew Valley Wiki:\n${roster.map(([group, characters]) => `${group}: ${characters.join(', ')}.`).join('\n')}`;

export function npcRosterAnswer(question: string): string | undefined {
  const query = searchText(question).replace(/ in (?:the (?:base|vanilla) game|(?:vanilla )?stardew(?: valley)?)(?: 1 6)?$/, '');
  const list = query === 'who can i marry' ? 'marriage candidates'
    : /^(?:(?:who are|what are|list|name|show me|tell me) )?(?:all (?:of )?)?(?:the )?(villagers|npcs|bachelors|bachelorettes|marriage candidates)$/.exec(query)?.[1];
  if (list) {
    const selected = roster.filter(([group]) => {
      if (list === 'npcs') return true;
      if (list === 'villagers') return group !== 'Non-giftable NPCs';
      if (list === 'marriage candidates') return group === 'Bachelors' || group === 'Bachelorettes';
      return group.toLowerCase() === list;
    });
    const lines = selected.map(([group, characters]) => `- **${group}** — ${characters.join(', ')}`);
    return `**Stardew Valley 1.6**\n\n${lines.join('\n')}`;
  }

  const nameCheck = /^is (.+?) (?:a |an )?(?:villager|npc|character)$/.exec(query)?.[1];
  if (!nameCheck) return undefined;
  const name = names.get(nameCheck.replace(/^the /, ''));
  return name
    ? `Yes. **${name}** is a character in Stardew Valley 1.6.`
    : 'I don’t recognize that name in the Stardew Valley 1.6 roster. Could it be spelled differently or come from a mod?';
}
