'use client';

import { useState } from 'react';
import { Icon } from '../icons';
import { birthdays, readTracker, seasons, week } from './calendar';
import { Preferences } from './preferences';
import villagers from './villagers.json';
import styles from './tracker.module.css';

const storageKey = 'junimo.gifts.v1';

function toggle(values: string[], value: string) {
  return values.includes(value) ? values.filter(item => item !== value) : [...values, value];
}

export function GiftTracker({ onBack }: { onBack: () => void }) {
  // The workspace mounts this view on navigation.
  const [tracker, setTracker] = useState(() => {
    try { return readTracker(localStorage.getItem(storageKey)); }
    catch { return readTracker(null); }
  });
  const [saveFailed, setSaveFailed] = useState(false);
  const [search, setSearch] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const { year, season, day, checks, favorites } = tracker;
  const currentWeek = week(year, season, day);
  const upcoming = birthdays(villagers, season, day, year).slice(0, 3);
  const matches = villagers.filter(({ name }) =>
    (!onlyFavorites || favorites.includes(name)) && name.toLowerCase().includes(search.trim().toLowerCase()));

  function update(change: Partial<typeof tracker>) {
    const next = { ...tracker, ...change };
    setTracker(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  }

  return (
    <main className={`planner-view ${styles.tracker}`} aria-labelledby="gift-title">
      <header className="history-header">
        <h1 id="gift-title"><span className="junimo" aria-hidden="true" />Gift Tracker</h1>
        <div className="actions"><button type="button" onClick={onBack}>Back to chat</button></div>
      </header>
      {saveFailed && <p role="alert">This browser couldn’t save your changes. They’ll be lost when you leave Gift Tracker.</p>}
      <section className={styles.panel} aria-label="In-game calendar">
        <div className={styles.date}>
          <h2><Icon name="calendar" />In-game date</h2>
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
          {upcoming.map(person => (
            <button type="button" key={person.name} onClick={() => {
              setSearch(person.name);
              setOnlyFavorites(false);
            }}>
              <strong>{person.name}</strong>
              {person.season} {person.day}
              <span>{person.days === 0 ? 'Today!' : person.days === 1 ? 'Tomorrow' : `In ${person.days} days`}</span>
            </button>
          ))}
        </div>
      </section>
      <div className={styles.tools}>
        <label><Icon name="search" /><input type="search" aria-label="Search villagers" placeholder="Search villagers"
          value={search} onChange={event => setSearch(event.target.value)} /></label>
        <button type="button" aria-pressed={onlyFavorites} onClick={() => setOnlyFavorites(!onlyFavorites)}>
          ★ Favorites ({favorites.length})
        </button>
      </div>
      <div className={styles.heading}>
        <h2>{onlyFavorites ? 'Favorites' : 'Villagers'} ({matches.length})</h2>
        {(search || onlyFavorites) && <button type="button" onClick={() => {
          setSearch('');
          setOnlyFavorites(false);
        }}>Show all</button>}
      </div>
      <details className={styles.rules}>
        <summary>Two gifts per week · Resets Sunday</summary>
        <p>Mark one box per regular gift, up to one per day. You can still give a birthday gift after both boxes are full.
          Stardrop Tea doesn’t use a box. Spouses can receive a daily gift beyond this weekly checklist.</p>
        <p>Change the in-game date above to switch weeks. Your checks and favorites stay in this browser.
          Gift preferences cover the base game in version 1.6.</p>
      </details>
      {!matches.length && <p role="status">{onlyFavorites && !favorites.length
        ? 'Star a villager to add them to your favorites.' : 'No villagers match your search.'}</p>}
      <div className={styles.grid}>
        {matches.map(person => {
          const { name } = person;
          const favorite = favorites.includes(name);
          const unavailable = name === 'Kent' && year === 1;
          const today = !unavailable && person.season === season && person.day === day;
          const prefix = currentWeek + '-' + name + '-';
          const bonus = checks.includes(prefix + '3') ||
            (today && checks.includes(prefix + '1') && checks.includes(prefix + '2'));
          return (
            <article className={styles.card} key={name}>
              <div className={styles.heading}>
                <h2>{name}</h2>
                <span>{today ? 'Birthday today!' : person.season + ' ' + person.day}</span>
                <button type="button" aria-label={`Favorite ${name}`} aria-pressed={favorite}
                  onClick={() => update({ favorites: toggle(favorites, name) })}>{favorite ? '★' : '☆'}</button>
              </div>
              <p><strong>Loves</strong> {person.Love.slice(1, 3).join(' · ')}</p>
              {unavailable ? <p>Available from Year 2</p> : <div className={styles.boxes}>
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
