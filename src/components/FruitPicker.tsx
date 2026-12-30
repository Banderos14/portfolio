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
const HINT_OUT = HINT_IN + 6600;

// The words come and go letter by letter, each a soft puff: they condense out of the air, and later evaporate upwards.
const letter = {
  hidden: { opacity: 0, y: 8, filter: 'blur(5px)' },
  shown: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
  gone: { opacity: 0, y: -12, filter: 'blur(6px)', transition: { duration: 0.65, ease: [0.4, 0, 0.6, 1] } },
} as const;

/**
 * The three fruits in the middle of the first screen: a click repaints the whole site in that fruit's colour.
 * What they are for is said under them for a few seconds when the site opens; then the words evaporate.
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
      <div className={styles.fruits} data-hint={hint}>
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
            <FruitIcon fruit={f.id} size={38} />
          </button>
        ))}
      </div>
      <AnimatePresence>
        {hint === 'on' && (
          <motion.span
            className={styles.hint}
            aria-hidden="true"
            initial="hidden"
            animate="shown"
            exit="gone"
            transition={{ staggerChildren: 0.022 }}
          >
            {[...t('hero.pick')].map((l, i) => (
              <motion.span key={i} className={styles.letter} variants={letter}>
                {l}
              </motion.span>
            ))}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
