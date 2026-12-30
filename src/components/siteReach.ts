// What a site shown in a block can do with a turn of the wheel, and whether it is free to move at all.

/** Told to the document of a site when it has set out for a place of its own. */
export const GOES = 'site-goes';

/** Something is open over the site and holds it still: a menu, a window, a drawer. */
export function isLocked(doc: Document) {
  const inside = doc.defaultView;
  if (!inside) return true;
  const isOpen = (e: Element) => {
    // a drawer that is shut waits beside the window
    const r = e.getBoundingClientRect();
    if (r.right <= 1 || r.left >= inside.innerWidth - 1 || r.bottom <= 1 || r.top >= inside.innerHeight - 1) return false;
    return e.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) ?? true;
  };
  if ([...doc.querySelectorAll('[role="dialog"], [aria-modal="true"], dialog[open]')].some(isOpen)) return true;
  return [doc.documentElement, doc.body].some((e) => inside.getComputedStyle(e).overflowY === 'hidden') || inside.getComputedStyle(doc.body).position === 'fixed';
}

/** A menu of the site is open that does not hold the page still by itself: it would slide away from under the hand. */
export const isMenuOpen = (doc: Document) =>
  [...doc.querySelectorAll('header [aria-expanded="true"], nav [aria-expanded="true"]')].some((e) => e.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) ?? true);

/** Escape closes what is open; for a site that does not listen to it, its own close button is pressed. */
export function closeByEscape(doc: Document) {
  doc.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !isLocked(doc)) return;
    doc.defaultView?.setTimeout(() => {
      if (!isLocked(doc)) return;
      const close = [...doc.querySelectorAll<HTMLElement>('button[aria-label^="Close"]')].find((b) => b.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }));
      close?.click();
    }, 450);
  });
}

/** A film or a screen is open over this page: nothing under it needs to move. */
export const isViewing = () => !!document.querySelector('dialog[open]');

/** Whether a list or a window inside the site, under the pointer, can still go that way itself. */
function goesInside(from: EventTarget | null, down: boolean, doc: Document) {
  for (let e = from as Element | null; e && e !== doc.body && e !== doc.documentElement; e = e.parentElement) {
    const room = e.scrollHeight - e.clientHeight;
    if (room < 2 || !/auto|scroll/.test(doc.defaultView?.getComputedStyle(e).overflowY ?? '')) continue;
    if (down ? e.scrollTop < room - 1 : e.scrollTop > 1) return true;
  }
  return false;
}

const GESTURE_GAP = 180; // ms between two turns of the wheel that are not one
const SETTLED = 900; // ms for which the site has kept its height: a page that is only being drawn has no end yet

/**
 * While the pointer is over a site, the wheel belongs to the site. The portfolio under it moves on only from the site's real end (or its
 * very top), and only with a new turn: a page still loading, a window open over it, or the rest of a long swipe do not move the portfolio.
 */
export function keepWheel(doc: Document) {
  const root = doc.scrollingElement ?? doc.documentElement;
  const inside = doc.defaultView;
  if (!inside) return () => undefined;
  let height = root.scrollHeight;
  let since = performance.now();
  let last = -Infinity;
  let through = false;
  const style = doc.createElement('style');
  // `none`, not `contain`: that would still let the site spring past its first line and show what lies under it
  style.textContent = 'html:not([data-through]){overscroll-behavior:none!important}';
  doc.head.append(style);
  // the browser itself lets the wheel out only here, at an end that has stood for a while: for a page that has become short for one moment,
  // on the way to another one, it would not wait for the answer below
  const watch = inside.setInterval(() => {
    const now = performance.now();
    if (Math.abs(root.scrollHeight - height) >= 3) {
      height = root.scrollHeight;
      since = now;
    }
    const atEnd = inside.scrollY <= 1 || inside.scrollY >= root.scrollHeight - root.clientHeight - 1;
    if (now - last > GESTURE_GAP) doc.documentElement.toggleAttribute('data-through', atEnd && now - since > SETTLED && !isLocked(doc));
    else if (!through) doc.documentElement.removeAttribute('data-through');
  }, 120);
  const wheel = (e: WheelEvent) => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
    const now = performance.now();
    const fresh = now - last > GESTURE_GAP;
    last = now;
    if (fresh) through = false;
    const down = e.deltaY > 0;
    if (goesInside(e.target, down, doc)) return;
    const locked = isLocked(doc);
    if (!locked && (down ? inside.scrollY < root.scrollHeight - root.clientHeight - 1 : inside.scrollY > 1)) return;
    if (fresh && !locked && root.scrollHeight === height && now - since > SETTLED) through = true;
    if (!through && e.cancelable) e.preventDefault();
  };
  doc.addEventListener('wheel', wheel, { passive: false, capture: true });
  return () => {
    inside.clearInterval(watch);
    style.remove();
    doc.removeEventListener('wheel', wheel, { capture: true });
  };
}

/**
 * A map inside a site is a page of another host: a turn of the wheel over it never reaches the site, and goes on to the portfolio. So the
 * map lets the pointer through until it is pressed, and gives it back once the pointer has left it.
 */
export function keepMaps(doc: Document) {
  const root = doc.documentElement;
  const style = doc.createElement('style');
  style.textContent = 'iframe{pointer-events:none}html[data-map]{overscroll-behavior:none!important}html[data-map] iframe{pointer-events:auto}';
  doc.head.append(style);
  const within = (e: PointerEvent) =>
    [...doc.querySelectorAll('iframe')].some((f) => {
      const r = f.getBoundingClientRect();
      return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
    });
  const press = (e: PointerEvent) => root.toggleAttribute('data-map', within(e));
  // while the pointer is on a map in use, the site hears nothing of it
  const leave = () => root.removeAttribute('data-map');
  doc.addEventListener('pointerdown', press, { capture: true });
  doc.addEventListener('pointermove', leave);
}

/**
 * A site that goes to one of its sections, or puts the keyboard into a field, asks every page around it to show that place too: the
 * portfolio would jump. It stays where it is. A window of the site that puts the keyboard on its first button by itself shows no ring
 * round it either; the Tab key still does.
 * And a window that has been closed gives the keyboard back to its button in the header without moving the site: the button never left the
 * screen, but a site that keeps room for its header (scroll-padding) would be scrolled up by the browser to show it.
 */
export function keepPage(doc: Document) {
  const its = doc.defaultView as (Window & typeof globalThis) | null;
  if (!its) return;
  let tab = -Infinity;
  doc.addEventListener('keydown', (e) => e.key === 'Tab' && (tab = performance.now()), { capture: true });
  const style = doc.createElement('style');
  style.textContent = '[data-quiet]:focus,[data-quiet]:focus-visible{outline:none!important}';
  doc.head.append(style);
  const still = <A extends unknown[]>(act: (this: HTMLElement, ...args: A) => void, before?: (e: HTMLElement) => void) =>
    function (this: HTMLElement, ...args: A) {
      const at = window.scrollY;
      before?.(this);
      act.apply(this, args);
      if (act.name === 'scrollIntoView') doc.dispatchEvent(new Event(GOES));
      // also ends a smooth way there that has only been asked for
      if (window.scrollY !== at || act.name === 'scrollIntoView') window.scrollTo({ top: at, behavior: 'instant' });
    };
  const goes = its.scrollTo.bind(its) as (...a: unknown[]) => void;
  its.scrollTo = its.scroll = ((...a: unknown[]) => {
    doc.dispatchEvent(new Event(GOES));
    goes(...a);
  }) as typeof its.scrollTo;
  const { Element: Any, HTMLElement: Html } = its;
  Any.prototype.scrollIntoView = still(Any.prototype.scrollIntoView as (this: HTMLElement, how?: boolean | ScrollIntoViewOptions) => void);
  const pinned = (e: Element | null): boolean => !!e && (/fixed|sticky/.test(its.getComputedStyle(e).position) || pinned(e.parentElement));
  const focus = still(Html.prototype.focus, (e) => {
    if (!e.matches('input, textarea, select')) e.toggleAttribute('data-quiet', performance.now() - tab > 200);
  });
  Html.prototype.focus = function (this: HTMLElement, how?: FocusOptions) {
    focus.call(this, pinned(this) ? { ...how, preventScroll: true } : how);
  };
}
