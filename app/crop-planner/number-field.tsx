import { useState } from 'react';
import type { ComponentProps } from 'react';
import { Icon } from '../icons';
import styles from './planner.module.css';

type NumberFieldProps = Omit<ComponentProps<'input'>, 'type' | 'step' | 'value' | 'defaultValue' | 'onChange' | 'min' | 'max'> & {
  label: string;
  min: number;
  max: number;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
};

export function NumberField({ label, min, max, value, defaultValue = '', onValueChange, ...input }: NumberFieldProps) {
  const [draft, setDraft] = useState(defaultValue);
  const current = value ?? draft;
  const number = Number(current);

  function update(next: string) {
    if (value === undefined) setDraft(next);
    onValueChange?.(next);
  }

  function step(direction: 1 | -1) {
    const next = current === '' ? min : direction === 1 ? Math.floor(number) + 1 : Math.ceil(number) - 1;
    update(String(Math.min(max, Math.max(min, next))));
  }

  return (
    <span className={styles.numberField}>
      <input {...input} type="number" inputMode="numeric" step="1" min={min} max={max} value={current}
        onChange={(event) => update(event.target.value)} />
      <span className={styles.steppers}>
        <button type="button" aria-label={`Increase ${label}`} disabled={current !== '' && number >= max}
          onClick={() => step(1)}><Icon name="chevron" /></button>
        <button type="button" aria-label={`Decrease ${label}`} disabled={current === '' || number <= min}
          onClick={() => step(-1)}><Icon name="chevron" /></button>
      </span>
    </span>
  );
}
