import { useEffect, useMemo, useRef, type CSSProperties } from 'react';
import { motion, useScroll, useTransform, type MotionStyle, type MotionValue } from 'motion/react';
import { asset } from '@/data/projects';
import { useContent } from '@/i18n/content';
import { wantsCalm } from './calm';
import { useTouch } from './screens';
import styles from './Manifesto.module.scss';

type Item = { kind: 'word'; text: string } | { kind: 'pic'; src: string; alt: string; y?: string; zoom?: number };

// Each photo has two knobs, also live in the browser's Inspector on its <span class="pic">:
//   --pic-y     which part of the photo is shown (0% = its top, 100% = its bottom); the photo slides up/down inside its frame
//   --pic-zoom  1 = fills the frame, 1.2 = 20% closer
// The photographs are wide ones, 3840 across, each in three widths (<src>-1280.webp and so on): the longest row still shows a good part of their height.
// Four rows, like a sentence typeset around photographs. A photo takes whatever width is left in its row.
const ROWS: Item[][] = [
  [
    { kind: 'word', text: 'CODE' },
    { kind: 'word', text: 'IS' },
    { kind: 'pic', src: '/img/art/books', alt: 'Open books laid out together', y: '50%' },
  ],
  [
    { kind: 'pic', src: '/img/art/sky', alt: 'Blue sky with white clouds', y: '62%' },
    { kind: 'word', text: 'A' },
    { kind: 'word', text: 'DECISION' },
  ],
  [
    { kind: 'word', text: 'ABOUT' },
    { kind: 'word', text: 'A' },
    { kind: 'word', text: 'PRODUCT' },
    { kind: 'pic', src: '/img/art/autumn', alt: 'Anton as a small boy, one hand on a birch, autumn leaves behind him', y: '50%' },
  ],
  [
    { kind: 'pic', src: '/img/art/wheat', alt: 'Ears of wheat in warm light', y: '40%' },
    { kind: 'word', text: 'PROBLEM' },
  ],
];

// How far into its row's scroll each next piece of that row starts, and how long a photograph takes to open. The last piece of the
// longest row still has all of its time: whatever the number of words, every photograph ends at the end of its row.
const STEP = 0.18;
const OPENS = 0.6;
const WIDTHS = [1280, 2560, 3840];

function Piece({ item, index, last, p }: { item: Item; index: number; last: number; p: MotionValue<number> }) {
  const start = index * Math.min(STEP, (1 - OPENS) / Math.max(1, last));
  const opacity = useTransform(p, [start, start + 0.45], [0.12, 1]);
  const y = useTransform(p, [start, start + 0.45], [24, 0]);
  const reveal = useTransform(p, [start, start + OPENS], ['inset(0% 100% 0% 0% round 0.14em)', 'inset(0% 0% 0% 0% round 0.14em)']);

  if (item.kind === 'word') {
    return (
      <motion.span className={styles.word} style={{ opacity, y }}>
        {item.text}
      </motion.span>
    );
  }
  return (
    <motion.span
      className={styles.pic}
      style={{ clipPath: reveal, WebkitClipPath: reveal, '--pic-y': item.y ?? '50%', '--pic-zoom': item.zoom ?? 1 } as MotionStyle}
    >
      <img
        src={asset(`${item.src}-2560.webp`)}
        srcSet={WIDTHS.map((w) => `${asset(`${item.src}-${w}.webp`)} ${w}w`).join(', ')}
        sizes="(max-width: 810px) 100vw, 72vw"
        alt={item.alt}
        draggable={false}
        loading="lazy"
        decoding="async"
      />
    </motion.span>
  );
}

// Under a finger: the whole sentence comes in order, letter after letter, with the page, and goes back the same way.
const FROM = 0.9; // of the window: where the first row stands as its first letter begins
const TO = 0.5; // and the last row, as the last one is done
const PICTURE = 5; // a photograph takes as long to open as so many letters
const SPREAD = 6; // so many letters are on their way at once
const DIM = 0.12;
const FOLLOWS = 70; // ms in which it comes up with the finger

function TouchText({ rows }: { rows: Item[][] }) {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let sum = 0;
    const pieces = [...el.querySelectorAll<HTMLElement>('[data-piece]')].map((node) => {
      const long = node.dataset.piece === 'pic' ? PICTURE : 1;
      const from = sum;
      sum += long;
      const slide = node.dataset.piece === 'pic' ? (node.firstElementChild as HTMLElement) : null;
      return { node, slide, still: slide?.firstElementChild as HTMLElement | null, from, long: long + SPREAD, shown: -1 };
    });
    const paint = (at: number) => {
      const head = at * (sum + SPREAD);
      for (const p of pieces) {
        const u = Math.min(Math.max((head - p.from) / p.long, 0), 1);
        if (u === p.shown) continue;
        p.shown = u;
        if (!p.slide || !p.still) {
          p.node.style.opacity = String(DIM + (1 - DIM) * u);
          continue;
        }
        // the frame comes in from the left while the photograph in it stands still, which looks like opening
        const away = 101 * (1 - u * u * (3 - 2 * u));
        p.slide.style.transform = `translateX(${-away}%)`;
        p.still.style.transform = `translateX(${away}%)`;
      }
    };
    if (wantsCalm()) return paint(1);
    // where the block lies in the page is asked once, and again only when the page has changed its height: asked in every frame, it would hold the scroll up
    let top = 0;
    let way = 1;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      top = r.top + window.scrollY - vh * FROM;
      way = r.height + vh * (FROM - TO);
    };
    const want = () => Math.min(Math.max((window.scrollY - top) / way, 0), 1);
    let at = 0;
    let raf = 0;
    let last = 0;
    const follow = (now: number) => {
      const dt = Math.min(now - last, 34);
      last = now;
      const left = want() - at;
      const done = Math.abs(left) < 0.0008;
      at = done ? want() : at + left * (1 - Math.exp(-dt / FOLLOWS));
      paint(at);
      raf = done ? 0 : requestAnimationFrame(follow);
    };
    const go = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(follow);
    };
    const fit = () => {
      measure();
      go();
    };
    measure();
    paint((at = want()));
    // it listens only while it is near
    const io = new IntersectionObserver(([e]) => {
      window.removeEventListener('scroll', go);
      measure();
      if (e.isIntersecting) window.addEventListener('scroll', go, { passive: true });
      go();
    }, { rootMargin: '30% 0px' });
    io.observe(el);
    const ro = new ResizeObserver(fit);
    ro.observe(document.body);
    return () => {
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('scroll', go);
      cancelAnimationFrame(raf);
    };
  }, [rows]);
  return (
    <span ref={box} className={styles.rows} aria-hidden="true">
      {rows.map((row, r) => (
        <span key={r} className={styles.row}>
          {row.map((item, i) =>
            item.kind === 'word' ? (
              <span key={i} className={styles.word}>
                {[...item.text].map((letter, k) => (
                  <span key={k} data-piece="letter" style={{ opacity: DIM }}>
                    {letter}
                  </span>
                ))}
              </span>
            ) : (
              <span key={i} data-piece="pic" className={styles.pic} style={{ '--pic-y': item.y ?? '50%', '--pic-zoom': item.zoom ?? 1 } as CSSProperties}>
                <span className={styles.slide} style={{ transform: 'translateX(-101%)' }}>
                  <span className={styles.still} style={{ transform: 'translateX(101%)' }}>
                    <img src={asset(`${item.src}-1280.webp`)} alt="" draggable={false} decoding="async" />
                  </span>
                </span>
              </span>
            ),
          )}
        </span>
      ))}
    </span>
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
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start 94%', 'start 74%'] });
  return (
    <span ref={ref} className={styles.row}>
      {items.map((item, i) => (
        <Piece key={i} item={item} index={i} last={items.length - 1} p={p} />
      ))}
    </span>
  );
}

/**
 * The bridge from dark to light. Nothing is held or pinned: the section moves with the page, and each row lights up and opens
 * its photograph once it is well up the screen, not at its very edge. The colour change belongs to PageStage, which also holds the projects above.
 */
export function Manifesto() {
  const { manifesto } = useContent();
  const touch = useTouch();
  const rows = useMemo(() => rowsFor(manifesto), [manifesto]);
  const sentence = rows.map((row) => row.filter((i) => i.kind === 'word').map((i) => (i.kind === 'word' ? i.text : '')).join(' ')).join(' ');
  return (
    <div id="manifesto" className={styles.wrap} aria-label={sentence} role="group">
      <div className={styles.pad}>
        <p className={styles.text}>
          {touch ? <TouchText rows={rows} /> : rows.map((row, r) => <Row key={r} items={row} />)}
        </p>
      </div>
    </div>
  );
}
