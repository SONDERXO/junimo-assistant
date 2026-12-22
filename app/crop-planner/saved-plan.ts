import type { CropSeason, CropSeed } from '../crop-catalog';
import type { FarmDate } from '../farm-date';

export type AddedSeed = { id: string; crop: CropSeed; custom?: boolean };
type PlotInputs = { day: string; budget: string; tiles: string };
export type SavedPlan = {
  // The farm date when the plan was saved. A later date moves the planner to the new day.
  farmDate: FarmDate;
  season: CropSeason;
  inputs: Partial<Record<CropSeason, PlotInputs>>;
  added: Partial<Record<CropSeason, AddedSeed[]>>;
  inventory: Record<string, string | undefined>;
};

export const defaultInputs: PlotInputs = { day: '1', budget: '500', tiles: '24' };
const seasons = ['spring', 'summer', 'fall', 'winter'] as const;

// Save catalog seeds by ID so later price corrections still apply.
export function writePlan(plan: SavedPlan) {
  const added = Object.fromEntries(Object.entries(plan.added).map(([season, seeds]) =>
    [season, seeds.map(seed => seed.custom ? seed : { id: seed.id })]));
  return JSON.stringify({ ...plan, added });
}

function readCustomCrop(crop: CropSeed, season: CropSeason): CropSeed | undefined {
  const whole = (value: unknown, min: number) => Number.isSafeInteger(value) && Number(value) >= min;
  if (typeof crop?.name !== 'string' || !crop.name.trim() || !whole(crop.seedPrice, 0) || !whole(crop.growthDays, 1) ||
      !whole(crop.salePrice, 0) || !whole(crop.yield, 1) || (crop.regrowth !== undefined && !whole(crop.regrowth, 1))) return undefined;
  const { name, seedPrice, growthDays, salePrice, regrowth } = crop;
  return { name, seedName: name, seasons: [season], seedPrice, growthDays, salePrice, yield: crop.yield, ...(regrowth && { regrowth }) };
}

function readSeeds(saved: unknown, season: CropSeason, catalog: readonly CropSeed[]) {
  const seeds: AddedSeed[] = [];
  for (const seed of Array.isArray(saved) ? saved : []) {
    if (typeof seed?.id !== 'string' || seeds.some(({ id }) => id === seed.id)) continue;
    const crop = seed.custom ? readCustomCrop(seed.crop, season)
      : catalog.find(({ name, seasons }) => name === seed.id && seasons.includes(season));
    if (crop) seeds.push({ id: seed.id, crop, ...(seed.custom && { custom: true }) });
  }
  return seeds;
}

export function readPlan(raw: string | null, farmDate: FarmDate, catalog: readonly CropSeed[]): SavedPlan {
  const today = farmDate.season.toLowerCase() as CropSeason;
  const plan: SavedPlan = { farmDate, season: today, inputs: {}, added: {}, inventory: {} };
  let sameDate = false;
  try {
    const saved = JSON.parse(raw ?? 'null');
    for (const season of seasons) {
      const { day, budget, tiles } = saved?.inputs?.[season] ?? {};
      if ([day, budget, tiles].every(value => typeof value === 'string')) plan.inputs[season] = { day, budget, tiles };
      const seeds = readSeeds(saved?.added?.[season], season, catalog);
      if (seeds.length) plan.added[season] = seeds;
    }
    plan.inventory = Object.fromEntries(Object.entries<string>(saved?.inventory ?? {})
      .filter(([, count]) => typeof count === 'string'));
    const { year, season, day } = saved?.farmDate ?? {};
    sameDate = year === farmDate.year && season === farmDate.season && day === farmDate.day;
    if (sameDate && seasons.includes(saved.season)) plan.season = saved.season;
  } catch {
    // Start a new plan if the saved one can't be parsed.
  }
  if (!sameDate || !plan.inputs[today]) {
    plan.inputs[today] = { ...(plan.inputs[today] ?? defaultInputs), day: String(farmDate.day) };
  }
  return plan;
}
