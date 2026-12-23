'use client';

import { useRef, useState } from 'react';
import { Icon } from '../icons';
import { loadFarmDate, saveFarmDate } from '../farm-date';
import { birthdays, progress, readTracker, seasons } from './calendar';
import { featuredGifts, giftMatches, searchVillagers } from './featured';
import { Preferences } from './preferences';
import villagers from './villagers.json';
import { ToolTitle } from '../tool-title';
import { FavoriteButton, PixelHeart } from '../favorite-button';
import { useOtherTabs } from '../use-other-tabs';
import styles from './tracker.module.css';

const storageKey = 'junimo.gifts.v1';

const filters = ['All', 'Favorites', 'Birthdays', 'Gifts remaining'] as const;
const seasonIcons: Record<string, 'sprout' | 'sun' | 'leaf' | 'snow'> = { Spring: 'sprout', Summer: 'sun', Fall: 'leaf', Winter: 'snow' };

function toggle(values: string[], value: string) {
  return values.includes(value) ? values.filter(item => item !== value) : [...values, value];
}

function loadTracker() {
  try { return { ...readTracker(localStorage.getItem(storageKey)), ...loadFarmDate() }; }
  catch { return readTracker(null); }
}

export function GiftTracker({ onBack }: { onBack: () => void }) {
  // The workspace mounts this view on navigation.
  const [tracker, setTracker] = useState(loadTracker);
  useOtherTabs(() => setTracker(loadTracker()));
  const [saveFailed, setSaveFailed] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<typeof filters[number]>('All');
  const directory = useRef<HTMLDivElement>(null);
  const { year, season, day, checks, favorites } = tracker;
  const calendar = birthdays(villagers, season, day, year);
  const people = filter === 'Birthdays' ? calendar : villagers;
  const matches = searchVillagers(people, search).filter(person => {
    if (filter === 'Favorites' && !favorites.includes(person.name)) return false;
    if (filter === 'Gifts remaining' && !progress(person, tracker).remaining) return false;
    return true;
  });

  function browse(next: typeof filter, query: string) {
    setFilter(next);
    setSearch(query);
    const start = directory.current;
    if (start && start.getBoundingClientRect().top < 0) start.scrollIntoView();
  }

  function update(change: Partial<typeof tracker>) {
    const next = { ...tracker, ...change };
    setTracker(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      if (change.year || change.season || change.day) saveFarmDate(next);
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  }

  return (
    <main className={`planner-view ${styles.tracker}`} aria-labelledby="gift-title">
      <header className="history-header">
        <ToolTitle tool="gift" />
        <div className="actions"><button type="button" onClick={onBack}>Back to chat</button></div>
      </header>
      {saveFailed && <p role="alert">This browser couldn’t save your changes. They’ll be lost when you leave Gift Tracker.</p>}
      <section className={styles.panel} aria-label="In-game calendar">
        <div className={styles.date} data-season={season}>
          <h2><Icon name={seasonIcons[season]} />In-game date</h2>
          <div className={styles.year}>
            <button type="button" aria-label="Previous year" disabled={year === 1} onClick={() => update({ year: year - 1 })}>−</button>
            Year {year}
            <button type="button" aria-label="Next year" onClick={() => update({ year: year + 1 })}>+</button>
          </div>
          <select aria-label="Season" value={season} onChange={event => update({ season: event.target.value })}>
            {seasons.map(label => <option key={label}>{label}</option>)}
          </select>
          <select aria-label="Day" value={day} onChange={event => update({ day: Number(event.target.value) })}>
            {Array.from({ length: 28 }, (_, i) => <option key={i} value={i + 1}>Day {i + 1}</option>)}
          </select>
        </div>
        <h2>Upcoming birthdays</h2>
        <div className={styles.birthdays}>
          {calendar.slice(0, 3).map(person => (
            <button type="button" key={person.name} data-today={person.days === 0}
              onClick={() => browse('All', person.name)}>
              <img src={`/gifts/${person.name}.webp`} width="48" height="48" alt="" />
              <span><strong>{person.name}</strong>{person.season} {person.day}</span>
              <small>{person.days === 0 ? 'Today!' : person.days === 1 ? 'Tomorrow' : `In ${person.days} days`}</small>
            </button>
          ))}
        </div>
      </section>
      <div ref={directory} />
      <div className={styles.tools}>
        <label><Icon name="search" /><input type="search" aria-label="Search villagers or gifts" placeholder="Search villagers or gifts"
          value={search} onChange={event => browse(filter, event.target.value)} /></label>
        <div role="group" aria-label="Villager filters">
          {filters.map(option => (
            <button type="button" key={option} aria-pressed={filter === option} onClick={() => browse(option, search)}>
              {option === 'Favorites' && <PixelHeart />}{option}{option === 'Favorites' && ` (${favorites.length})`}
            </button>
          ))}
        </div>
      </div>
      <div className={styles.heading}>
        <h2 aria-live="polite">{filter === 'All' ? 'Villagers' : filter} ({matches.length})</h2>
        {(search || filter !== 'All') && <button type="button" onClick={() => browse('All', '')}>Show all</button>}
      </div>
      <details className={styles.rules}>
        <summary>Two gifts per week · Resets Sunday</summary>
        <p>Mark one box per regular gift, up to one per day. You can still give a birthday gift after both boxes are full.
          Stardrop Tea doesn’t use a box. Spouses can receive a daily gift beyond this weekly checklist.</p>
        <p>Change the in-game date above to switch weeks. Fishing Guide uses the same date, and Crop Planner opens on it. Your checks and favorites stay in this browser.
          Gift preferences cover the base game in version 1.6.</p>
      </details>
      {!matches.length && <p role="status">{filter === 'Favorites' && !favorites.length
        ? 'Select the heart beside a villager to add them here.' : search ? 'No matches.' : 'All weekly gifts are checked off.'}</p>}
      {search.trim() && !villagers.some(({ name }) => name.toLowerCase() === search.trim().toLowerCase()) &&
        <p>Searches named gifts only. Check Gift preferences for shared gifts and categories like All Fruit.</p>}
      <div className={styles.grid}>
        {matches.map(person => {
          const { name } = person;
          const favorite = favorites.includes(name);
          const featured = featuredGifts(person);
          const { loves, likes } = giftMatches(person, search);
          const otherLoves = loves.filter(gift => !featured.some(({ name }) => name === gift));
          const { unavailable, today, prefix, bonus, given } = progress(person, tracker);
          return (
            <article className={styles.card} key={name} data-today={today}>
              <div className={styles.heading}>
                <img src={`/gifts/${name}.webp`}
                  width="64" height="64" loading="lazy" alt="" />
                <div>
                  <h2>{name}</h2>
                  <span><Icon name={seasonIcons[person.season]} />
                    {today ? 'Birthday today!' : person.season + ' ' + person.day}
                  </span>
                </div>
                <FavoriteButton name={name} favorite={favorite} onToggle={() => update({ favorites: toggle(favorites, name) })} />
              </div>
              <div className={styles.loves}>
                <strong>Loves</strong>
                {featured.map(gift => (
                  <span key={gift.name}><img src={`/gifts/${gift.icon}.webp`} width="26" height="26" loading="lazy" alt="" />{gift.name}</span>
                ))}
              </div>
              {otherLoves.length > 0 && <p><strong>Also loves</strong> {otherLoves.join(' · ')}</p>}
              {likes.length > 0 && <p><strong>Likes</strong> {likes.join(' · ')}</p>}
              {unavailable ? <p>Available from Year 2</p> : <div className={styles.boxes}>
                <strong data-complete={given === 2}>{given}/2 this week</strong>
                {(bonus ? [1, 2, 3] : [1, 2]).map(slot => {
                  const label = slot === 3 ? 'Birthday' : 'Gift ' + slot;
                  return (
                    <label key={slot}>
                      <input type="checkbox" aria-label={name + ' ' + label} checked={checks.includes(prefix + slot)}
                        onChange={() => update({ checks: toggle(checks, prefix + slot) })} />
                      {label}
                    </label>
                  );
                })}
              </div>}
              <Preferences person={person} />
            </article>
          );
        })}
      </div>
    </main>
  );
}
