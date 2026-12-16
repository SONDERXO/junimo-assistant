import type { ChatMessage } from './chat-message';
import { cropCatalog } from './crop-catalog';
import type { CropSeason, CropSeed } from './crop-catalog';

export type { CropSeason } from './crop-catalog';

const wiki = 'https://stardewvalleywiki.com';
export const seasonDays = 28;
export const cropSeasons = {
  spring: { label: 'Spring', icon: 'sprout', reference: `${wiki}/Crops#Spring_Crops` },
  summer: { label: 'Summer', icon: 'sun', reference: `${wiki}/Crops#Summer_Crops` },
  fall: { label: 'Fall', icon: 'leaf', reference: `${wiki}/Crops#Fall_Crops` },
  winter: { label: 'Winter', icon: 'snow', reference: `${wiki}/Winter` },
} as const;

export const seasons = ['spring', 'summer', 'fall', 'winter'] as const;

export function isCropSeason(value: unknown): value is CropSeason {
  return typeof value === 'string' && Object.hasOwn(cropSeasons, value);
}

function namedCropSeason(question: string) {
  return cropCatalog.find(({ name }) => new RegExp(`\\b${name.toLowerCase()}(?:s|es)?\\b`).test(question))?.seasons[0];
}

export function cropNotesFor(messages: ChatMessage[]) {
  const questions = messages.filter(({ role }) => role === 'user').map(({ content }) => content.toLowerCase());
  const latest = questions.at(-1) ?? '';
  const previousQuestions = questions.slice(0, -1);
  const seasonIn = (question: string) => [...question.matchAll(/\b(spring|summer|fall|autumn|winter)\b/g)].at(-1)?.[0];
  const namedSeason = namedCropSeason(latest);
  const mentioned = seasonIn(latest) ?? namedSeason ?? previousQuestions
    .map((question) => seasonIn(question) ?? namedCropSeason(question)).filter(Boolean).at(-1);
  const season = mentioned === 'autumn' ? 'fall' : mentioned;
  const cropTopic = /\b(crops?|seeds?|plant(?:ing)?|harvest(?:ing)?|grow(?:ing)?)\b/;
  const followUp = /\b(?:budget|gold|tiles?|day\s*\d+)\b|\d+\s*g\b|(?:^|\b(?:what about|how about|and)\s+)(?:spring|summer|fall|autumn|winter)(?:\s+\d{1,2})?[?!. ]*$/;
  const previousCropQuestion = previousQuestions.slice(-2).some((question) => cropTopic.test(question) || namedCropSeason(question));
  if (!isCropSeason(season) || !(namedSeason || cropTopic.test(latest) || (followUp.test(latest) && previousCropQuestion))) return undefined;

  const { label } = cropSeasons[season];
  const cropFacts = cropCatalog.filter((crop) => crop.seasons.includes(season)).map((crop) => [
    `${crop.name}: ${crop.seedPrice === null ? 'plan with owned seeds' : `seed purchase price is ${crop.seedPrice}g each at ${crop.seller ?? 'Pierre’s'}`}`,
    crop.growthDays === null ? 'growth varies' : `${crop.growthDays} days to first harvest`,
    crop.regrowth ? `regrows every ${crop.regrowth} days` : '',
    crop.yield ? `at least ${crop.yield} items per harvest` : '',
    crop.salePrice === null ? 'no fixed sale estimate' : `the harvest sells for at least ${crop.salePrice}g per normal-quality item`,
    crop.note,
  ].filter(Boolean).join('. '));

  return { season, notes: [
    `Verified reference notes for selected outdoor ${label.toLowerCase()} crops. The season has ${seasonDays} days. Add the standard growth time to the planting day to estimate the harvest day.`,
    ...cropFacts,
    'Compare crops using the player’s day, budget, seed access, and available tiles. Acknowledge gaps in the reference. The interface adds the reference link, so do not invent URLs.',
  ].join('\n') };
}

type Plot = { day: number; budget: number; tiles: number };

export function seedLabel(crop: CropSeed) {
  return crop.seedName ?? `${crop.name} Seeds`;
}

export function cropSource(crop: CropSeed) {
  return crop.source ?? `${wiki}/${crop.name.replaceAll(' ', '_')}`;
}

export function seedPriceAnswerFor(question: string, season: CropSeason) {
  const lookup = /^how much (?:do|does) (.+?) (?:seeds?|starters?|bulbs?) cost(?: at pierre['’]s(?: general store)?)?\??$/i.exec(question.trim());
  if (!lookup) return undefined;

  const name = lookup[1].toLowerCase();
  const crop = cropCatalog.find((item) => item.name.toLowerCase() === name && item.seasons.includes(season));
  if (!crop || crop.seedPrice === null || crop.seller) return undefined;

  return `Pierre’s charges ${crop.seedPrice}g each for ${seedLabel(crop)}.`;
}

export function planCrop(crop: CropSeed, { day, budget, tiles }: Plot, owned?: number) {
  const usingInventory = owned !== undefined || crop.seedPrice === null;
  const seedPrice = crop.seedPrice ?? 0;
  const available = usingInventory ? owned ?? 0 : seedPrice === 0 ? tiles : Math.floor(budget / seedPrice);
  const first = crop.growthDays === null ? null : day + crop.growthDays;
  const late = first !== null && first > seasonDays;
  const quantity = late ? 0 : Math.min(tiles, available);
  const harvests = first === null || late ? 0 : crop.regrowth ? 1 + Math.floor((seasonDays - first) / crop.regrowth) : 1;
  const last = first === null || late ? null : first + (crop.regrowth ?? 0) * (harvests - 1);
  const cost = usingInventory ? null : quantity * seedPrice;
  const value = crop.salePrice === null ? null : quantity * harvests * (crop.yield ?? 1) * crop.salePrice - (cost ?? 0);
  return { first, last, late, quantity, harvests, cost, value, goldLeft: cost === null ? null : budget - cost };
}

export function recommendedCrops(season: CropSeason, plot: Plot) {
  const winter = season === 'winter';
  return cropCatalog
    .filter((crop) => crop.seasons.includes(season) && crop.salePrice !== null &&
      (winter ? crop.seedPrice === null : crop.seedPrice !== null &&
        (!crop.seller || (crop.name === 'Strawberry' && plot.day === 13))))
    .map((crop) => ({ crop, plan: planCrop(crop, plot, winter ? plot.tiles : undefined) }))
    .filter(({ plan }) => plan.quantity > 0 && (plan.value ?? 0) > 0)
    .sort((a, b) => (b.plan.value ?? 0) - (a.plan.value ?? 0) || (a.plan.first ?? 0) - (b.plan.first ?? 0))
    .slice(0, 3)
    .map(({ crop }) => crop);
}
