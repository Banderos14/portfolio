import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue } from 'motion/react';
import { useT } from '@/i18n';
import type { UiKey } from '@/i18n/ui';
import styles from './Cursor.module.scss';

type Mode = 'idle' | 'hover' | 'label';

/**
 * A small dot in the fruit colour. It grows over links.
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
    const over = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null;
      const tagged = t?.closest<HTMLElement>('[data-cursor]');
      const kind = tagged?.dataset.cursor;
      if (kind && kind !== 'hover') {
        setLabel(kind);
        return setMode('label');
      }
      setMode(kind === 'hover' || t?.closest('a, button, input, textarea, label') ? 'hover' : 'idle');
    };
    const dn = () => setDown(true);
    const up = () => setDown(false);

    window.addEventListener('pointermove', move);
    window.addEventListener('scroll', tint, { passive: true });
    window.addEventListener('pointerover', over);
    window.addEventListener('pointerdown', dn);
    window.addEventListener('pointerup', up);
    return () => {
      document.body.classList.remove('has-cursor');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('scroll', tint);
      document.body.removeAttribute('data-cursor-ink');
      document.body.removeAttribute('data-native-cursor');
      window.removeEventListener('pointerover', over);
      window.removeEventListener('pointerdown', dn);
      window.removeEventListener('pointerup', up);
    };
  }, [x, y]);

  if (!enabled) return null;

  return (
    <div className={styles.root} aria-hidden="true">
      <motion.div className={styles.follow} style={{ x, y }}>
        <AnimatePresence mode="popLayout" initial={false}>
          {mode === 'label' ? (
            <motion.div
              key="label"
              className={styles.bubble}
              initial={{ scale: 0.2, opacity: 0 }}
              animate={{ scale: down ? 0.9 : 1, opacity: 1 }}
              exit={{ scale: 0.2, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 26 }}
            >
              {label ? t(`cursor.${label}` as UiKey) : ''}
            </motion.div>
          ) : (
            <motion.div
              key="dot"
              className={styles.dot}
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: down ? 0.8 : mode === 'hover' ? 1.8 : 1, opacity: 1 }}
              exit={{ scale: 0.3, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 26 }}
            />
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
