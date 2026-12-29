import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue } from 'motion/react';
import { useLocation } from 'react-router-dom';
import { useT } from '@/i18n';
import type { UiKey } from '@/i18n/ui';
import styles from './Cursor.module.scss';

type Mode = 'idle' | 'hover' | 'label';

const OPENS = { duration: 0.45, ease: [0.22, 1, 0.36, 1] } as const;

/**
 * A small dot in the fruit colour. Over anything that can be pressed it opens into a ring, so the word under it stays readable.
 * Elements can ask for a text bubble with data-cursor="drag | open | close | view".
 * It sits exactly under the real pointer, with no lag.
 */
export function Cursor() {
  const t = useT();
  const [enabled, setEnabled] = useState(false);
  const [mode, setMode] = useState<Mode>('idle');
  const [label, setLabel] = useState('');
  const [down, setDown] = useState(false);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const last = useRef<{ x: number; y: number } | null>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!fine) return;
    setEnabled(true);
    document.body.classList.add('has-cursor');

    // On the fruit-coloured stage the dot turns ink, so it stays visible.
    const tint = () => {
      const p = last.current;
      if (!p) return;
      const under = document.elementFromPoint(p.x, p.y);
      document.body.toggleAttribute('data-cursor-ink', !!under?.closest('[data-accent]'));
      // Some stages (the Wish page) keep the system cursor and show no dot at all.
      document.body.toggleAttribute('data-native-cursor', !!under?.closest('[data-native-cursor]'));
    };
    const move = (e: PointerEvent) => {
      last.current = { x: e.clientX, y: e.clientY };
      x.set(e.clientX);
      y.set(e.clientY);
      tint();
    };
    const read = (t: Element | null) => {
      const tagged = t?.closest<HTMLElement>('[data-cursor]');
      const kind = tagged?.dataset.cursor;
      if (kind && kind !== 'hover') {
        setLabel(kind);
        return setMode('label');
      }
      setMode(kind === 'hover' || t?.closest('a, button, input, textarea, label') ? 'hover' : 'idle');
    };
    const over = (e: PointerEvent) => {
      // a frame keeps the moves over it to itself: this is the last that is heard of the pointer there
      if (e.target instanceof HTMLIFrameElement) move(e);
      read(e.target as Element | null);
    };
    // the page can move under a still pointer (scroll, another page): look again at what is there now
    const scrolled = () => {
      tint();
      const p = last.current;
      if (p) read(document.elementFromPoint(p.x, p.y));
    };
    const dn = () => setDown(true);
    const up = () => setDown(false);

    window.addEventListener('pointermove', move);
    window.addEventListener('scroll', scrolled, { passive: true });
    window.addEventListener('pointerover', over);
    window.addEventListener('pointerdown', dn);
    window.addEventListener('pointerup', up);
    return () => {
      document.body.classList.remove('has-cursor');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('scroll', scrolled);
      document.body.removeAttribute('data-cursor-ink');
      document.body.removeAttribute('data-native-cursor');
      window.removeEventListener('pointerover', over);
      window.removeEventListener('pointerdown', dn);
      window.removeEventListener('pointerup', up);
    };
  }, [x, y]);

  // a bubble from the page just left ("drag" on Wish) must not follow onto the next one
  useEffect(() => setMode('idle'), [pathname]);

  if (!enabled) return null;

  return (
    <div className={styles.root} aria-hidden="true">
      <motion.div className={styles.follow} style={{ x, y }}>
        <AnimatePresence mode="popLayout" initial={false}>
          {mode === 'label' ? (
            <motion.div
              key="label"
              className={styles.bubble}
              data-kind={label}
              initial={{ scale: 0.2, opacity: 0 }}
              animate={{ scale: down ? 0.9 : 1, opacity: 1 }}
              exit={{ scale: 0.2, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 26 }}
            >
              {label ? t(`cursor.${label}` as UiKey) : ''}
            </motion.div>
          ) : (
            <motion.div key="dot" className={styles.mark} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              <motion.span className={styles.dot} initial={false} animate={{ scale: mode === 'hover' ? 0 : down ? 0.8 : 1 }} transition={OPENS} />
              <motion.span
                className={styles.ring}
                initial={false}
                animate={mode === 'hover' ? { scale: down ? 0.86 : 1, opacity: 1 } : { scale: 0.3, opacity: 0 }}
                transition={OPENS}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
