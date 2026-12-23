'use client';

import { useRef, useState } from 'react';
import { loadFarmDate, saveFarmDate } from '../farm-date';
import { Icon } from '../icons';
import { FishCard } from './card';
import catalog from './fish.json';
import { clock, defaults, locations, searchSpot, readGuide, seasons, times } from './rules';
import type { Guide } from './rules';
import { ToolTitle } from '../tool-title';
import { PixelHeart } from '../favorite-button';
import { useOtherTabs } from '../use-other-tabs';
import styles from './guide.module.css';

const key = 'junimo.fishing.v1';
const places = locations(catalog);
const icons = ['sprout', 'sun', 'leaf', 'snow'] as const;
const groups = {
  Rod: 'Rod fish', Legendary: 'Legendary fish', 'Extended Family': 'Extended Family',
  'Night Market': 'Night Market', 'Crab pot': 'Crab pots', Other: 'Other catches',
};
const filters = ['All fish', 'Catchable now', 'Favorites', 'Legendary', 'Special'] as const;
type Filter = typeof filters[number];

function loadGuide() {
  const { season, day } = loadFarmDate();
  try { return { ...readGuide(localStorage.getItem(key), catalog), season, day }; }
  catch { return defaults; }
}

export function FishingGuide({ onBack }: { onBack: () => void }) {
  const [state, setState] = useState(loadGuide);
  useOtherTabs(() => setState(loadGuide()));
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('All fish');
  const start = useRef<HTMLDivElement>(null);
  const { favorites } = state;

  function save(change: Partial<Guide>) {
    const next = { ...state, ...change };
    setState(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      if (change.season || change.day) saveFarmDate({ ...loadFarmDate(), season: next.season, day: next.day });
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  function toggleFavorite(name: string) {
    save({ favorites: favorites.includes(name) ? favorites.filter(value => value !== name) : [...favorites, name] });
  }

  function browse(next: Filter, search: string) {
    setFilter(next);
    setQuery(search);
    if (start.current && start.current.getBoundingClientRect().top < 0) start.current.scrollIntoView();
  }

  const now = filter === 'Catchable now';
  const results = catalog.flatMap(item => {
    if (filter === 'Favorites' && !favorites.includes(item.name)) return [];
    if (filter === 'Legendary' && !['Legendary', 'Extended Family'].includes(item.group)) return [];
    if (filter === 'Special' && !['Night Market', 'Crab pot', 'Other'].includes(item.group)) return [];
    const spot = searchSpot(item, query, now ? state : undefined);
    return spot ? [{ item, spot }] : [];
  });

  return (
    <main className={`planner-view ${styles.guide}`} aria-labelledby="fishing-title">
      <header className="history-header">
        <ToolTitle tool="fishing" />
        <div className="actions"><button type="button" onClick={onBack}>Back to chat</button></div>
      </header>
      {failed && <p role="alert">Changes couldn’t be saved and will be lost when you leave this guide.</p>}
      <div ref={start} />
      <div className={styles.tools}>
        <label><Icon name="search" /><input type="search" aria-label="Search fish" placeholder="Search by fish or location"
          value={query} onChange={e => browse(filter, e.target.value)} /></label>
        <div role="group" aria-label="Fishing filters">
          {filters.map(option => (
            <button type="button" key={option} aria-pressed={option === filter}
              onClick={() => browse(option, query)}>
              {option === 'Favorites' && <PixelHeart />}{option}
            </button>
          ))}
        </div>
      </div>
      {now && (
        <section className={styles.panel} aria-label="Fishing conditions">
          <h2>Where and when are you fishing?</h2>
          <div className={styles.seasons} role="group" aria-label="Season">
            {seasons.map((season, i) => (
              <button type="button" key={season} aria-pressed={state.season === season} onClick={() => save({ season })}>
                <Icon name={icons[i]} />{season}
              </button>
            ))}
          </div>
          <div className={styles.fields}>
            <label>Day<select value={state.day} onChange={e => save({ day: Number(e.target.value) })}>
              {Array.from({ length: 28 }, (_, i) => <option key={i}>{i + 1}</option>)}
            </select></label>
            <label>Time<select value={state.hour} onChange={e => save({ hour: Number(e.target.value) })}>
              {times.map(hour => <option key={hour} value={hour}>{clock(hour)}</option>)}
            </select></label>
            <label>Weather<select value={state.weather} onChange={e => save({ weather: e.target.value })}>
              <option>Dry</option><option>Rain</option>
            </select></label>
            <label>Fishing level<select value={state.level} onChange={e => save({ level: Number(e.target.value) })}>
              {Array.from({ length: 11 }, (_, i) => <option key={i} value={i}>{i === 10 ? '10+' : i}</option>)}
            </select></label>
            <label>Location<select value={state.location} onChange={e => save({ location: e.target.value })}>
              {places.map(place => <option key={place}>{place}</option>)}
            </select></label>
          </div>
          <div className={styles.extras}>
            <details>
              <summary>Quest and fishing rules</summary>
              <label><input type="checkbox" checked={state.quest} onChange={e => save({ quest: e.target.checked })} />
                Extended Family quest active</label>
              <p>Change a condition to see matching rod catches. Use the local weather at your fishing spot.
                Choose Dry for sun, wind or snow. Winter rain in the valley needs a Rain Totem.</p>
              <p>Assumes access to the listed waters, a regular rod and no Magic Bait. Use your level after buffs.
                Locations are common fishing spots, with limited farm coverage. Island means Ginger Island.</p>
              <p>Season and day are shared with Gift Tracker. Prices exclude profession bonuses. Favorites and conditions save in this browser.</p>
            </details>
          </div>
        </section>
      )}
      <div className={styles.row}>
        <span role="status">{results.length} {results.length === 1 ? 'result' : 'results'} · {favorites.length} {favorites.length === 1 ? 'favorite' : 'favorites'}</span>
        {(query || filter !== 'All fish') && (
          <button type="button" onClick={() => browse('All fish', '')}>Show all</button>
        )}
      </div>
      {!results.length && <p>{query ? 'No matches here. Try another fish or location, or choose Show all.'
        : filter === 'Favorites' ? 'Select the heart beside a fish to add it here.'
        : 'No matches for these conditions. Try another time or location.'}</p>}
      {Object.entries(groups).map(([group, title]) => {
        const entries = results.filter(({ item }) => item.group === group);
        return entries.length > 0 && (
          <section key={group} className={styles.section}>
            <h2>{title} ({entries.length})</h2>
            <div className={styles.grid}>
              {entries.map(({ item, spot }) => (
                <FishCard key={item.id} item={item} spot={spot} location={now ? state.location : 'Anywhere'}
                  favorite={favorites.includes(item.name)}
                  onFavorite={() => toggleFavorite(item.name)} />
              ))}
            </div>
          </section>
        );
      })}
    </main>
  );
}
