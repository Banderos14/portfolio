import { useEffect, useRef, useState } from 'react';
import { useT } from '@/i18n';
import { onTold, press } from './gameKeys';
import styles from './ArrowKeys.module.scss';

const KEYS = [
  ['ArrowUp', 'keys.up', 0],
  ['ArrowLeft', 'keys.left', 270],
  ['ArrowDown', 'keys.down', 180],
  ['ArrowRight', 'keys.right', 90],
] as const;
// a quick tap is still seen
const LEAST_MS = 130;

/** The four arrows as they lie on a Mac's keyboard. They go down together with the real ones, and can be pressed themselves. */
export function ArrowKeys() {
  const t = useT();
  const [down, setDown] = useState<Record<string, boolean>>({});
  const since = useRef<Record<string, number>>({});
  const timers = useRef<Record<string, number>>({});
  useEffect(() => {
    const later = timers.current;
    const stop = onTold(({ key, down: now }) => {
      window.clearTimeout(later[key]);
      if (now) {
        since.current[key] = performance.now();
        setDown((d) => ({ ...d, [key]: true }));
      }
      // let go; also by itself, should nobody say so (the drawn keys, a lost focus)
      later[key] = window.setTimeout(() => setDown((d) => ({ ...d, [key]: false })), now ? 700 : Math.max(0, LEAST_MS - (performance.now() - (since.current[key] ?? 0))));
    });
    return () => {
      stop();
      Object.values(later).forEach((id) => window.clearTimeout(id));
    };
  }, []);
  return (
    <div className={styles.keys} role="group" aria-label={t('keys.title')}>
      {KEYS.map(([key, name, turn]) => (
        <button
          key={key}
          type="button"
          className={styles.key}
          data-key={key}
          data-down={down[key] || undefined}
          aria-label={t(name)}
          onClick={() => {
            press(key);
            // the press has told that it is down; this one comes up by itself
            timers.current[key] = window.setTimeout(() => setDown((d) => ({ ...d, [key]: false })), LEAST_MS);
          }}
        >
          <svg viewBox="0 0 12 12" aria-hidden="true" style={{ rotate: `${turn}deg` }}>
            <path d="M6 3.200 9.800 8.800H2.200z" fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" />
          </svg>
        </button>
      ))}
    </div>
  );
}
