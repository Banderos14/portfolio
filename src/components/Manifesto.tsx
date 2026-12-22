import { useRef, useState } from 'react';
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionStyle, type MotionValue } from 'motion/react';
import { asset } from '@/data/projects';
import { useContent } from '@/i18n/content';
import styles from './Manifesto.module.scss';

type Item = { kind: 'word'; text: string } | { kind: 'pic'; src: string; alt: string; y?: string; zoom?: number; tall?: boolean };

// Each photo has two knobs, also live in the browser's Inspector on its <span class="pic">:
//   --pic-y     which part of the photo is shown (0% = its top, 100% = its bottom); the photo slides up/down inside its frame
//   --pic-zoom  1 = fills the frame, 1.2 = 20% closer
// Four rows, like a sentence typeset around photographs. A photo takes whatever width is left in its row.
const ROWS: Item[][] = [
  [
    { kind: 'word', text: 'CODE' },
    { kind: 'word', text: 'IS' },
    { kind: 'pic', src: '/img/art/books.webp', alt: 'Open books laid out together', y: '38%' },
  ],
  [
    { kind: 'pic', src: '/img/art/sky-hd.webp', alt: 'Blue sky with white clouds', y: '70%' },
    { kind: 'word', text: 'A' },
    { kind: 'word', text: 'DECISION' },
  ],
  [
    { kind: 'word', text: 'ABOUT' },
    { kind: 'word', text: 'A' },
    { kind: 'word', text: 'PRODUCT' },
    { kind: 'pic', src: '/img/portrait.webp', alt: 'Anton, cropped at the eyes', y: '24%', tall: true },
  ],
  [
    { kind: 'pic', src: '/img/art/wheat-hd.webp', alt: 'Ears of wheat in warm light', y: '30%' },
    { kind: 'word', text: 'PROBLEM' },
  ],
];

const STEP = 0.05;

function Piece({ item, index, p }: { item: Item; index: number; p: MotionValue<number> }) {
  const start = 0.04 + index * STEP;
  const opacity = useTransform(p, [start, start + 0.08], [0.12, 1]);
  const y = useTransform(p, [start, start + 0.08], [24, 0]);
  const reveal = useTransform(p, [start, start + 0.12], ['inset(0% 100% 0% 0% round 0.14em)', 'inset(0% 0% 0% 0% round 0.14em)']);

  if (item.kind === 'word') {
    return (
      <motion.span className={styles.word} style={{ opacity, y }}>
        {item.text}
      </motion.span>
    );
  }
  return (
    <motion.span
      className={`${styles.pic} ${item.tall ? styles.tall : ''}`}
      style={{ clipPath: reveal, WebkitClipPath: reveal, '--pic-y': item.y ?? '50%', '--pic-zoom': item.zoom ?? 1 } as MotionStyle}
    >
      <img src={asset(item.src)} alt={item.alt} draggable={false} />
    </motion.span>
  );
}

/**
 * The bridge from dark to light. The section scrolls like any other, nothing is pinned. Two things happen, each in its own way:
 * the words light up one by one and the photographs open to the edge of their row as the page scrolls, while the colour change is
 * a timed fade (0.9 s, like the one before "Ask your AI"): as soon as "A DECISION" is in full view the dark turns to white by
 * itself, together with the projects section above it (which watches the same threshold), and back when scrolled up past it.
 */
/** The rows with the current language's words: each row keeps its photographs and on which side of the words they sit. */
function rowsFor(words: string[][] | null): Item[][] {
  if (!words) return ROWS;
  return ROWS.map((row, r) => {
    const pics = row.filter((item) => item.kind === 'pic');
    const text: Item[] = (words[r] ?? []).map((w) => ({ kind: 'word', text: w }));
    return row[0].kind === 'word' ? [...text, ...pics] : [...pics, ...text];
  });
}

export function Manifesto() {
  const { manifesto } = useContent();
  const rows = rowsFor(manifesto);
  const sentence = rows.map((row) => row.filter((i) => i.kind === 'word').map((i) => (i.kind === 'word' ? i.text : '')).join(' ')).join(' ');
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start 65%', 'end 70%'] });
  const [light, setLight] = useState(() => p.get() > 0);
  useMotionValueEvent(p, 'change', (v) => setLight(v > 0));

  let counter = 0;
  return (
    <div ref={ref} id="manifesto" className={styles.wrap} data-tone={light ? 'paper' : 'dark'} aria-label={sentence}>
      <div className={styles.pad}>
        <p className={styles.text}>
          {rows.map((row, r) => (
            <span key={r} className={styles.row}>
              {row.map((item) => {
                const i = counter++;
                return <Piece key={i} item={item} index={i} p={p} />;
              })}
            </span>
          ))}
        </p>
      </div>
    </div>
  );
}
