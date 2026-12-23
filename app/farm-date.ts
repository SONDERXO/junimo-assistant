export const seasons = ['Spring', 'Summer', 'Fall', 'Winter'];

export type FarmDate = { year: number; season: string; day: number };

const farmDateKey = 'junimo.farm-date.v1';
// These tools kept their own dates before the shared one. Fishing Guide had no year.
const olderKeys = ['junimo.gifts.v1', 'junimo.fishing.v1'];

export function readFarmDate(shared: string | null = null, ...older: (string | null)[]): FarmDate {
  for (const raw of [shared, ...older]) {
    try {
      const { year = 1, season, day } = JSON.parse(raw ?? '{}');
      // Tools saved Spring 1 even if the player never set a date, so check the next one.
      if (raw !== shared && year === 1 && season === 'Spring' && day === 1) continue;
      if (Number.isSafeInteger(year) && year > 0 && seasons.includes(season) &&
          Number.isInteger(day) && day >= 1 && day <= 28) return { year, season, day };
    } catch {
      // Try the next saved date if this one is damaged.
    }
  }
  return { year: 1, season: 'Spring', day: 1 };
}

export function loadFarmDate() {
  try { return readFarmDate(...[farmDateKey, ...olderKeys].map(key => localStorage.getItem(key))); }
  catch { return readFarmDate(); }
}

export function saveFarmDate({ year, season, day }: FarmDate) {
  localStorage.setItem(farmDateKey, JSON.stringify({ year, season, day }));
}
