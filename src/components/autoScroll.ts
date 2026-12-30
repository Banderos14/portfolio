// A site in a block goes down by itself, slowly, to its end, comes back up and starts again. Pressing anything in it does not stop it, not even for a moment.
// Whoever turns its wheel or drags it takes over for a moment; it goes on by itself soon after, and at once when the pointer has left.
import { isPassing } from './arrival';
import { GOES, isLocked, isMenuOpen, isViewing } from './siteReach';

const SPEED = 130; // the site's own pixels a second
const HANDS_OFF = 1500; // ms after the last turn of the wheel
const ITS_WAY = 260; // ms given to the site when it has set out for one of its sections by itself
const REST = { start: 1600, end: 1400 };
const BACK_MS = 2600;
const SCROLL_KEYS = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '];

const speeds = new WeakMap<Document, () => number>();
/** How fast a site is going by itself just now, its own pixels a second. */
export const speedOf = (doc: Document) => speeds.get(doc)?.() ?? 0;

const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const isTyping = (doc: Document) => !!doc.activeElement?.matches('input:not([type="button"], [type="submit"], [type="checkbox"], [type="radio"]), textarea, select');

/** `box` is the block on this page: out of sight, nothing moves. `first`: how long the first screen is shown, ms. `onTouch` is told
 *  whenever a finger is on the site. Returns the way to stop it. */
export function autoScroll(frame: HTMLIFrameElement, box: Element, first = REST.start, onTouch?: () => void) {
  const inside = frame.contentWindow;
  const doc = frame.contentDocument;
  if (!inside || !doc) return () => undefined;
  const root = (doc.scrollingElement as HTMLElement | null) ?? doc.documentElement;
  let begun = performance.now() + first;
  let met = false;
  let y = inside.scrollY;
  let speed = 0;
  let until = begun;
  // on the way back up: where from and since when; `up`: that way was only interrupted by a press
  let back: { from: number; at: number } | null = null;
  let up = false;
  let seen = true;
  let over = false;
  let busy = false;
  let checked = 0;
  let looked = 0;
  let last = performance.now();
  let id = 0;

  const go = (to: number) => {
    y = to;
    // not by the site's own scrollTo, which tells that the site has set out by itself (keepPage)
    root.style.scrollBehavior = 'auto';
    root.scrollTop = to;
    root.style.scrollBehavior = '';
  };
  const hold = (ms: number) => {
    until = performance.now() + ms;
    speed = 0;
    back = null;
    up = false;
  };
  const byHand = () => hold(HANDS_OFF);
  const pressed = () => {
    onTouch?.();
  };
  // the site goes somewhere by itself: a section, the top of another page
  const itself = () => {
    until = Math.max(until, performance.now() + ITS_WAY);
    if (back) up = true;
    back = null;
  };
  const byLink = (e: MouseEvent) => {
    if ((e.target as Element).closest?.('a[href*="#"]')) itself();
  };
  const byKey = (e: KeyboardEvent) => {
    if (SCROLL_KEYS.includes(e.key) && !isTyping(doc)) byHand();
  };
  const byFinger = () => {
    onTouch?.();
    byHand();
  };
  const step = (now: number) => {
    id = requestAnimationFrame(step);
    const dt = Math.min(now - last, 50) / 1000;
    last = now;
    if (isPassing()) return;
    if (now - looked > 200) {
      // measured, not told by an observer: one report that comes late must not hold the site for good
      looked = now;
      const r = box.getBoundingClientRect();
      const shown = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
      // it waits on its first screen until it is really looked at: half of it, or half of the window
      seen = r.height > 0 && shown > Math.min(r.height, window.innerHeight) * (met ? 0.2 : 0.5);
      if (seen && !met) {
        met = true;
        begun = now + first;
        until = begun;
      }
    }
    if (!seen) return;
    const moved = Math.abs(inside.scrollY - y) > 2;
    if (moved) {
      // a hand, or the site itself on its way to a section or to another page: it is let finish, and goes on from exactly there
      y = inside.scrollY;
      until = Math.max(until, now + ITS_WAY);
      back = null;
      up = false;
    }
    if (now < until) {
      y = inside.scrollY;
      return;
    }
    if (now - checked > 300) {
      checked = now;
      busy = isViewing() || isLocked(doc) || isMenuOpen(doc) || (over && isTyping(doc));
    }
    if (busy) return void (speed = 0);
    const end = root.scrollHeight - root.clientHeight;
    if (end < 4) return;
    if (up) {
      up = false;
      back = { from: y, at: now };
    }
    if (back) {
      const k = Math.min((now - back.at) / BACK_MS, 1);
      go(back.from * (1 - ease(k)));
      if (k === 1) hold(REST.start);
      return;
    }
    if (y >= end - 1) {
      // it has stood at the end for a moment
      if (speed) return hold(REST.end);
      back = { from: y, at: now };
      return;
    }
    // gathers speed, and loses it before the end
    speed += (Math.min(SPEED, 24 + (end - y) * 0.9) - speed) * Math.min(1, dt * 2.5);
    go(Math.min(end, y + speed * dt));
  };
  id = requestAnimationFrame(step);

  const enter = () => (over = true);
  const leave = (e: Event) => {
    over = false;
    checked = 0;
    if ((e as PointerEvent).pointerType === 'mouse') until = Math.min(until, Math.max(begun, performance.now()));
  };
  const quiet = { passive: true, capture: true } as const;
  doc.addEventListener('wheel', byHand, quiet);
  doc.addEventListener('touchmove', byFinger, quiet);
  doc.addEventListener('pointerdown', pressed, quiet);
  doc.addEventListener('keydown', byKey, quiet);
  doc.addEventListener('click', byLink, quiet);
  doc.addEventListener(GOES, itself);
  box.addEventListener('pointerenter', enter);
  box.addEventListener('pointerleave', leave);
  speeds.set(doc, () => (seen && !busy && performance.now() >= until && !back ? speed : 0));
  return () => {
    cancelAnimationFrame(id);
    speeds.delete(doc);
    doc.removeEventListener('wheel', byHand, quiet);
    doc.removeEventListener('touchmove', byFinger, quiet);
    doc.removeEventListener('pointerdown', pressed, quiet);
    doc.removeEventListener('keydown', byKey, quiet);
    doc.removeEventListener('click', byLink, quiet);
    doc.removeEventListener(GOES, itself);
    box.removeEventListener('pointerenter', enter);
    box.removeEventListener('pointerleave', leave);
  };
}
