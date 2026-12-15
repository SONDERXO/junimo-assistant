import type { ChatMessage } from './chat-message';

export const springDays = 28;
export const springReference = 'https://stardewvalleywiki.com/Crops#Spring_Crops';
export const springCrops = [
  { name: 'Parsnip', seedPrice: 20, growthDays: 4, salePrice: 35, source: 'https://stardewvalleywiki.com/Parsnip' },
  { name: 'Potato', seedPrice: 50, growthDays: 6, salePrice: 80, source: 'https://stardewvalleywiki.com/Potato' },
  { name: 'Cauliflower', seedPrice: 80, growthDays: 12, salePrice: 175, source: 'https://stardewvalleywiki.com/Cauliflower' },
];

export function springNotesFor(messages: ChatMessage[]) {
  const questions = messages.filter(({ role }) => role === 'user').map(({ content }) => content.toLowerCase());
  const latest = questions.at(-1) ?? '';
  const season = questions.flatMap((question) => [...question.matchAll(/\b(spring|summer|fall|autumn|winter)\b/g)]).at(-1)?.[0];
  const cropTopic = /\b(crops?|seeds?|plant(?:ing)?|harvest(?:ing)?|grow(?:ing)?|parsnips?|potato(?:es)?|cauliflowers?)\b/;
  const followUp = /\b(?:budget|gold|tiles?|day\s*\d+)\b|\d+\s*g\b/;
  const namedCrop = /\b(parsnips?|potato(?:es)?|cauliflowers?)\b/.test(latest);
  const springQuestion = season === 'spring' && (cropTopic.test(latest) ||
    (followUp.test(latest) && questions.slice(-3, -1).some((question) => cropTopic.test(question))));
  if (!springQuestion && !(namedCrop && !season)) return undefined;

  return [
    `Verified reference notes for outdoor spring crops. Spring has ${springDays} days. With standard growth, add the growth days to the planting day to find the harvest day.`,
    ...springCrops.map(({ name, seedPrice, growthDays, salePrice }) =>
      `${name}: ${seedPrice}g per seed at Pierre's, ${growthDays} days to harvest, ${salePrice}g per normal-quality crop.`),
    'Potatoes can yield extra potatoes. Treat one per plant as the baseline. These notes cover only three crops, so do not claim they are the best across all spring crops. When a question needs details beyond these notes, acknowledge the limits. The interface adds the reference link, so do not invent URLs.',
  ].join('\n');
}

export function planSpringCrops(day: number, budget: number, tiles: number) {
  return springCrops.map((crop) => {
    const harvestDay = day + crop.growthDays;
    const quantity = harvestDay <= springDays ? Math.min(tiles, Math.floor(budget / crop.seedPrice)) : 0;
    const cost = quantity * crop.seedPrice;
    return {
      ...crop,
      harvestDay,
      quantity,
      cost,
      goldLeft: budget - cost,
      profit: quantity * crop.salePrice - cost,
    };
  });
}
