import { useLayoutEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useT } from '@/i18n';
import styles from './LoadingBar.module.scss';

export type Load = 'going' | 'full';
/** How long the glass takes from wherever it is to its brim. */
export const FULL_MS = 700;

// Building the Wish page stops the page itself for whole tenths of a second, and a bar that is drawn by it would stop too, then jump. So the bar and
// the figure over it are set going once, and moved by the graphics card alone. This is the way they take: ms, and how full it is then. Quick here and
// slower there, as anything real is, it never stands still, and it never gets to the top by itself.
const WAY: Array<[ms: number, full: number]> = [
  [0, 0],
  [500, 8],
  [1100, 19],
  [1700, 26],
  [2300, 38],
  [3100, 47],
  [3900, 60],
  [5000, 69],
  [6200, 79],
  [8000, 86],
  [11000, 92],
  [16000, 96],
  [30000, 99],
];
const LONG = WAY[WAY.length - 1][0];
/** When it is this full. */
const whenAt = (full: number) => {
  const i = Math.max(1, WAY.findIndex(([, f]) => f >= full));
  const [[t0, f0], [t1, f1]] = [WAY[i - 1], WAY[i]];
  return t0 + ((t1 - t0) * (full - f0)) / (f1 - f0);
};
const fullAt = (ms: number) => {
  const i = WAY.findIndex(([t]) => t >= ms);
  if (i < 0) return WAY[WAY.length - 1][1];
  if (i === 0) return 0;
  const [[t0, f0], [t1, f1]] = [WAY[i - 1], WAY[i]];
  return f0 + ((f1 - f0) * (ms - t0)) / (t1 - t0);
};

const NUMBERS = Array.from({ length: 101 }, (_, n) => n);
// Ten in a row, eleven rows. (In one long column they were a picture too tall for Safari to keep whole: with the page busy, some never got painted.)
const ACROSS = 10;
const DOWN = Math.ceil(NUMBERS.length / ACROSS);
const row = (n: number) => `translate(${-(n % ACROSS) * (100 / ACROSS)}%, ${-Math.floor(n / ACROSS) * (100 / DOWN)}%)`;

/** Runs the glass and the figure from `from` to `to`; `when` says at which moment of `ms` it is how full. */
function run(glass: HTMLElement, figure: HTMLElement, from: number, to: number, ms: number, when: (full: number) => number) {
  const steps = NUMBERS.filter((n) => n > from && n <= to);
  const at = (n: number) => Math.min(1, when(n) / ms);
  const how: KeyframeAnimationOptions = { duration: ms, fill: 'both', easing: 'linear' };
  return [
    glass.animate([{ offset: 0, transform: `scaleX(${from / 100})` }, ...steps.map((n) => ({ offset: at(n), transform: `scaleX(${n / 100})` }))], how),
    // one number gives way to the next at once
    figure.animate([{ offset: 0, transform: row(Math.floor(from)) }, ...steps.flatMap((n, i) => [{ offset: at(n), transform: row(i ? steps[i - 1] : Math.floor(from)) }, { offset: at(n), transform: row(n) }])], how),
  ];
}

function Glass({ load }: { load: Load }) {
  const t = useT();
  const fill = useRef<HTMLDivElement>(null);
  const figure = useRef<HTMLSpanElement>(null);
  const going = useRef<Animation[]>([]);
  useLayoutEffect(() => {
    if (!fill.current || !figure.current) return;
    const before = going.current;
    if (load === 'going') going.current = run(fill.current, figure.current, 0, WAY[WAY.length - 1][1], LONG, whenAt);
    else {
      const from = fullAt(Number(before[0]?.currentTime ?? 0));
      // it gathers speed and comes to the brim softly
      going.current = run(fill.current, figure.current, from, 100, FULL_MS, (n) => {
        const u = (n - from) / (100 - from);
        return FULL_MS * (u < 0.5 ? Math.sqrt(u / 2) : 1 - Math.sqrt((1 - u) / 2));
      });
    }
    before.forEach((a) => a.cancel());
  }, [load]);
  return (
    <div className={styles.box}>
      <span className="label">
        {t('wish.loading')}
        <span className={styles.window} aria-hidden="true">
          <span ref={figure} className={styles.figures}>
            {NUMBERS.map((n) => (
              <span key={n}>{n}%</span>
            ))}
          </span>
        </span>
      </span>
      <div className={styles.track} role="progressbar" aria-label={t('wish.loading')}>
        <div ref={fill} className={styles.fill} />
      </div>
    </div>
  );
}

/** The wait for the Wish page, shown as a glass filling: it appears on the click and leaves under the juice. */
export function LoadingBar({ load }: { load: Load | null }) {
  return (
    <AnimatePresence>
      {load && (
        <motion.div className={styles.veil} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <Glass load={load} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
