import type { ChatMessage } from './chat-message';

const wiki = 'https://stardewvalleywiki.com/';

const wikiNotes = {
  friendship: {
    title: 'Friendship and gifts', page: 'Friendship#Gifts',
    notes: 'A villager normally accepts one gift per day and two per week. The gifting week starts on Sunday. Birthdays allow an extra gift after reaching the weekly limit. The Social tab has a Gift Log for each villager.',
  },
  abigail: {
    title: 'Abigail', page: 'Abigail#Gifts',
    notes: 'Abigail’s birthday is Fall 13. Her loved gifts include Amethyst, Pumpkin, Chocolate Cake, Pufferfish, and Spicy Eel. Amethyst can be found in the Mines.',
  },
  leah: {
    title: 'Leah', page: 'Leah#Gifts',
    notes: 'Leah’s birthday is Winter 23. Her loved gifts include Salad, Goat Cheese, Wine, Truffle, and Vegetable Medley. The Stardrop Saloon sells Salad.',
  },
  sebastian: {
    title: 'Sebastian', page: 'Sebastian#Gifts',
    notes: 'Sebastian’s birthday is Winter 10. His loved gifts include Frozen Tear, Obsidian, Pumpkin Soup, Sashimi, and Void Egg. Frozen Tears are found in the Mines.',
  },
  shane: {
    title: 'Shane', page: 'Shane#Gifts',
    notes: 'Shane’s birthday is Spring 20. He loves Hot Pepper, Pizza, Pepper Poppers, and Beer. Hot Peppers grow in summer. Pizza is sold at the Stardrop Saloon.',
  },
  penny: {
    title: 'Penny', page: 'Penny#Gifts',
    notes: 'Penny’s birthday is Fall 2. Her loved gifts include Diamond, Emerald, Melon, and Poppy. She hates Rabbit’s Foot.',
  },
  emily: {
    title: 'Emily', page: 'Emily#Gifts',
    notes: 'Emily’s birthday is Spring 27. Her loved gifts include Cloth, Wool, Amethyst, Aquamarine, Emerald, Jade, Ruby, and Topaz.',
  },
  fish: {
    title: 'Fish by season and location', page: 'Fish#Fishing_Pole_Fish',
    notes: 'Fish availability depends on the water, season, time, and weather. At the Mountain Lake, Largemouth Bass is available every season from 6 AM to 7 PM in any weather. Try the town or forest river for Catfish on rainy spring or fall days from 6 AM to midnight. Beach Tuna is available in summer or winter from 6 AM to 7 PM. For a seasonal recommendation without a stated season, ask for the season.',
  },
  catfish: {
    title: 'Catfish', page: 'Catfish',
    notes: 'For Catfish in spring or fall, fish in the Pelican Town or Cindersap Forest river on rainy days between 6 AM and midnight. The Secret Woods pond also has Catfish on rainy summer days.',
  },
  'largemouth-bass': {
    title: 'Largemouth Bass', page: 'Largemouth_Bass',
    notes: 'Fish at the Mountain Lake between 6 AM and 7 PM. Largemouth Bass is available in all seasons and any weather. The Wilderness Farm is another location.',
  },
  sturgeon: {
    title: 'Sturgeon', page: 'Sturgeon',
    notes: 'Catch Sturgeon at the Mountain Lake in summer or winter from 6 AM to 7 PM. Any weather works.',
  },
  walleye: {
    title: 'Walleye', page: 'Walleye',
    notes: 'Catch Walleye between noon and 2 AM during rain in fall. Try Cindersap Forest pond, Mountain Lake, or the river. In winter a Rain Totem is needed.',
  },
  tuna: {
    title: 'Tuna', page: 'Tuna',
    notes: 'Catch Tuna at the Beach in summer or winter from 6 AM to 7 PM. Any weather works.',
  },
  'training-rod': {
    title: 'Training Rod', page: 'Training_Rod',
    notes: 'Willy’s Fish Shop sells the Training Rod for 25g. It makes the green bar larger for players below fishing level 5, catches basic fish, and cannot take bait or tackle.',
  },
  mines: {
    title: 'The Mines', page: 'The_Mines',
    notes: 'The Mines open on Spring 5 in Year 1. The elevator saves access to every fifth floor once reached. Plan short trips around reaching the next elevator floor.',
  },
} as const;

export type WikiReference = keyof typeof wikiNotes;

const villagers: readonly WikiReference[] = ['abigail', 'leah', 'sebastian', 'shane', 'penny', 'emily'];
const fish: readonly WikiReference[] = ['catfish', 'largemouth-bass', 'sturgeon', 'walleye', 'tuna'];

function namedReference(question: string, choices: readonly WikiReference[]) {
  return choices.find((id) => new RegExp(`\\b${id.replaceAll('-', ' ')}\\b`, 'i').test(question));
}

export function isWikiReference(value: unknown): value is WikiReference {
  return typeof value === 'string' && Object.hasOwn(wikiNotes, value);
}

export function wikiSource(id: WikiReference) {
  const { title, page } = wikiNotes[id];
  return { title, url: wiki + page };
}

export function wikiNotesFor(messages: ChatMessage[]) {
  const questions = messages.filter(({ role }) => role === 'user');
  const latest = questions.at(-1)?.content ?? '';
  const previous = questions.at(-2)?.content ?? '';
  const giftTopic = /\b(?:gifts?|gifting|friendship|birthdays?)\b/i;
  const preferences = /\b(?:does|do)\b[^?!.]{0,60}\b(?:like|love)\b|\bfavou?rites?\b/i;
  const fishTopic = /\b(?:fish|fishing|fishes)\b/i;
  const seasonFollowUp = /^(?:(?:what|how) about )?(?:spring|summer|fall|autumn|winter)(?: \d{1,2})?\W*$/i.test(latest.trim());
  const villager = namedReference(latest, villagers);
  const previousVillager = namedReference(previous, villagers);

  let id: WikiReference | undefined;
  if (giftTopic.test(latest) || ((villager || (giftTopic.test(previous) && previousVillager)) && preferences.test(latest)) ||
      (villager && giftTopic.test(previous))) {
    id = villager ?? previousVillager ?? 'friendship';
  } else {
    id = namedReference(latest, fish) ?? namedReference(latest, ['training-rod']);
    const fishFollowUp = /\b(?:catch|where|when|weather|time|season|spring|summer|fall|winter)\b.*\b(?:it|them)\b|\b(?:it|them)\b.*\b(?:weather|time|season|spring|summer|fall|winter)\b|^(?:what|how) about (?:spring|summer|fall|autumn|winter)\W*$/i;
    if (!id && fishFollowUp.test(latest)) {
      id = namedReference(previous, fish);
    }
    if (!id && (fishTopic.test(latest) || (seasonFollowUp && fishTopic.test(previous)))) id = 'fish';
    if (!id && /\b(?:the mines|mine elevator|mine floors?|mining elevator)\b/i.test(latest)) id = 'mines';
  }

  if (!id) return undefined;
  const spotQuestion = seasonFollowUp ? previous : latest;
  const asksForSpot = /\b(?:where (?:can|should|do) i fish|fishing spots?|places? to fish)\b/i.test(spotQuestion);
  const hasLocationConstraint = /\b(?:evening|night|tonight|ocean|river|beach|pond|bundle|quest|legendary|profit|money)\b/i.test(spotQuestion);
  if (id === 'fish' && asksForSpot && !hasLocationConstraint) {
    if (/\bthis season\b/i.test(latest) && !/\b(?:spring|summer|fall|autumn|winter)\b/i.test(`${previous} ${latest}`)) {
      return { id, notes: wikiNotes.fish.notes, answer: 'Which season are you in? I can suggest a fishing spot from the wiki notes.' };
    }
    return { id: 'largemouth-bass' as const, notes: wikiNotes['largemouth-bass'].notes, answer: wikiNotes['largemouth-bass'].notes };
  }

  const { title, notes } = wikiNotes[id];
  const giftLookup = villagers.includes(id) && /\b(?:loves?|loved|birthdays?|gifts? (?:for|to))\b/i.test(latest) &&
    !/\b(?:hates?|dislikes?|avoid|neutral)\b/i.test(latest);
  const fishLookup = fish.includes(id) && /\b(?:catch|hook|time|season|weather)\b/i.test(latest) &&
    !/\b(?:buy|sell|price|bait|pond|bundle)\b|\bhow many\b/i.test(latest);
  const minesLookup = id === 'mines' && /\b(?:opens?|unlock|elevator|checkpoints?)\b/i.test(latest);
  return { id, notes: `${title}\n${notes}`, answer: giftLookup || fishLookup || minesLookup ? notes : undefined };
}
