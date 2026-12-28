import { useRef } from 'react';
import { motion, useScroll, useTransform, type MotionStyle, type MotionValue } from 'motion/react';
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
    { kind: 'pic', src: '/img/portrait-sm.webp', alt: 'Anton, cropped at the eyes', y: '24%', tall: true },
  ],
  [
    { kind: 'pic', src: '/img/art/wheat-hd.webp', alt: 'Ears of wheat in warm light', y: '30%' },
    { kind: 'word', text: 'PROBLEM' },
  ],
];

// how far into its row's scroll each next piece of that row starts
const STEP = 0.18;

function Piece({ item, index, p }: { item: Item; index: number; p: MotionValue<number> }) {
  const start = index * STEP;
  const opacity = useTransform(p, [start, start + 0.45], [0.12, 1]);
  const y = useTransform(p, [start, start + 0.45], [24, 0]);
  const reveal = useTransform(p, [start, start + 0.6], ['inset(0% 100% 0% 0% round 0.14em)', 'inset(0% 0% 0% 0% round 0.14em)']);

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
      <img src={asset(item.src)} alt={item.alt} draggable={false} loading="lazy" decoding="async" />
    </motion.span>
  );
}

/** The rows with the current language's words: each row keeps its photographs and on which side of the words they sit. */
function rowsFor(words: string[][] | null): Item[][] {
  if (!words) return ROWS;
  return ROWS.map((row, r) => {
    const pics = row.filter((item) => item.kind === 'pic');
    const text: Item[] = (words[r] ?? []).map((w) => ({ kind: 'word', text: w }));
    return row[0].kind === 'word' ? [...text, ...pics] : [...pics, ...text];
  });
}

/** One row builds itself as it comes up the screen, tied straight to the scroll. */
function Row({ items }: { items: Item[] }) {
  const ref = useRef<HTMLSpanElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start 84%', 'start 48%'] });
  return (
    <span ref={ref} className={styles.row}>
      {items.map((item, i) => (
        <Piece key={i} item={item} index={i} p={p} />
      ))}
    </span>
  );
}

/**
 * The bridge from dark to light. Nothing is held or pinned: the section moves with the page, and each row lights up and opens
 * its photograph once it is well up the screen, not at its very edge. The colour change belongs to WorkStage, which also holds the projects above.
 */
export function Manifesto() {
  const { manifesto } = useContent();
  const rows = rowsFor(manifesto);
  const sentence = rows.map((row) => row.filter((i) => i.kind === 'word').map((i) => (i.kind === 'word' ? i.text : '')).join(' ')).join(' ');
  return (
    <div id="manifesto" className={styles.wrap} aria-label={sentence}>
      <div className={styles.pad}>
        <p className={styles.text}>
          {rows.map((row, r) => (
            <Row key={r} items={row} />
          ))}
        </p>
      </div>
    </div>
  );
}
