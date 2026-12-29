import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue } from 'motion/react';
import { useLocation } from 'react-router-dom';
import { useT } from '@/i18n';
import type { UiKey } from '@/i18n/ui';
import { INSIDE, type Inside } from './sitePointer';
import styles from './Cursor.module.scss';

type Mode = 'idle' | 'hover' | 'label';

const OPENS = { duration: 0.45, ease: [0.22, 1, 0.36, 1] } as const;

/**
 * A small dot in the fruit colour. Over anything that can be pressed it opens into a ring, so the word under it stays readable.
 * Elements can ask for a text bubble with data-cursor="drag | open | close | view".
 * It sits exactly under the real pointer, with no lag, and nowhere gives way to the system's one: it lies in the browser's top layer, over
 * windows too, and the sites shown in frames pass on what they know of the pointer (sitePointer.ts).
 */
export function Cursor() {
  const t = useT();
  const [enabled, setEnabled] = useState(false);
  const [mode, setMode] = useState<Mode>('idle');
  const [label, setLabel] = useState('');
  const [down, setDown] = useState(false);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const [hidden, setHidden] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!fine) return;
    setEnabled(true);
    document.body.classList.add('has-cursor');

    // On the fruit-coloured stage the dot turns ink, and where it can meet its own colour (a fruit, a site) it gets a white rim.
    const tint = (under: Element | null) => {
      document.body.toggleAttribute('data-cursor-ink', !!under?.closest('[data-accent]'));
      document.body.toggleAttribute('data-cursor-rim', !!under?.closest('[data-cursor-rim]'));
    };
    const read = (t: Element | null) => {
      // what is under the pointer in a frame, the site in it says itself
      if (t instanceof HTMLIFrameElement) return;
      const kind = t?.closest<HTMLElement>('[data-cursor]')?.dataset.cursor;
      if (kind && kind !== 'hover' && kind !== 'dot') {
        setLabel(kind);
        return setMode('label');
      }
      setMode(kind !== 'dot' && (kind === 'hover' || t?.closest('a, button, input, textarea, select, label')) ? 'hover' : 'idle');
    };
    const look = (p: { x: number; y: number }) => {
      const under = document.elementFromPoint(p.x, p.y);
      tint(under);
      read(under);
    };
    const place = (px: number, py: number) => {
      last.current = { x: px, y: py };
      x.set(px);
      y.set(py);
    };
    const move = (e: PointerEvent) => {
      place(e.clientX, e.clientY);
      setHidden(false);
      look({ x: e.clientX, y: e.clientY });
    };
    const over = (e: PointerEvent) => {
      // the last that is heard here of a pointer that goes into a frame
      if (!(e.target instanceof HTMLIFrameElement)) return read(e.target as Element | null);
      move(e);
      setMode('idle');
    };
    const inside = (e: Event) => {
      const { x: px, y: py, over: pressed } = (e as CustomEvent<Inside>).detail;
      place(px, py);
      setHidden(pressed === null);
      setMode(pressed ? 'hover' : 'idle');
    };
    // the page can move under a still pointer (scroll, another page): look again at what is there now
    const scrolled = () => {
      if (last.current) look(last.current);
    };
    const dn = () => setDown(true);
    const up = () => setDown(false);
    // a press changes what lies there: a line that was to be opened is now one to be closed
    const pressed = () => requestAnimationFrame(() => requestAnimationFrame(scrolled));

    window.addEventListener('pointermove', move);
    window.addEventListener(INSIDE, inside);
    window.addEventListener('scroll', scrolled, { passive: true });
    window.addEventListener('pointerover', over);
    window.addEventListener('pointerdown', dn);
    window.addEventListener('pointerup', up);
    window.addEventListener('click', pressed);
    return () => {
      document.body.classList.remove('has-cursor');
      window.removeEventListener('pointermove', move);
      window.removeEventListener(INSIDE, inside);
      window.removeEventListener('scroll', scrolled);
      document.body.removeAttribute('data-cursor-ink');
      document.body.removeAttribute('data-cursor-rim');
      window.removeEventListener('pointerover', over);
      window.removeEventListener('pointerdown', dn);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('click', pressed);
    };
  }, [x, y]);

  // in the top layer, and put on top of it again whenever a window opens there
  useEffect(() => {
    const e = root.current;
    if (!e?.showPopover) return;
    e.popover = 'manual';
    const raise = () => {
      if (e.matches(':popover-open')) e.hidePopover();
      e.showPopover();
    };
    raise();
    const watch = new MutationObserver((all) => all.some((m) => m.target instanceof HTMLDialogElement && m.target.open) && raise());
    watch.observe(document.body, { subtree: true, attributeFilter: ['open'] });
    return () => watch.disconnect();
  }, [enabled]);

  // a bubble from the page just left ("drag" on Wish) must not follow onto the next one
  useEffect(() => setMode('idle'), [pathname]);

  if (!enabled) return null;

  return (
    <div ref={root} className={styles.root} data-hidden={hidden || undefined} aria-hidden="true">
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
