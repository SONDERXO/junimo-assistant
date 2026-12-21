import styles from './tool-title.module.css';

const titles = {
  planner: 'Crop Planner',
  gift: 'Gift Tracker',
  fishing: 'Fishing Guide',
};

export function ToolTitle({ tool }: { tool: keyof typeof titles }) {
  return (
    <h1 id={`${tool}-title`} className={styles.title}>
      <span aria-hidden="true" style={{ backgroundImage: `url(/tool-titles/${tool}.svg)` }} />
      {titles[tool]}
    </h1>
  );
}
