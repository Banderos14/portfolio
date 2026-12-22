import { useMemo } from 'react';
import { motion, motionValue, useTransform, type MotionValue } from 'motion/react';
import type { FruitId } from '@/theme/fruits';
import { BlockPattern, DropGlyph, FingerMark } from './FruitDrops';
import styles from './Streams.module.scss';

const WIDE = 12;
const RILLS = 11;
const COLS = WIDE + RILLS;
export const HIDDEN = 108;
export const EASE_IN: [number, number, number, number] = [0.55, 0.05, 0.25, 1];
export const EASE_OUT: [number, number, number, number] = [0.6, 0, 0.3, 1];

/** A fixed pseudo-random number per stream, so the pour looks natural but is the same every time. */
export const rnd = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** The first streams are broad sheets that tile the screen; the rest are thin rills that run ahead like drops on glass. */
export const isRill = (i: number) => i >= WIDE;

const LAYOUT = (() => {
  const raw = Array.from({ length: WIDE }, (_, i) => 0.55 + rnd(i, 7));
  const total = raw.reduce((a, b) => a + b, 0);
  let at = 0;
  return Array.from({ length: COLS }, (_, i) => {
    if (i < WIDE) {
      const w = (raw[i] / total) * 100;
      const box = { left: at - 0.4, width: w + 0.8 };
      at += w;
      return box;
    }
    return { left: 1 + rnd(i, 8) * 96, width: 1.1 + rnd(i, 9) * 1.7 };
  });
})();

/** One motion value per stream: -HIDDEN is above the screen, 0 is covering it, +HIDDEN is below it. */
export const useStreamValues = () => useMemo(() => Array.from({ length: COLS }, () => motionValue(-HIDDEN)), []);

function Column({ i, mv, fruit }: { i: number; mv: MotionValue<number>; fruit: FruitId }) {
  const y = useTransform(mv, (v) => `${v}%`);
  const { left, width } = LAYOUT[i];
  if (isRill(i)) return <motion.div className={styles.rill} style={{ left: `${left}%`, width: `${width}%`, y }} />;
  return (
    <motion.div className={styles.col} style={{ left: `${left}%`, width: `${width}%`, y }}>
      <div className={styles.inner} style={{ left: `${-left}vw` }}>
        <BlockPattern fruit={fruit} />
      </div>
      <svg className={styles.tip} viewBox="-24 -24 48 48" aria-hidden="true">
        {i % 3 === 0 ? <DropGlyph fruit={fruit} cx={0} cy={0} r={18} /> : <FingerMark fruit={fruit} x={0} y={0} w={44} />}
      </svg>
    </motion.div>
  );
}

/** The fruit's juice, running down the screen in sheets and thin rills of different length that end in round bulbs. */
export function Streams({ values, fruit, z }: { values: Array<MotionValue<number>>; fruit: FruitId; z: number }) {
  return (
    <div className={styles.stage} style={{ zIndex: z }} aria-hidden="true">
      {values.map((mv, i) => (
        <Column key={i} i={i} mv={mv} fruit={fruit} />
      ))}
    </div>
  );
}
