import { isCompoundQuestion } from './chat-message';
import type { ChatMessage } from './chat-message';
import type { CropSeason, CropSeed } from './crop-catalog';
import { seasonIn } from './crops';
import { universalLoves } from './gift-tracker/featured';
import { fish, guides, villagers } from './wiki-data';
import type { FishFacts, GiftFacts } from './wiki-data';
import { wikiOrigin, wikiPage } from './wiki-reply';
import type { WikiNote } from './wiki-reply';

const maxNotes = 3;
const giftTopic = /\b(?:gifts?|gifting|friendship|birthdays?|loves?|loved|likes?|dislikes?|hates?|favou?rites?)\b/i;
const fishTopic = /\b(?:fish|fishing|fishes|catch|hook)\b/i;
const followUp = /^(?:and\b|what about\b|how about\b|(?:does|what|when)\b.*\b(?:he|she|they|his|her|their)\b|(?:where|when) (?:in|during)\b|(?:where|when|can)\b.*\b(?:it|them)\b)|^(?:spring|summer|fall|autumn|winter)\W*$/i;
const friendshipChoice = /^(?:(?:hi|hey|hello)(?: junimo(?: assistant)?)? )?(?:(?:who(?: is)?|which (?:npc|villager|character) is) (?:the )?best(?: (?:npc|villager|character))? to befriend|(?:who|which (?:npc|villager|character)) should i befriend|(?:the )?best (?:npc|villager|character) to befriend)(?: first)?(?: (?:early game|in (?:the )?early game))?(?: for (fishing|tea(?: saplings)?))?(?: in stardew(?: valley)?)?$/;
const farmMapNames = /\b(?:farm (?:maps?|types?)|types? of farms?|(?:standard|riverland|forest|hill ?top|wilderness|four corners|beach|meadowlands) farm)\b/;
const mapChoice = /\b(?:recommend\w*|best|choose|pick|select|list|options)\b/;
const defaultMapRequest = /^(?:(?:(?:can|could|would) you )?recommend(?: me)? (?:a|the best) (?:farm )?map|(?:what|which) (?:farm )?map (?:should i (?:choose|pick)|do you recommend)|(?:what is )?(?:the )?best (?:farm )?map|(?:farm )?map recommendation)(?: (?:for me|in stardew valley))?$/;
const defaultMapAnswer = `I’d start with **Standard Farm**. It gives you the most room for crops and plenty of space to add coops and barns later.

- **Riverland Farm** is a good pick if you want to fish right outside your door.
- **Forest Farm** is a good pick if you enjoy foraging and want hardwood close by.
- **Meadowlands Farm** starts you with a coop and two chickens in version 1.6.`;

type Guide = (typeof guides)[keyof typeof guides];
type Note = WikiNote & { id: WikiReference };
type Match = { notes: Note[]; answer?: string };

export type WikiReference = keyof typeof villagers & string | keyof typeof guides | `crop-${string}`;

export function searchText(value: string) {
  return value.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/['’]s\b/g, '').replace(/['’]/g, '').replace(/\W+/g, ' ').trim();
}

function includesPhrase(text: string, phrase: string) {
  return ` ${text} `.includes(` ${searchText(phrase)} `);
}

const villagerIndex = Object.entries(villagers) as [keyof typeof villagers & string, GiftFacts][];
const fishIndex = Object.entries(fish) as [string, FishFacts][];
const guideIndex = Object.entries(guides) as [keyof typeof guides, Guide][];
const trainingRodFish = new Set(['rainbow-trout', 'red-snapper', 'sardine', 'smallmouth-bass', 'sunfish', 'walleye']);

function namedSpecies(query: string) {
  const specific = query.replace(/\b(?:lava|spicy) eel\b|\bmidnight squid\b/g, '');
  return fishIndex.filter(([, species]) => includesPhrase(specific, species.name));
}

function asksAboutFarmMaps(query: string) {
  return farmMapNames.test(query) ||
    (mapChoice.test(query) && /\b(?:maps?|farm layouts?)\b/.test(query)) ||
    /\b(?:best farm (?:for|to)|(?:what|which) farm (?:should|would|do you|is best))\b/.test(query) ||
    /\b(?:what are (?:all )?(?:the )?maps|(?:what|which) maps? (?:are (?:there|available)|should i))\b/.test(query);
}

export function cropReference(crop: CropSeed): WikiReference {
  return `crop-${searchText(crop.name).replaceAll(' ', '-')}`;
}

function giftNote([id, gift]: typeof villagerIndex[number]): Note {
  const { name, birthday, loved } = gift;
  const liked = gift.liked ? ` Liked: ${gift.liked.join(', ')}.` : '';
  const hated = gift.hated ? ` Hated: ${gift.hated.join(', ')}.` : '';
  const tip = gift.tip ? ` ${gift.tip}` : '';
  return { id, title: name, url: wikiPage(name), text: `Birthday: ${birthday}. Some loved gifts: ${loved.join(', ')}.${liked}${hated}${tip}` };
}

function fishNote([id, species]: typeof fishIndex[number], spots = species.spots): Note {
  const lines = spots.map(({ location, seasons, hours, weather, event }) =>
    `${event ?? 'Standard catch'}: ${location}${event ? '' : ` in ${seasons.length === 4 ? 'all seasons' : seasons.join(', ')}`}, ${hours}, ${weather}.`);
  if (spots.some(({ seasons, weather }) => weather === 'rain' && seasons.includes('winter'))) lines.push('In winter, use a Rain Totem.');
  return { id, title: species.name, url: wikiPage(species.name), text: lines.join('\n') };
}

function guideNote(id: keyof typeof guides): Note {
  const { title, page, text } = guides[id];
  return { id, title, text, url: `${wikiOrigin}/${page}` };
}

function asksAboutGameplay(query: string) {
  const question = query.replace(/^(?:hi|hey|hello)(?: junimo)? /, '')
    .replace(/\bstardew(?: valley)?\b|\b(?:this|the) game\b/g, 'game');
  return /^what (?:is )?game(?: about| like)?$/.test(question) ||
    /^what (?:is |are )?(?:there|some (?:fun )?things) to do(?: in game)?$/.test(question) ||
    /^what (?:can|do|should) (?:i|you|we) do in game$/.test(question) ||
    /^what (?:activities|things) (?:are(?: there)?|can (?:i|you|we) do)(?: in game)?$/.test(question);
}

function gettingStarted(query: string, previous: string): Match | undefined {
  const overview = asksAboutGameplay(query);
  const followsOverview = asksAboutGameplay(previous);
  const wantsMore = followsOverview && /^(?:what else|what else can i do|anything else)$/.test(query);
  const newTopic = !previous || /^(?:hi|hello|hey)(?: junimo)?$/.test(previous) || followsOverview;
  const startRequest = /^(?:what should i do first|how do i get started|where do i start)( in (?:stardew(?: valley)?|the game|this game))?$/.exec(query);
  const wantsFirstSteps = startRequest && (newTopic || startRequest[1]);
  if (!overview && !wantsMore && !wantsFirstSteps) return undefined;

  const guide = guideNote('getting-started');
  const { firstDay, firstSteps, moreIdeas } = guides['getting-started'];
  const answer = overview ? `${guide.text}\n\n${firstDay}` : wantsMore ? moreIdeas : firstSteps;
  return { notes: [{ ...guide, text: [guide.text, firstDay, firstSteps, moreIdeas].join(' ') }], answer };
}

function friendshipRecommendation(query: string, earlier: string): Match | undefined {
  const pick = friendshipChoice.exec(query) ?? (friendshipChoice.test(earlier)
    ? /^(?:and|what about|how about) (?:for )?(fishing|tea(?: saplings)?)$/.exec(query)
    : null);
  if (!pick) return undefined;

  const linus = guideNote('linus-friendship');
  const caroline = guideNote('caroline-friendship');
  if (pick[1]?.startsWith('tea')) return { notes: [caroline], answer: `Befriend **Caroline**. ${caroline.text}` };
  if (pick[1] === 'fishing') return { notes: [linus], answer: `For fishing, I’d start with **Linus**. ${linus.text}` };
  return {
    notes: [linus, caroline],
    answer: `I’d start with **Linus**. ${linus.text}\n\nIf you’d rather grow tea, pick **Caroline**. ${caroline.text}`,
  };
}

function giftAnswer(latest: string, notes: Note[], gifts: typeof villagerIndex) {
  if (isCompoundQuestion(latest) || !gifts.length || gifts.length > notes.length) return undefined;
  if (/\b(?:when|which (?:day|date)|what (?:day|date))\b.*\bbirthdays?\b/i.test(latest) || /^birthdays?\b/i.test(latest)) {
    return gifts.map(([, { name, birthday }]) => `${name}’s birthday is ${birthday}.`).join('\n');
  }

  const itemQuestion = /^does\s+(.+?)\s+(love|like|hate|dislike)\s+(.+?)[?!.]*$/i.exec(latest.trim());
  if (itemQuestion && gifts.length === 1) {
    const [, gift] = gifts[0];
    const [, who, , askedItem] = itemQuestion;
    if (!['she', 'he', searchText(gift.name)].includes(searchText(who))) return undefined;
    const itemName = searchText(askedItem.replace(/^(?:a|an|the)\s+/i, ''));
    const match = (items: readonly string[]) => items.find((item) => {
      const name = searchText(item);
      return [name, `${name}s`, `${name}es`].includes(itemName);
    });
    const loved = match(gift.loved);
    const liked = gift.liked && match(gift.liked);
    const hated = gift.hated && match(gift.hated);
    if (loved) return `${gift.name} loves ${loved}.`;
    if (liked) return `${gift.name} likes ${liked}.`;
    if (hated) return `${gift.name} hates ${hated}.`;
    const disliked = match(gift.disliked);
    const neutral = match(gift.neutral);
    if (disliked) return `${gift.name} dislikes ${disliked}.`;
    if (neutral) return `${gift.name} is neutral about ${neutral}.`;
    const universal = match(universalLoves);
    if (universal) return `${gift.name} loves ${universal}. It’s a universal love.`;
    const categories = [['loves', gift.loved], ['likes', gift.liked], ['dislikes', gift.disliked], ['hates', gift.hated]] as const;
    const lines = categories.flatMap(([verb, items]) => {
      const groups = items.filter((item) => item.startsWith('All '));
      return groups.length ? [`- ${gift.name} ${verb} ${groups.join(', ')}.`] : [];
    });
    return lines.length ? `I don’t have that item by name for ${gift.name}. Check whether one of these categories covers it.\n\n${lines.join('\n')}` : undefined;
  }

  if (/^what does \w+ (?:hate|dislike)[?!.]*$/i.test(latest) && gifts.length === 1) {
    const [, gift] = gifts[0];
    const dislikes = /dislike/i.test(latest);
    const items = dislikes ? gift.disliked : gift.hated;
    if (items.length) return `${gift.name} ${dislikes ? 'dislikes' : 'hates'} ${items.join(', ')}.`;
  }
  if (/\b(?:what|which)\b.*\b(?:loves?|loved gifts)\b|^(?:(?:best|good|loved|birthday) )?gifts for\b/i.test(latest) &&
      !/\b(?:except|avoid|first year|cheap|already|easiest|or|but)\b/i.test(latest)) {
    return gifts.map(([, gift]) => `${gift.name} loves ${gift.loved.join(', ')}.${gift.tip ? ` ${gift.tip}` : ''}`).join('\n');
  }
  return undefined;
}

function spotsFor(species: FishFacts, season: CropSeason | undefined) {
  return season ? species.spots.filter((spot) => spot.seasons.includes(season)) : species.spots;
}

function fishingAnswer(latest: string, notes: Note[], matches: typeof fishIndex, season: CropSeason | undefined) {
  if (matches.length !== 1 || isCompoundQuestion(latest) || /\b(?:sell|price|buy|value|bundle|pond|bait|recipe|festival|versus|vs)\b/i.test(latest)) return undefined;
  const [, species] = matches[0];
  const spots = spotsFor(species, season);
  if (!spots.length) {
    return `${species.name} isn’t listed for standard fishing in ${season}. ${notes[0].text}`;
  }
  return `${species.name}\n${notes[0].text}`;
}

const locationFilters = [
  [/\b(?:beach|ocean|sea)\b/i, /beach|ocean/i],
  [/\briver\b/i, /river/i],
  [/\b(?:mountain lake|lake)\b/i, /lake/i],
  [/\bsecret woods\b/i, /secret woods/i],
  [/\bginger island\b/i, /ginger island/i],
] as const;

export function wikiNotesFor(messages: ChatMessage[]): Match | undefined {
  const questions = messages.filter(({ role }) => role === 'user').map(({ content }) => content);
  const latest = questions.at(-1)?.trim() ?? '';
  const query = searchText(latest);
  const inThread = followUp.test(latest) && !/\b(?:crops?|seeds?|planting|budget)\b/i.test(latest);
  const recent = questions.slice(0, -1).reverse();
  const previous = recent.find((question) => {
    if (!inThread || !followUp.test(question)) return true;
    const text = searchText(question);
    return asksAboutFarmMaps(text) || namedSpecies(text).length > 0 || villagerIndex.some(([, gift]) => includesPhrase(text, gift.name));
  }) ?? '';
  const earlier = inThread ? searchText(previous) : '';
  const beginnerGuide = gettingStarted(query, searchText(previous));
  if (beginnerGuide) return beginnerGuide;
  const friendship = friendshipRecommendation(query, earlier);
  if (friendship) return friendship;
  const explicitVillagers = villagerIndex.filter(([, gift]) => includesPhrase(query, gift.name));
  const explicitFish = namedSpecies(query);
  const season = seasonIn(latest) ?? (inThread ? recent.slice(0, recent.indexOf(previous) + 1).map(seasonIn).find(Boolean) : undefined);

  if (giftTopic.test(latest) && (explicitVillagers.length || earlier || /\b(?:stardew|villagers?)\b/i.test(latest))) {
    const gifts = explicitVillagers.length ? explicitVillagers : villagerIndex.filter(([, gift]) => includesPhrase(earlier, gift.name));
    if (gifts.length) {
      const notes = gifts.slice(0, maxNotes).map(giftNote);
      return { notes, answer: giftAnswer(latest, notes, gifts) };
    }
  }

  const asksWho = /^who (loves?|likes?) (.+?)[?!.]*$/i.exec(latest);
  if (asksWho) {
    const [, preference, item] = asksWho;
    const gift = searchText(item);
    const includeLiked = /^like/i.test(preference);
    const matches = villagerIndex.filter(([, info]) => info.loved.some((name) => searchText(name) === gift) ||
      (includeLiked && info.liked?.some((name) => searchText(name) === gift)));
    if (matches.length) {
      const notes = matches.slice(0, maxNotes).map(giftNote);
      const verb = includeLiked ? 'like or love' : 'love';
      return { notes, answer: `Some verified ${item} fans: ${notes.map(({ title }) => title).join(', ')}. They ${verb} it as a gift.` };
    }
  }

  if (asksAboutFarmMaps(query) || (!explicitFish.length && !explicitVillagers.length && asksAboutFarmMaps(earlier))) {
    const answer = questions.length === 1 && defaultMapRequest.test(query) ? defaultMapAnswer : undefined;
    return { notes: [guideNote('farm-maps')], answer };
  }

  const wantsFishing = fishTopic.test(latest) || /\b(?:where|when)\b/i.test(latest) || explicitFish.some(([, species]) => query === searchText(species.name));
  const namedFish = explicitFish.length ? explicitFish : namedSpecies(earlier);
  const wantsTrainingRod = includesPhrase(query, 'training rod');
  const trainingRod = guideNote('training-rod');
  if (wantsTrainingRod && !namedFish.length) {
    const answer = !isCompoundQuestion(latest) && /\b(?:cost|price)\b/i.test(latest) ? 'Willy sells the Training Rod for 25g.' : undefined;
    return { notes: [trainingRod], answer };
  }
  if (namedFish.length && (wantsFishing || inThread)) {
    const notes = namedFish.slice(0, wantsTrainingRod ? maxNotes - 1 : maxNotes).map((entry) => {
      const spots = spotsFor(entry[1], season);
      return fishNote(entry, spots.length ? spots : entry[1].spots);
    });
    if (wantsTrainingRod) {
      const [id, { name }] = namedFish[0];
      const answer = namedFish.length === 1 && !isCompoundQuestion(latest)
        ? `The Training Rod ${trainingRodFish.has(id) ? 'can' : 'can’t'} catch ${name}. It only catches fish with difficulty below 50.`
        : undefined;
      return { notes: [trainingRod, ...notes], answer };
    }
    return { notes, answer: fishingAnswer(latest, notes, namedFish, season) };
  }

  const seasonalFishing = fishTopic.test(latest) && /\b(?:where|spots?|near|season|spring|summer|fall|autumn|winter|weather|rainy)\b/i.test(latest);
  if (seasonalFishing || (inThread && fishTopic.test(previous))) {
    if (/\bthis season\b/i.test(latest) && !questions.some(seasonIn) && !isCompoundQuestion(latest)) {
      return { notes: [], answer: 'Which season are you in?' };
    }
    const location = locationFilters.find(([pattern]) => pattern.test(latest)) ??
      (inThread ? locationFilters.find(([pattern]) => pattern.test(previous)) : undefined);
    const rainy = /\brain(?:y|ing)?\b/i.test(latest) || (inThread && /\brain(?:y|ing)?\b/i.test(previous));
    const notes = fishIndex.flatMap((entry) => {
      const species = entry[1];
      const spots = spotsFor(species, season).filter((spot) =>
        (!location || location[1].test(spot.location)) && (!rainy || spot.weather !== 'dry weather'));
      return spots.length ? [fishNote(entry, spots)] : [];
    }).slice(0, maxNotes);
    if (notes.length) return { notes };
  }

  const tokens = new Set(query.split(' '));
  const notes = guideIndex.map(([id, { terms }]) => ({
    id, score: terms.split(' ').filter((term) => tokens.has(term)).length,
  })).filter(({ score }) => score >= 2).sort((a, b) => b.score - a.score).slice(0, maxNotes).map(({ id }) => guideNote(id));
  return notes.length ? { notes } : undefined;
}
