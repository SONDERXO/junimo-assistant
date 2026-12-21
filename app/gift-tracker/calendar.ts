export const seasons = ['Spring', 'Summer', 'Fall', 'Winter'];

type DateInSeason = { season: string; day: number };
type Tracker = DateInSeason & { year: number; favorites: string[]; checks: string[] };

function dayOfYear(season: string, day: number) {
  return seasons.indexOf(season) * 28 + day;
}

// Spring 1 is Monday. Sunday the 28th shares a week with the next season.
export function week(year: number, season: string, day: number) {
  return (year - 1) * 16 + Math.floor(dayOfYear(season, day) / 7);
}

export function birthdays<T extends DateInSeason & { name: string }>(
  people: T[], season: string, day: number, year: number,
) {
  const today = dayOfYear(season, day);
  return people.map(person => {
    const birthday = dayOfYear(person.season, person.day);
    // Kent is away until Spring of Year 2.
    const nextYear = birthday < today || (person.name === 'Kent' && year === 1);
    return { ...person, days: birthday - today + (nextYear ? 112 : 0) };
  }).sort((a, b) => a.days - b.days);
}

export function progress(person: DateInSeason & { name: string }, tracker: Omit<Tracker, 'favorites'>) {
  const { year, season, day, checks } = tracker;
  const unavailable = person.name === 'Kent' && year === 1;
  const today = !unavailable && person.season === season && person.day === day;
  const prefix = week(year, season, day) + '-' + person.name + '-';
  const given = [1, 2].filter(slot => checks.includes(prefix + slot)).length;
  const birthdayGiven = checks.includes(prefix + '3');
  const bonus = birthdayGiven || (today && given === 2);
  const remaining = !unavailable && (given < 2 || (today && !birthdayGiven));
  return { unavailable, today, prefix, given, bonus, remaining };
}

function strings(value: unknown) {
  return Array.isArray(value) && value.every(entry => typeof entry === 'string');
}

export function readTracker(raw: string | null): Tracker {
  try {
    const data = JSON.parse(raw ?? 'null');
    if (data && Number.isSafeInteger(data.year) && data.year > 0 && seasons.includes(data.season)
      && Number.isInteger(data.day) && data.day >= 1 && data.day <= 28
      && strings(data.favorites) && strings(data.checks)) return data;
  } catch {
    // A damaged browser entry should not block the directory.
  }
  return { year: 1, season: 'Spring', day: 1, favorites: [], checks: [] };
}
