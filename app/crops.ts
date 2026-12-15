import type { ChatMessage } from './chat-message';

type Crop = {
  name: string;
  seedPrice: number | null;
  growthDays: number;
  salePrice: number;
};

const wiki = 'https://stardewvalleywiki.com';
export const seasonDays = 28;
export const powdermelonSeedsReference = `${wiki}/Powdermelon_Seeds`;

export const cropSeasons = {
  spring: {
    label: 'Spring', icon: 'sprout', reference: `${wiki}/Crops#Spring_Crops`,
    crops: [
      { name: 'Parsnip', seedPrice: 20, growthDays: 4, salePrice: 35 },
      { name: 'Potato', seedPrice: 50, growthDays: 6, salePrice: 80 },
      { name: 'Cauliflower', seedPrice: 80, growthDays: 12, salePrice: 175 },
    ],
  },
  summer: {
    label: 'Summer', icon: 'sun', reference: `${wiki}/Crops#Summer_Crops`,
    crops: [
      { name: 'Radish', seedPrice: 40, growthDays: 6, salePrice: 90 },
      { name: 'Poppy', seedPrice: 100, growthDays: 7, salePrice: 140 },
      { name: 'Melon', seedPrice: 80, growthDays: 12, salePrice: 250 },
    ],
  },
  fall: {
    label: 'Fall', icon: 'leaf', reference: `${wiki}/Crops#Fall_Crops`,
    crops: [
      { name: 'Bok Choy', seedPrice: 50, growthDays: 4, salePrice: 80 },
      { name: 'Yam', seedPrice: 60, growthDays: 10, salePrice: 160 },
      { name: 'Pumpkin', seedPrice: 100, growthDays: 13, salePrice: 320 },
    ],
  },
  winter: {
    label: 'Winter', icon: 'snow', reference: `${wiki}/Powdermelon`,
    crops: [{ name: 'Powdermelon', seedPrice: null, growthDays: 7, salePrice: 60 }],
  },
} as const satisfies Record<string, { label: string; icon: string; reference: string; crops: readonly Crop[] }>;

export type CropSeason = keyof typeof cropSeasons;
export const seasons = ['spring', 'summer', 'fall', 'winter'] as const;

export function isCropSeason(value: unknown): value is CropSeason {
  return typeof value === 'string' && Object.hasOwn(cropSeasons, value);
}

function namedCropSeason(question: string) {
  return seasons.find((season) => cropSeasons[season].crops.some(({ name }) =>
    new RegExp(`\\b${name.toLowerCase()}(?:s|es)?\\b`).test(question)));
}

export function cropNotesFor(messages: ChatMessage[]) {
  const questions = messages.filter(({ role }) => role === 'user').map(({ content }) => content.toLowerCase());
  const latest = questions.at(-1) ?? '';
  const seasonIn = (question: string) => [...question.matchAll(/\b(spring|summer|fall|autumn|winter)\b/g)].at(-1)?.[0];
  const namedSeason = namedCropSeason(latest);
  const mentioned = seasonIn(latest) ?? namedSeason ?? questions.map(seasonIn).filter(Boolean).at(-1);
  const season = mentioned === 'autumn' ? 'fall' : mentioned;
  const cropTopic = /\b(crops?|seeds?|plant(?:ing)?|harvest(?:ing)?|grow(?:ing)?)\b/;
  const followUp = /\b(?:budget|gold|tiles?|day\s*\d+)\b|\d+\s*g\b|\b(?:what about|how about|and)\s+(?:spring|summer|fall|autumn|winter)[?!. ]*$/;
  const previousCropQuestion = questions.slice(-3, -1).some((question) => cropTopic.test(question) || namedCropSeason(question));
  if (!isCropSeason(season) || !(namedSeason || cropTopic.test(latest) || (followUp.test(latest) && previousCropQuestion))) return undefined;

  const { label, crops } = cropSeasons[season];
  const cropFacts = crops.map(({ name, seedPrice, growthDays, salePrice }) =>
    `${name}: ${seedPrice === null ? 'plan using seeds already owned' : `${seedPrice}g per seed at Pierre’s`}, ${growthDays} days to harvest, ${salePrice}g per normal-quality crop.`);
  if (season === 'spring') cropFacts.push('Potatoes can yield extras. Use one per plant as the baseline.');
  if (season === 'winter') cropFacts.push('Powdermelon requires Stardew Valley 1.6 or later. Seeds can be found by digging up winter Seed Spots.');

  return { season, notes: [
    `Verified reference notes for selected outdoor ${label.toLowerCase()} crops. The season has ${seasonDays} days. Add the standard growth time to the planting day to estimate the harvest day.`,
    ...cropFacts,
    'These notes cover selected crops only. Acknowledge gaps in the reference and avoid claiming these are the best of all crops. The interface adds the reference link, so do not invent URLs.',
  ].join('\n') };
}

export function planCrops(season: CropSeason, { day, budget, tiles, ownedSeeds }: {
  day: number; budget: number; tiles: number; ownedSeeds: number;
}) {
  return cropSeasons[season].crops.map((crop) => {
    const harvestDay = day + crop.growthDays;
    const availableSeeds = crop.seedPrice === null ? ownedSeeds : Math.floor(budget / crop.seedPrice);
    const quantity = harvestDay <= seasonDays ? Math.min(tiles, availableSeeds) : 0;
    const cost = crop.seedPrice === null ? null : quantity * crop.seedPrice;
    return {
      ...crop,
      source: `${wiki}/${crop.name.replaceAll(' ', '_')}`,
      harvestDay,
      quantity,
      cost,
      goldLeft: cost === null ? null : budget - cost,
      value: quantity * crop.salePrice - (cost ?? 0),
    };
  });
}
