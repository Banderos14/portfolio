import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { fruits } from '@/theme/fruits';
import { useFruit } from '@/theme/FruitContext';
import { useT } from '@/i18n';
import { FruitIcon } from './FruitIcon';
import { useReady } from './Ready';
import styles from './FruitPicker.module.scss';

// The hint comes once the first screen has settled, stays long enough to be read twice, and is gone for good.
const HINT_IN = 1300;
const HINT_OUT = HINT_IN + 4600;
const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * The three fruits in the middle of the first screen: a click repaints the whole site in that fruit's colour.
 * What they are for is said under them for a few seconds when the site opens; then the words slip up behind the fruits.
 */
export function FruitPicker() {
  const { fruit, setFruit } = useFruit();
  const { ready } = useReady();
  const t = useT();
  const [hint, setHint] = useState<'before' | 'on' | 'done'>('before');

  useEffect(() => {
    if (!ready) return;
    const on = window.setTimeout(() => setHint((h) => (h === 'before' ? 'on' : h)), HINT_IN);
    const off = window.setTimeout(() => setHint('done'), HINT_OUT);
    return () => {
      window.clearTimeout(on);
      window.clearTimeout(off);
    };
  }, [ready]);

  return (
    <div className={styles.picker} role="group" aria-label={t('nav.fruit')}>
      <div className={styles.fruits} data-hint={hint === 'on' || undefined}>
        {fruits.map((f) => (
          <button
            key={f.id}
            type="button"
            className={styles.fruit}
            aria-pressed={f.id === fruit}
            aria-label={t(`fruit.${f.id}`)}
            title={t(`fruit.${f.id}`)}
            onClick={() => {
              setFruit(f.id);
              setHint('done');
            }}
          >
            <FruitIcon fruit={f.id} size={44} />
          </button>
        ))}
      </div>
      <AnimatePresence>
        {hint === 'on' && (
          <motion.span
            className={styles.hint}
            aria-hidden="true"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } }}
            exit={{ opacity: [1, 1, 0], y: -44, scale: 0.9, transition: { duration: 0.75, ease: [0.5, 0, 0.75, 0], opacity: { duration: 0.75, times: [0, 0.45, 0.95], ease: 'linear' } } }}
          >
            {t('hero.pick')}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
