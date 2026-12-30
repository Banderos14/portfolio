import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useMotionValue } from 'motion/react';
import { useLocation } from 'react-router-dom';
import { useT } from '@/i18n';
import type { UiKey } from '@/i18n/ui';
import { wantsCalm } from './calm';
import { INSIDE, type Inside } from './sitePointer';
import styles from './Cursor.module.scss';

type Mode = 'idle' | 'hover' | 'label' | 'none';

// one circle for everything: a dot, a ring over what can be pressed, a full disc with a word; where something is written it is gone
const DOT = 18;
const RING = 56;
const DISC = 96;
const GONE = 5;
const TURNS = { duration: 0.35, ease: [0.16, 1, 0.3, 1] } as const;
// it trails the pointer softly: after this many ms a third of the way is left
const TRAILS = 80;
const WRITTEN = 'textarea, input:not([type=checkbox], [type=radio], [type=button], [type=submit], [type=range], [type=file], [type=color])';

/**
 * A dot in the fruit colour, ink on the fruit-coloured stage. It is a single circle that turns into whatever is asked of it, at one pace.
 * Elements can ask for a word with data-cursor="drag | open | close | view".
 * The visitor's own pointer stays as it is, and this goes after it. It lies in the browser's top layer, over windows too, and the sites shown
 * in frames pass on what they know of the pointer (sitePointer.ts).
 */
export function Cursor() {
  const t = useT();
  const [enabled, setEnabled] = useState(false);
  const [mode, setMode] = useState<Mode>('idle');
  const [label, setLabel] = useState('');
  const word = useRef<HTMLSpanElement>(null);
  const [disc, setDisc] = useState(DISC);
  const [down, setDown] = useState(false);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const [hidden, setHidden] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!fine) return;
    setEnabled(true);

    // On the fruit-coloured stage it turns ink.
    const tint = (under: Element | null) => {
      document.body.toggleAttribute('data-cursor-ink', !!under?.closest('[data-accent]'));
    };
    const read = (t: Element | null) => {
      // what is under the pointer in a frame, the site in it says itself
      if (t instanceof HTMLIFrameElement) return;
      const kind = t?.closest<HTMLElement>('[data-cursor]')?.dataset.cursor;
      if (kind && kind !== 'hover' && kind !== 'dot') {
        setLabel(kind);
        return setMode('label');
      }
      if (kind !== 'dot' && t?.closest(WRITTEN)) return setMode('none');
      setMode(kind !== 'dot' && (kind === 'hover' || t?.closest('a, button, input, textarea, select, label')) ? 'hover' : 'idle');
    };
    const look = (p: { x: number; y: number }) => {
      const under = document.elementFromPoint(p.x, p.y);
      tint(under);
      read(under);
    };
    let raf = 0;
    let before = 0;
    let away = true;
    const follow = (now: number) => {
      raf = 0;
      const to = last.current;
      if (!to) return;
      const left = Math.exp(-Math.min(64, Math.max(4, now - before)) / TRAILS);
      before = now;
      const [dx, dy] = [(to.x - x.get()) * left, (to.y - y.get()) * left];
      const there = Math.abs(dx) + Math.abs(dy) < 0.1;
      x.set(there ? to.x : to.x - dx);
      y.set(there ? to.y : to.y - dy);
      if (!there) raf = requestAnimationFrame(follow);
    };
    const place = (px: number, py: number) => {
      last.current = { x: px, y: py };
      // it comes in where the pointer came in, not from where it was last seen
      if (away || wantsCalm()) {
        x.set(px);
        y.set(py);
      } else if (!raf) {
        before = performance.now();
        raf = requestAnimationFrame(follow);
      }
      away = false;
    };
    const gone = () => {
      away = true;
      setHidden(true);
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
      if (pressed === null) gone();
      else setHidden(false);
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
    document.documentElement.addEventListener('mouseleave', gone);
    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.removeEventListener('mouseleave', gone);
      window.removeEventListener('pointermove', move);
      window.removeEventListener(INSIDE, inside);
      window.removeEventListener('scroll', scrolled);
      document.body.removeAttribute('data-cursor-ink');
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

  // a long word gets a larger disc and never runs out of it
  const text = label ? t(`cursor.${label}` as UiKey) : '';
  useLayoutEffect(() => setDisc(Math.max(DISC, (word.current?.offsetWidth ?? 0) + 26)), [text]);

  if (!enabled) return null;

  const size = { idle: DOT, hover: RING, label: disc, none: GONE }[mode];

  return (
    <div ref={root} className={styles.root} data-hidden={hidden || undefined} aria-hidden="true">
      <motion.div className={styles.follow} style={{ x, y }}>
        <div className={styles.press} data-down={down || undefined}>
          <motion.div className={styles.circle} data-mode={mode} initial={false} animate={{ width: size, height: size, opacity: mode === 'none' ? 0 : 1 }} transition={TURNS}>
            <motion.span className={styles.fill} initial={false} animate={{ opacity: mode === 'hover' ? 0 : 1 }} transition={TURNS} />
            <motion.span ref={word} className={styles.word} initial={false} animate={{ opacity: mode === 'label' ? 1 : 0 }} transition={TURNS}>
              {text}
            </motion.span>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
