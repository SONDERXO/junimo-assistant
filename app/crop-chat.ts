import { isCompoundQuestion } from './chat-message';
import type { ChatMessage } from './chat-message';
import { cropCatalog } from './crop-catalog';
import type { CropSeason, CropSeed } from './crop-catalog';
import { cropSeasons, cropSource, planCrop, recommendedCrops, seasonDays, seasonIn, seedLabel } from './crops';
import { cropReference, searchText } from './wiki-notes';
import type { WikiReference } from './wiki-notes';
import type { WikiNote } from './wiki-reply';

type Note = WikiNote & { id: CropSeason | WikiReference };
type CropMatch = { notes: Note[]; answer?: string };

const cropTopic = /\b(?:crops?|seeds?|plant(?:ing)?|harvest(?:ing)?|grow(?:ing)?|farm(?:ing)?)\b/i;
const followUp = /^(?:and\b|what about\b|how about\b)|\b(?:budget|gold|tiles?|day\s*\d+)\b|\d+\s*g\b|^(?:spring|summer|fall|autumn|winter)\W*$/i;
const moreCrops = /^(?:and|what else|anything else|go on|continue|tell me more)$/;
const seasonFollowUp = /^(?:(?:and|what about|how about) )?(?:spring|summer|fall|autumn|winter)$/;
const formatGold = new Intl.NumberFormat('en-US');

const cropNames = cropCatalog.map((crop) => {
  const name = searchText(crop.name);
  const words = [name, crop.seedName && searchText(crop.seedName), `${name}s`, `${name}es`,
    name.endsWith('berry') ? `${name.slice(0, -1)}ies` : undefined];
  return { crop, words: words.filter(Boolean) };
});

function findCrops(question: string) {
  const text = ` ${searchText(question)} `;
  const matches = cropNames.filter(({ words }) => words.some((name) => text.includes(` ${name} `)));
  return matches.filter(({ crop }) => !matches.some(({ crop: other }) =>
    other !== crop && searchText(other.name).includes(` ${searchText(crop.name)}`),
  )).map(({ crop }) => crop);
}

function cropNote(crop: CropSeed): Note {
  const price = crop.seedPrice === null
    ? 'No fixed purchase price in the planner. Plan with seeds you already own.'
    : `${seedLabel(crop)} cost ${crop.seedPrice}g at ${crop.seller ?? 'Pierre’s'}.`;
  const harvest = crop.growthDays === null ? 'Growth time varies.' : `First harvest after ${crop.growthDays} days.`;
  const regrowth = crop.regrowth ? ` Regrows every ${crop.regrowth} days.` : '';
  const sale = crop.salePrice === null ? 'Sale value varies.' : `Base sale price: ${crop.salePrice}g per crop.`;
  return { id: cropReference(crop), title: crop.name, url: cropSource(crop), text: `${price} Grows in ${crop.seasons.join(', ')}. ${harvest}${regrowth} ${sale}${crop.note ? ` ${crop.note}` : ''}` };
}

const budgetPattern = /(?<![\d.,])(-?\d[\d,]*)\s*(?:g|gold)\b|\bbudget\s+(?:of\s+)?(-?\d[\d,]*)\b/i;
const dayPattern = /\b(?:day|spring|summer|fall|autumn|winter)\s+(-?\d{1,3})\b(?!\s*(?:g|gold)\b)/i;
const tilePattern = /(?<!\d)(-?\d[\d,]*)\s*(?:tiles?|spaces?|plots?)\b/i;

function latestNumber(questions: string[], pattern: RegExp) {
  for (const question of questions) {
    const match = question.match(pattern);
    const value = match?.[1] ?? match?.[2];
    if (value !== undefined) return Number(value.replaceAll(',', ''));
  }
  return undefined;
}

function exactCropAnswer(question: string, crop: CropSeed) {
  if (/\b(?:fertili[sz]er|speed.gro|greenhouse|ginger island|irrigat(?:ed|ion))\b/i.test(question)) return undefined;
  if (/\b(?:sell for|sale price|shipping price)\b/i.test(question)) {
    return crop.salePrice === null ? undefined : `The planner’s base sale value for ${crop.name} is ${crop.salePrice}g per item.`;
  }
  if (/\b(?:seeds?|starters?|bulbs?|tubers?)\b.*\b(?:cost|price)\b|\b(?:cost|price)\b.*\b(?:seeds?|starters?|bulbs?|tubers?)\b/i.test(question) &&
      !/\b(?:joja|cheapest|discount|below|under|compare)\b/i.test(question)) {
    if (crop.seedPrice === null) return `The planner has no fixed shop price for ${seedLabel(crop)}. It treats them as seeds you already own.`;
    if (crop.seller === 'Traveling Cart') return `${seedLabel(crop)} have a planner price of ${crop.seedPrice}g at the Traveling Cart. The cart’s stock can vary.`;
    return `${seedLabel(crop)} cost ${crop.seedPrice}g each at ${crop.seller ?? 'Pierre’s'}.`;
  }
  if (/\b(?:how long|how many days|growth time|growth days)\b/i.test(question)) {
    const time = crop.growthDays === null ? 'The time varies with what sprouts.' : `${crop.name} takes ${crop.growthDays} days to reach its first harvest under standard growing conditions.`;
    return `${time}${crop.regrowth ? ` It regrows every ${crop.regrowth} days.` : ''}${crop.note ? ` ${crop.note}` : ''}`;
  }
  return undefined;
}

function winterRecommendation(question: string, day: number, more: boolean, version?: string): CropMatch | undefined {
  if (!/\b(?:best|top|recommend\w*|profitable|what (?:can|should|could) i (?:plant|grow))\b/i.test(question) ||
      !/\b(?:crops?|plant|grow)\b/i.test(question) || isCompoundQuestion(question) ||
      /\b(?:greenhouse|ginger island|indoors?|fertili[sz]er|speed.gro|mods?|modded|sve|expanded)\b/i.test(question)) return undefined;
  if (day < 1 || day > seasonDays) return { notes: [], answer: 'Which day of Winter are you planting?' };

  const winterSeeds = cropCatalog.find((crop) => crop.name === 'Winter Seeds');
  const powdermelon = cropCatalog.find((crop) => crop.name === 'Powdermelon');
  const fiber = cropCatalog.find((crop) => crop.name === 'Fiber');
  if (!winterSeeds?.growthDays || !powdermelon || !fiber?.yield) return undefined;

  const lastDay = seasonDays - winterSeeds.growthDays;
  const beforePowdermelon = version !== undefined && /^1\.[0-5]$/.test(version);
  const beforeFiberSeeds = version !== undefined && /^1\.[0-4]$/.test(version);
  const notes = [cropNote(winterSeeds)];
  if (!beforePowdermelon) notes.push(cropNote(powdermelon));
  if (!beforeFiberSeeds) notes.push(cropNote(fiber));
  if (day > lastDay) {
    return { notes, answer: `At normal growth speed, it’s too late for a winter harvest from these seeds. Save them for next winter. The last planting day was **Winter ${lastDay}**.` };
  }
  if (more) {
    const material = beforeFiberSeeds ? '' :
      `You can also plant **Fiber Seeds** for crafting supplies. They grow without watering and yield at least ${fiber.yield} Fiber per plant.\n\n`;
    const recipe = 'At Foraging level 7, you can craft **10 Winter Seeds** from one each of Crocus, Crystal Fruit, Snow Yam, and Winter Root.';
    notes[0].text += ` ${recipe}`;
    return { notes, answer: material + recipe };
  }

  const alternative = beforePowdermelon ? '' :
    ` **Powdermelon** (1.6+) sells for ${powdermelon.salePrice}g at base quality, so Winter Seeds have the same minimum value and can earn more.`;
  return {
    notes,
    answer: `For outdoor winter crops, I’d plant **Winter Seeds** if you have them. Each tile yields a random forage item worth at least ${winterSeeds.salePrice}g at base quality.${alternative}\n\nAllow ${winterSeeds.growthDays} days to grow. Plant by **Winter ${lastDay}** to harvest by the end of the season.`,
  };
}

// Simple facts about one named crop. These don't need the wiki archive.
export function cropFactAnswer(question: string) {
  const named = findCrops(question);
  if (named.length !== 1 || isCompoundQuestion(question)) return undefined;
  if (/\b1\.[0-5](?:\.\d+)?\b/.test(question) && named[0].note?.includes('1.6 and later')) {
    return `${named[0].name} is available starting in Stardew Valley 1.6.`;
  }
  return exactCropAnswer(question, named[0]);
}

export function cropNotesFor(messages: ChatMessage[]): CropMatch | undefined {
  const questions = messages.filter(({ role }) => role === 'user').map(({ content }) =>
    content.trim().replace(/(?<![\d.,])(\d+(?:\.\d+)?)\s*k\b(?:\s*(?:g|gold)\b)?/gi, (_, amount) => `${Number(amount) * 1000}g`)).reverse();
  const [latest = '', ...previous] = questions;
  const named = findCrops(latest);
  const priorCrop = previous.slice(0, 3).find((question) => cropTopic.test(question) || findCrops(question).length);
  const more = moreCrops.test(searchText(latest));
  const switchedSeason = more && seasonFollowUp.test(searchText(previous[0] ?? '')) ? seasonIn(previous[0]) : undefined;
  const continuesCrops = priorCrop && (more ? priorCrop === previous[switchedSeason ? 1 : 0] : followUp.test(latest));
  const hasCropContext = cropTopic.test(latest) || continuesCrops || (named.length > 0 && /\b(?:cost|price|sell|harvest|grow|long)\b/i.test(latest));
  if (!hasCropContext) return undefined;

  const season = seasonIn(latest) ?? switchedSeason ?? (priorCrop && seasonIn(priorCrop)) ?? named[0]?.seasons[0];
  const safeToAnswer = !isCompoundQuestion(latest);
  const cropFacts = named.slice(0, 3).map(cropNote);
  const fact = cropFactAnswer(latest);
  if (fact) return { notes: cropFacts, answer: fact };

  const cropQuestions = [latest, ...previous.filter((question) => cropTopic.test(question) || followUp.test(question))];
  const budget = latestNumber(cropQuestions, budgetPattern);
  if (!season) {
    return budget !== undefined && safeToAnswer ? { notes: [], answer: 'Which season are you planting in?' } : undefined;
  }

  const { label, reference } = cropSeasons[season];
  const day = latestNumber(cropQuestions.filter((question) => !seasonIn(question) || seasonIn(question) === season), dayPattern);
  const tiles = latestNumber(cropQuestions, tilePattern);
  if (budget !== undefined && safeToAnswer && season === 'winter' && !named.length && !/\b(?:greenhouse|ginger island)\b/i.test(latest)) {
    return { notes: [], answer: 'The outdoor Winter planner uses seeds you already own. Which winter seeds do you have, and how many?' };
  }
  if (season === 'winter' && safeToAnswer && !named.length && budget === undefined) {
    const question = more || seasonFollowUp.test(searchText(latest)) ? priorCrop : latest;
    if (question) {
      const version = questions.join(' ').match(/\b1\.\d+\b/)?.[0];
      const recommendation = winterRecommendation(question, day ?? 1, more, version);
      if (recommendation) return recommendation;
    }
  }
  if (budget !== undefined && safeToAnswer && season !== 'winter' && !/\b(?:greenhouse|ginger island|fertili[sz]er|speed.gro|replant|reinves\w*)\b/i.test(latest)) {
    if (budget < 0 || !Number.isSafeInteger(budget) || budget > 99999999) {
      return { notes: [], answer: 'How much gold do you have to spend on seeds?' };
    }
    if (day !== undefined && (day < 1 || day > seasonDays)) {
      return { notes: [], answer: `Which day of ${label} are you planting?` };
    }
    if (tiles !== undefined && (tiles < 1 || !Number.isSafeInteger(tiles) || tiles > 10000)) {
      return { notes: [], answer: 'How many tiles are available for planting?' };
    }
    const plot = { day: day ?? 1, budget, tiles: tiles ?? budget };
    const candidates = named.length ? named.filter((crop) => crop.seasons.includes(season) && crop.seedPrice !== null &&
      (!crop.seller || crop.name === 'Strawberry' && plot.day === 13)) : recommendedCrops(season, plot);
    if (named.length && !candidates.length) {
      return { notes: cropFacts, answer: `I don’t have an available shop seed for that crop in this ${label.toLowerCase()} plan. If you already own seeds, tell me how many and when you plan to plant them.` };
    }
    const ranked = candidates.map((crop) => ({ crop, plan: planCrop(crop, plot) }))
      .filter(({ plan }) => plan.quantity > 0).sort((a, b) => (b.plan.value ?? 0) - (a.plan.value ?? 0)).slice(0, 3);
    const assumptions = [`${label} day ${plot.day}${day === undefined ? ' (assumed)' : ''}`,
      tiles === undefined ? 'enough space' : `${tiles} tiles`, 'base-quality crops', 'one planting'].join(', ');
    if (!ranked.length) {
      const text = budget === 0 ? 'With 0g, you’ll need seeds you already own.' : `The planner found no ${label.toLowerCase()} crop that fits this budget and can be harvested by day ${seasonDays}.`;
      return { notes: [{ id: season, title: `${label} crops`, url: reference, text }], answer: `${text}\nPlan: ${assumptions}.` };
    }
    const lines = ranked.map(({ crop, plan }, index) =>
      `${index + 1}. ${crop.name}: ${plan.quantity} at ${crop.seedPrice}g each, ${formatGold.format(plan.cost ?? 0)}g for seeds. First harvest day ${plan.first}. Estimated profit after seed costs: ${formatGold.format(plan.value ?? 0)}g.`,
    );
    return { notes: ranked.map(({ crop }) => cropNote(crop)), answer: `With ${formatGold.format(budget)}g, here are the planner’s picks.\nPlan: ${assumptions}.\n\n${lines.join('\n')}` };
  }

  const crops = cropFacts.length ? cropFacts : recommendedCrops(season, { day: day ?? 1, budget: budget ?? 500, tiles: tiles ?? 24 }).map(cropNote);
  return { notes: crops.length ? crops : [{ id: season, title: `${label} crops`, url: reference, text: `${label} has ${seasonDays} days. Availability and harvest timing depend on the crop and planting day.` }] };
}
