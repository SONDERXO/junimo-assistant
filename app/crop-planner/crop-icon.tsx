import { Icon } from '../icons';
import styles from './planner.module.css';

export function CropIcon({ name, size }: { name?: string; size: number }) {
  if (!name) return <Icon name="sprout" />;
  const file = name.toLowerCase().replaceAll(' ', '-');
  return <img className={styles.cropIcon} src={`/crops/${file}.webp`} alt="" width={size} height={size} loading="lazy" />;
}
