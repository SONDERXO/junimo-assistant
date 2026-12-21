import { clock, market } from './rules';
import type { Catch, Spot } from './rules';
import styles from './guide.module.css';

const qualities = ['Normal', 'Silver', 'Gold', 'Iridium'];

function when(spot: Spot) {
  if (spot.days) return `${spot.event} · ${spot.seasons[0]} ${spot.days[0]}–${spot.days.at(-1)}`;
  return spot.seasons.length === 4 ? 'All seasons' : spot.seasons.join(', ');
}

function hours(spot: Spot) {
  return spot.hours.map(([start, end]) => start === 6 && end === 26 ? 'Any time'
    : clock(start) + '–' + clock(end)).join(' or ');
}

function weather(spot: Spot) {
  if (spot.weather === 'Any') return 'Any weather';
  return spot.weather === 'Dry' ? 'Dry weather' : 'Rain';
}

type CardProps = {
  item: Catch;
  matches: Spot[];
  location: string;
  caught: boolean;
  favorite: boolean;
  toggle: (key: 'caught' | 'favorites') => void;
};

export function FishCard({ item, matches, location, caught, favorite, toggle }: CardProps) {
  const { name, group, spots, prices } = item;
  const pot = group === 'Crab pot';
  const spot = matches[0] ?? spots[0];
  const selected = spot.locations.includes(location) ? [location] : spot.locations;
  const alternate = spots.length > 1 || selected.length < spot.locations.length;
  return (
    <article className={styles.card} aria-label={name}>
      <div className={styles.row}>
        <span className={styles.sprite}>
          <img width="48" height="48" loading="lazy" src={`/fish/${item.id}.webp`} alt="" />
        </span>
        <div>
          <h3>{name}</h3>
          <span>{prices[0].toLocaleString('en-US')}g base price</span>
        </div>
        <button type="button" className={styles.star} aria-pressed={favorite} aria-label={`Favorite ${name}`}
          onClick={() => toggle('favorites')}>{favorite ? '★' : '☆'}</button>
      </div>
      <div className={styles.spot}>
        <strong>{selected.join(' · ')}{alternate && ' + more'}</strong>
        <span>{when(spot)} · {weather(spot)}</span>
        <span>{pot ? 'Crab pot · Check tomorrow' : hours(spot)}</span>
      </div>
      <div className={styles.row}>
        <label>
          <input type="checkbox" aria-label={`Caught ${name}`} checked={caught} onChange={() => toggle('caught')} />
          Caught
        </label>
        {matches.length > 0 && <strong className={styles.available}>Catchable now</strong>}
        {item.level > 0 && <span>Level {item.level}+</span>}
      </div>
      <details>
        <summary>Details</summary>
        {group === 'Legendary' && <p>One catch per player in each save.</p>}
        {group === 'Extended Family' && <p>Requires the Extended Family quest. Repeat catches are possible during the quest.</p>}
        {item.note && <p>{item.note}</p>}
        {alternate && spots.map(option => (
          <p key={option.locations.join(',')}>
            <strong>{option.locations.join(' · ')}</strong><br />
            {when(option)} · {weather(option)} · {hours(option)}
          </p>
        ))}
        {spots.some(option => option.weather === 'Rain' && option.seasons.includes('Winter')) &&
          <p>Winter rain requires a Rain Totem.</p>}
        {spots.some(option => option.locations.includes(market)) &&
          <p>Board the Night Market submarine from 5 PM to 11 PM. Allow about 30 minutes to descend.</p>}
        {item.difficulty && <p><strong>Difficulty and movement</strong> {item.difficulty}</p>}
        <h4>Sale prices by quality</h4>
        <dl>{prices.map((price, i) => (
          <div key={qualities[i]}><dt>{qualities[i]}</dt><dd>{price.toLocaleString('en-US')}g</dd></div>
        ))}</dl>
        <h4>Bundle uses</h4>
        <p>{item.bundles.join(' · ') || 'No specific bundle requirement.'}</p>
      </details>
    </article>
  );
}
