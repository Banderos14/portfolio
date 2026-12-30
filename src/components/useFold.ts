import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { wantsCalm } from './calm';

// How a row of the list opens and closes. The page is laid out once, as it will be in the end, and everything on it runs there from where it
// was seen a moment before: only moved (transform), never laid out again on the way. So it is one movement on one clock, as smooth as the
// screen can show, however long the page under it is.

const MOVE: KeyframeAnimationOptions = { duration: 620, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' };
const CLOSES_MS = 520;
const HEADER = 90; // px under the menu

const part = (row: Element, name: string) => row.querySelector<HTMLElement>(`[data-fold="${name}"]`);
const topOf = (e: Element) => e.getBoundingClientRect().top;
const bottomOf = (e: Element) => e.getBoundingClientRect().bottom;

interface Seen {
  top: number;
  bottom: number;
  /** The title stands on the lower edge of its box. */
  title: number;
  line: number;
  words: { top: number; bottom: number; opacity: string } | null;
}
const see = (row: HTMLElement): Seen => {
  const box = row.getBoundingClientRect();
  const [fold, inner] = [part(row, 'fold'), part(row, 'inner')];
  return {
    top: box.top,
    bottom: box.bottom,
    title: bottomOf(part(row, 'title') as HTMLElement) - box.top,
    line: topOf(part(row, 'line') as HTMLElement) - box.top,
    words: fold && inner && { top: topOf(inner) - box.top, bottom: bottomOf(fold) - box.top, opacity: getComputedStyle(inner).opacity },
  };
};

/**
 * `list` holds the rows; each marks its parts with data-fold: `title`, `line` (its lower edge) and, while it is open, `fold` (which cuts off) with `inner` in it.
 * Returns which row is open, which ones are still closing, and the way to press one.
 */
export function useFold(list: RefObject<HTMLElement>) {
  const [state, setState] = useState<{ open: string | null; closing: string[] }>({ open: null, closing: [] });
  const before = useRef<{ rows: Map<Element, Seen>; after: Map<Element, number>; pressed: string } | null>(null);
  const running = useRef<Animation[]>([]);

  /** What stands under the list on the page: it makes way too. */
  const under = useCallback(() => {
    const out: HTMLElement[] = [];
    for (let e = list.current?.closest('section')?.nextElementSibling; e; e = e.nextElementSibling) out.push(e as HTMLElement);
    return out;
  }, [list]);

  const toggle = useCallback(
    (id: string) => {
      if (list.current) {
        before.current = { rows: new Map([...list.current.children].map((e) => [e, see(e as HTMLElement)])), after: new Map(under().map((e) => [e, topOf(e)])), pressed: id };
        // the place on the page is looked after here, not by the browser
        document.documentElement.style.overflowAnchor = 'none';
      }
      setState(({ open, closing }) => ({ open: open === id ? null : id, closing: [...closing, ...(open ? [open] : [])].filter((c) => open === id || c !== id) }));
    },
    [list, under],
  );

  useLayoutEffect(() => {
    const was = before.current;
    before.current = null;
    const rows = [...(list.current?.children ?? [])] as HTMLElement[];
    if (!was || !rows.length) return;
    running.current.forEach((a) => a.cancel());
    running.current = [];
    // a longer row above it has closed: the one that was pressed does not leave the window
    const pressed = rows.find((e) => e.dataset.row === was.pressed);
    const off = pressed ? topOf(pressed) - Math.min(HEADER, was.rows.get(pressed)?.top ?? HEADER) : 0;
    if (off < 0) window.scrollBy({ top: off, behavior: 'instant' });

    const done = () => {
      document.documentElement.style.overflowAnchor = '';
      setState((s) => (s.closing.length ? { ...s, closing: [] } : s));
    };
    if (wantsCalm()) return done();

    const how = { ...MOVE, duration: state.open ? MOVE.duration : CLOSES_MS };
    const move = (e: Element | null, from: number, to = 0) => {
      if (e && Math.abs(from - to) > 0.1) running.current.push(e.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }], { ...how, fill: to ? 'forwards' : 'none' }));
    };
    const height = window.innerHeight;
    const isSeen = (a: number, b: number, tall: number) => Math.min(a, b) < height && Math.max(a, b) + tall > 0;

    // measured all together, before anything is set going
    const now = rows.map((e) => [e, was.rows.get(e), see(e)] as const);
    const below = under().map((e) => [e, was.after.get(e), topOf(e), e.offsetHeight] as const);
    now.forEach(([row, a, b]) => {
      if (!a || !isSeen(a.top, b.top, Math.max(a.bottom - a.top, b.bottom - b.top))) return;
      move(row, a.top - b.top);
      move(part(row, 'title'), a.title - b.title);
      // (the endless title stands in the middle of its row)
      move(part(row, 'marquee'), (a.title - b.title) / 2);
      move(part(row, 'line'), a.line - b.line);
      if (!b.words) return;
      const [fold, inner] = [part(row, 'fold') as HTMLElement, part(row, 'inner') as HTMLElement];
      const closes = row.dataset.row !== state.open;
      const from = a.words ?? { top: a.bottom - a.top, bottom: a.bottom - a.top, opacity: '0' };
      const cut = from.bottom - b.words.bottom;
      const tall = b.words.bottom - b.words.top;
      move(fold, cut, closes ? -tall : 0);
      move(inner, from.top - b.words.top - cut, closes ? tall : 0);
      running.current.push(inner.animate([{ opacity: from.opacity }, { opacity: closes ? 0 : 1 }], closes ? { duration: 240, easing: 'ease-out', fill: 'forwards' } : { duration: 420, delay: 60, easing: 'ease-out', fill: 'backwards' }));
    });
    below.forEach(([e, a, b, tall]) => a !== undefined && isSeen(a, b, tall) && move(e, a - b));

    // (pressed again on the way, these are cancelled and the next ones say when it is done)
    void Promise.all(running.current.map((a) => a.finished)).then(done, () => undefined);
  }, [state.open, list, under]);

  return { open: state.open, closing: state.closing, toggle };
}
