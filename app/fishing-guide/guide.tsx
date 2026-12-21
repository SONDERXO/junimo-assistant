'use client';

import { useRef, useState } from 'react';
import { Icon } from '../icons';
import { FishCard } from './card';
import catalog from './fish.json';
import { clock, defaults, locations, matchingSpots, readGuide, seasons, times } from './rules';
import type { Guide } from './rules';
import styles from './guide.module.css';

const key = 'junimo.fishing.v1';
const places = locations(catalog);
const icons = ['sprout', 'sun', 'leaf', 'snow'] as const;
const groups = {
  Rod: 'Rod fish', Legendary: 'Legendary fish', 'Extended Family': 'Extended Family',
  'Night Market': 'Night Market', 'Crab pot': 'Crab pots', Other: 'Other catches',
};
const filters = ['All', 'Catchable now', 'Not caught', 'Favorites', 'Legendary', 'Special'] as const;
type Filter = typeof filters[number];

function loadGuide() {
  try { return readGuide(localStorage.getItem(key), catalog); }
  catch { return defaults; }
}

export function FishingGuide({ onBack }: { onBack: () => void }) {
  const [state, setState] = useState(loadGuide);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('All');
  const start = useRef<HTMLDivElement>(null);
  const { favorites, caught } = state;

  function save(change: Partial<Guide>) {
    const next = { ...state, ...change };
    setState(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  function conditions(change: Partial<Guide>) {
    save(change);
    setFilter('Catchable now');
  }

  function toggle(list: 'favorites' | 'caught', name: string) {
    const items = state[list];
    save({ [list]: items.includes(name) ? items.filter(value => value !== name) : [...items, name] });
  }

  function browse(next: Filter, search: string) {
    setFilter(next);
    setQuery(search);
    if (start.current && start.current.getBoundingClientRect().top < 0) start.current.scrollIntoView();
  }

  const results = catalog.filter(item => item.name.toLowerCase().includes(query.trim().toLowerCase()))
    .map(item => ({ item, matches: matchingSpots(item, state) }))
    .filter(({ item, matches }) => {
      switch (filter) {
        case 'Catchable now': return matches.length > 0;
        case 'Not caught': return !caught.includes(item.name);
        case 'Favorites': return favorites.includes(item.name);
        case 'Legendary': return ['Legendary', 'Extended Family'].includes(item.group);
        case 'Special': return ['Night Market', 'Crab pot', 'Other'].includes(item.group);
        default: return true;
      }
    });

  return (
    <main className={`planner-view ${styles.guide}`} aria-labelledby="fishing-title">
      <header className="history-header">
        <h1 id="fishing-title"><span className="junimo" aria-hidden="true" />Fishing Guide</h1>
        <div className="actions"><button type="button" onClick={onBack}>Back to chat</button></div>
      </header>
      <section className={styles.panel} aria-label="Fishing conditions">
        <div className={styles.row}>
          <h2><Icon name="fish" />My collection</h2>
          <strong>{caught.length} / {catalog.length} caught</strong>
          <progress aria-label="Guide collection" value={caught.length} max={catalog.length} />
        </div>
        <div className={styles.seasons} role="group" aria-label="Season">
          {seasons.map((season, i) => (
            <button type="button" key={season} aria-pressed={state.season === season} onClick={() => conditions({ season })}>
              <Icon name={icons[i]} />{season}
            </button>
          ))}
        </div>
        <div className={styles.fields}>
          <label>Day<select value={state.day} onChange={e => conditions({ day: Number(e.target.value) })}>
            {Array.from({ length: 28 }, (_, i) => <option key={i}>{i + 1}</option>)}
          </select></label>
          <label>Time<select value={state.hour} onChange={e => conditions({ hour: Number(e.target.value) })}>
            {times.map(hour => <option key={hour} value={hour}>{clock(hour)}</option>)}
          </select></label>
          <label>Weather<select value={state.weather} onChange={e => conditions({ weather: e.target.value })}>
            <option>Dry</option><option>Rain</option>
          </select></label>
          <label>Fishing level<select value={state.level} onChange={e => conditions({ level: Number(e.target.value) })}>
            {Array.from({ length: 11 }, (_, i) => <option key={i} value={i}>{i === 10 ? '10+' : i}</option>)}
          </select></label>
          <label>Location<select value={state.location} onChange={e => conditions({ location: e.target.value })}>
            {places.map(place => <option key={place}>{place}</option>)}
          </select></label>
        </div>
        <div className={styles.extras}>
          <label><input type="checkbox" checked={state.quest} onChange={e => conditions({ quest: e.target.checked })} />
            Extended Family quest active</label>
          <details>
            <summary>How conditions work</summary>
            <p>Change a condition to see matching rod catches. Use the local weather at your fishing spot.
              Choose Dry for sun, wind or snow. Winter rain in the valley needs a Rain Totem.</p>
            <p>Assumes access to the listed waters, a regular rod and no Magic Bait. Use your level after buffs.
              Locations are common fishing spots, with limited farm coverage. Island means Ginger Island.</p>
            <p>Prices exclude profession bonuses. This checklist covers base-game 1.6 fish and extra catches,
              including crab pots and quest fish. It saves in this browser.</p>
          </details>
        </div>
      </section>
      {failed && <p role="alert">Changes couldn’t be saved and will be lost when you leave this guide.</p>}
      <div ref={start} />
      <div className={styles.tools}>
        <label><Icon name="search" /><input type="search" aria-label="Search fish" placeholder="Search fish"
          value={query} onChange={e => browse(filter, e.target.value)} /></label>
        <div role="group" aria-label="Fishing filters">
          {filters.map(option => (
            <button type="button" key={option} aria-pressed={option === filter}
              onClick={() => browse(option, option === 'All' ? '' : query)}>{option}</button>
          ))}
        </div>
      </div>
      <div className={styles.row}>
        <span role="status">{results.length} {results.length === 1 ? 'result' : 'results'} · {favorites.length} starred</span>
        <button type="button" onClick={() => window.scrollTo(0, 0)}>Edit conditions ↑</button>
      </div>
      {!results.length && <p>{query ? 'No matches. Try a different name or select All.'
        : filter === 'Favorites' ? 'Star a catch to add it here.'
        : filter === 'Not caught' ? 'Your checklist is complete!'
        : 'No matches for these conditions. Try another time or location.'}</p>}
      {Object.entries(groups).map(([group, title]) => {
        const entries = results.filter(({ item }) => item.group === group);
        return entries.length > 0 && (
          <section key={group} className={styles.section}>
            <h2>{title} ({entries.length})</h2>
            <div className={styles.grid}>
              {entries.map(({ item, matches }) => (
                <FishCard key={item.id} item={item} matches={matches} location={state.location}
                  caught={caught.includes(item.name)} favorite={favorites.includes(item.name)}
                  toggle={list => toggle(list, item.name)} />
              ))}
            </div>
          </section>
        );
      })}
    </main>
  );
}
