import type catalog from './fish.json';

export type Spot = {
  locations: string[];
  seasons: string[];
  hours: number[][];
  weather: string;
  days?: number[];
  event?: string;
};
export type Catch = Omit<typeof catalog[number], 'spots'> & { spots: Spot[] };
export const seasons = ['Spring', 'Summer', 'Fall', 'Winter'];
export const market = 'Night Market submarine';
export const times = [...Array.from({ length: 20 }, (_, i) => i + 6), 6 + 10 / 60, 17.5].sort((a, b) => a - b);

export const defaults = {
  season: 'Spring', day: 1, hour: 6, weather: 'Dry', location: 'Anywhere', level: 0, quest: false,
  favorites: [] as string[],
};
export type Guide = typeof defaults;

// The fishing day continues after midnight. Hours 24 and 25 precede the 2 AM cutoff.
export function clock(hour: number) {
  const minutes = Math.round((hour % 1) * 60);
  return (Math.floor(hour) % 12 || 12) + (minutes ? ':' + minutes : '') +
    (hour >= 12 && hour < 24 ? ' PM' : ' AM');
}

export function hours(spot: Spot) {
  return spot.hours.map(([start, end]) => start === 6 && end === 26 ? 'Any time'
    : clock(start) + '–' + clock(end)).join(' or ');
}

export function matchingSpots(item: Catch, state: Guide) {
  const { season, day, hour, weather, location, level, quest } = state;
  if (item.group === 'Crab pot' || item.level > level ||
    (item.group === 'Extended Family' && !quest)) return [];

  return item.spots.filter(spot =>
    (location === 'Anywhere' || spot.locations.includes(location)) &&
    spot.seasons.includes(season) &&
    (spot.weather === 'Any' || weather === spot.weather) &&
    spot.hours.some(([start, end]) => hour >= start && hour < end) &&
    (!spot.days || spot.days.includes(day)));
}

export function searchSpot(item: Catch, query: string, conditions?: Guide) {
  const spots = conditions ? matchingSpots(item, conditions) : item.spots;
  const term = query.trim().toLowerCase();
  if (item.name.toLowerCase().includes(term)) return spots[0];
  return spots.find(spot => spot.locations.some(place =>
    (!conditions || conditions.location === 'Anywhere' || conditions.location === place) &&
    place.toLowerCase().includes(term)));
}

export function locations(items: Catch[]) {
  const spots = items.filter(item => item.group !== 'Crab pot').flatMap(item => item.spots);
  return ['Anywhere', ...Array.from(new Set(spots.flatMap(spot => spot.locations))).sort()];
}

export function readGuide(raw: string | null, items: Catch[]): Guide {
  try {
    const saved = JSON.parse(raw ?? 'null');
    if (!saved) return defaults;
    const names = new Set(items.map(item => item.name));
    const validNames = (list: unknown) => Array.isArray(list)
      ? Array.from(new Set(list.filter(value => names.has(value)))) : [];
    const number = (value: number, min: number, max: number, fallback: number) =>
      Number.isInteger(value) && value >= min && value <= max ? value : fallback;
    return {
      season: seasons.includes(saved.season) ? saved.season : defaults.season,
      day: number(saved.day, 1, 28, defaults.day),
      hour: times.includes(saved.hour) ? saved.hour : defaults.hour,
      level: number(saved.level, 0, 10, defaults.level),
      weather: saved.weather === 'Rain' ? 'Rain' : 'Dry',
      location: locations(items).includes(saved.location) ? saved.location : defaults.location,
      quest: saved.quest === true,
      favorites: validNames(saved.favorites),
    };
  } catch {
    return defaults;
  }
}
