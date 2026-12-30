import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { asset } from '@/data/projects';
import type { LiveSite } from '@/data/live';
import { usePassing } from './arrival';
import { autoScroll } from './autoScroll';
import { wantsCalm } from './calm';
import { cleanTheme, setTheme } from './cleanTheme';
import { MOVES, type Change } from './deviceChange';
import { filmsOnCanvas } from './filmsOnCanvas';
import { onPress, tell } from './gameKeys';
import { followPointer } from './sitePointer';
import { closeByEscape, keepMaps, keepPage, keepWheel } from './siteReach';
import { topColour } from './topColour';
import styles from './LiveFrame.module.scss';

// the windows the sites are shown in, in their own pixels; `top` is the strip with the clock over them, `edge` the body round
// the glass with its metal, `round` its corners. The measures of a new iPhone Pro and an iPad Pro, in their own points
const SIZE = {
  desktop: { w: 1440, h: 810, top: 0, edge: 0, round: 0 },
  tablet: { w: 834, h: 1162, top: 30, edge: 21, round: 42 },
  phone: { w: 402, h: 814, top: 58, edge: 11, round: 71 },
};
// a site comes in with a movement of its own: it is shown when that is over, and looks like the picture it takes the place of
const ENTRANCE = 900;
// the strip with the clock lies over the first two pixels of the site: drawn small, a gap would show between them
const SEAM = 2;
const GAME = { w: 1120, h: 630 };

/** The page inside, or nothing when it stands on another host and cannot be reached. */
const pageOf = (frame: HTMLIFrameElement | null) => {
  try {
    return frame?.contentDocument ?? null;
  } catch {
    return null;
  }
};

/** The site has been written into the frame: it can be spoken to, though pictures further down may still be on their way. */
const isThere = (page: Document) => !!page.body && page.readyState !== 'loading' && page.URL !== 'about:blank';

/** Its first screen can be shown: it has its height, its letters, and every picture that is seen at once. */
function isDrawn(page: Document) {
  const root = page.documentElement;
  if (page.fonts.status !== 'loaded' || root.scrollHeight <= root.clientHeight + 4) return false;
  return [...page.images].every((i) => {
    if (i.complete) return true;
    const r = i.getBoundingClientRect();
    return !r.width || r.top > root.clientHeight || r.left > root.clientWidth || r.bottom < 0;
  });
}

/** The arrows play from the first press, wherever the keyboard is: the first one starts the game, and none of them scrolls a page.
 *  The keys drawn beside the game (ArrowKeys) are told of every press, and can be pressed themselves. */
function playable(page: Document) {
  const start = page.querySelector<HTMLElement>('.button.start');
  const isArrow = (e: KeyboardEvent) => /^Arrow(Up|Down|Left|Right)$/.test(e.key);
  const inside = (e: KeyboardEvent) => {
    if (!isArrow(e)) return;
    e.preventDefault();
    tell(e.key, true);
    if (start?.classList.contains('start')) start.click();
  };
  const press = (key: string) => page.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  const outside = (e: KeyboardEvent) => {
    if (!isArrow(e) || e.defaultPrevented || (e.target as Element).closest?.('input, textarea, select, dialog')) return;
    e.preventDefault();
    press(e.key);
  };
  const up = (e: KeyboardEvent) => isArrow(e) && tell(e.key, false);
  // before the game's own listener, so that the first arrow already moves the tiles
  page.addEventListener('keydown', inside, { capture: true });
  page.addEventListener('keyup', up);
  window.addEventListener('keydown', outside);
  window.addEventListener('keyup', up);
  const quit = onPress(press);
  return () => {
    page.removeEventListener('keydown', inside, { capture: true });
    page.removeEventListener('keyup', up);
    window.removeEventListener('keydown', outside);
    window.removeEventListener('keyup', up);
    quit();
  };
}

/** When this page was last scrolled: a site that has only come under a still pointer does not take the wheel. */
let scrolledAt = 0;
window.addEventListener('scroll', () => (scrolledAt = performance.now()), { passive: true });

/** What a site would fetch only at the moment it is asked for, fetched as soon as it is there. */
function warm(page: Document, photos: LiveSite['photos']) {
  const all = () => page.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((i) => (i.loading = 'eager'));
  all();
  // also what is put into the page a little later
  const later = new MutationObserver(all);
  later.observe(page.body, { childList: true, subtree: true });
  window.setTimeout(() => later.disconnect(), 4000);
  const Picture = (page.defaultView as (Window & typeof globalThis) | null)?.Image;
  if (!Picture) return;
  // (a small screen, or one on a saved connection, waits for them as everybody else does)
  if (window.innerWidth > 800 && !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData) photos?.files.forEach(([name, widths]) => {
    const picture = new Picture();
    picture.sizes = photos.sizes;
    picture.srcset = widths.map((w) => `${photos.path}${name}-${w}.webp ${w}w`).join(', ');
  });
}

const prepared = new WeakSet<Document>();

/**
 * The site itself, working, drawn small: across the whole block like on a laptop, or in the body of a tablet or a phone. It is the same
 * window in all three. It scrolls by itself (see autoScroll).
 * Until then it lies under a cover, so that it does not stop whoever is only on the way down this page: the pointer lifts it by moving
 * over the site, a finger by a tap; it comes back when the pointer has left, or the finger has rested.
 */
export function LiveFrame({ site, title, change, onReady }: { site: LiveSite; title: string; change: Change; onReady: () => void }) {
  const { shown: device, laid: inside, away, moving, drawn } = change;
  const block = useRef<HTMLDivElement>(null);
  // written before the frame asks for the page, which reads it before its first paint
  useState(() => {
    try {
      if (site.theme) localStorage.setItem(...site.theme);
    } catch {
      // storage blocked: the site follows the system
    }
  });
  const frame = useRef<HTMLIFrameElement>(null);
  // a site is a whole page to start: it is asked for once the juice between the pages has gone
  const passing = usePassing();
  const asked = useRef(false);
  asked.current ||= !passing;
  const [scale, setScale] = useState(0);
  // the taller of the two heights the block goes between: the ground has it from the start, and is only uncovered
  const tall = useRef(0);
  // counted up with every page that comes into the frame: when it can be spoken to, and when it can be shown
  const [loads, setLoads] = useState(0);
  const [shows, setShows] = useState(0);
  const [bar, setBar] = useState<[number, number, number]>(site.top ?? [255, 255, 255]);
  const [covered, setCovered] = useState(true);
  const uncover = useRef(0);
  const ready = useRef(onReady);
  ready.current = onReady;
  const size = device === 'desktop' && site.game ? { ...SIZE.desktop, ...GAME } : SIZE[device];
  const { w, h, top, edge, round } = size;
  const page = inside === 'desktop' && site.game ? { ...SIZE.desktop, ...GAME } : SIZE[inside];
  const sheet = useRef<HTMLDivElement>(null);
  const outline = useRef('');
  const laid = useRef(device);

  // a site is not waited for down to its last picture: from the first moment the wheel is held, from its first screen on it goes by itself
  const met = useRef<Document | null>(null);
  const seen = useRef<Document | null>(null);
  const meet = useCallback(
    (whole: boolean) => {
      const page = pageOf(frame.current);
      if (page ? !isThere(page) : !whole) return;
      // the site did not answer, and this is the browser's or the server's own page about it: its picture stays
      const answer = page?.defaultView?.performance.getEntriesByType('navigation')[0] as (PerformanceNavigationTiming & { responseStatus?: number }) | undefined;
      if (site.src.startsWith('/') && (!page || (answer?.responseStatus ?? 200) >= 400)) return;
      if (!page || met.current !== page) {
        met.current = page;
        setLoads((n) => n + 1);
      }
      if (page && (seen.current === page || !(whole || isDrawn(page)))) return;
      seen.current = page;
      setShows((n) => n + 1);
      window.setTimeout(() => ready.current(), site.curtain ? 0 : ENTRANCE);
    },
    [site.curtain, site.src],
  );
  useEffect(() => {
    const id = window.setInterval(() => meet(false), 120);
    return () => window.clearInterval(id);
  }, [meet]);

  // measured where the block will end (this runs before it sets out, see useGrow), and not again on the way: the site moves, but is not redrawn
  useLayoutEffect(() => {
    const e = block.current;
    if (!e) return;
    const fit = () => {
      const laptop = device === 'desktop';
      const k = laptop ? e.clientWidth / w : Math.min((e.clientHeight * 0.93) / (h + top + 2 * edge), (e.clientWidth * 0.84) / (w + 2 * edge));
      setScale(k);
      // measured from the middle of the block, where the device stands, however high the block is at the moment
      const [x, y, r] = laptop ? [e.clientWidth / 2, e.clientHeight / 2, 14] : [((w + 2 * edge) * k) / 2, ((h + top + 2 * edge) * k) / 2, round * k];
      outline.current = `inset(calc(50% - ${y.toFixed(2)}px) calc(50% - ${x.toFixed(2)}px) round ${r.toFixed(2)}px)`;
      e.style.setProperty('--outline', outline.current);
      e.style.setProperty('--half', `${(h * k) / 2}px`);
    };
    const before = outline.current;
    fit();
    if (laid.current !== device && before && !wantsCalm()) sheet.current?.animate([{ clipPath: before }, { clipPath: outline.current }], MOVES);
    laid.current = device;
    e.style.setProperty('--tall', `${Math.max(tall.current, e.clientHeight)}px`);
    tall.current = e.clientHeight;
    if (moving) return;
    const watch = new ResizeObserver(fit);
    watch.observe(e);
    return () => watch.disconnect();
  }, [device, moving, w, h, top, edge, round]);

  // the sheet has the colour of the site it comes from
  useLayoutEffect(() => {
    const page = pageOf(frame.current);
    if (away === 'out' && page?.body) block.current?.style.setProperty('--sheet', `rgb(${topColour(page, site.top).map(Math.round).join(' ')})`);
  }, [away, site.top]);

  // on another device it is shown from its first screen; a curtain that has opened stays open
  const shownOn = useRef(inside);
  useEffect(() => {
    if (shownOn.current === inside) return;
    shownOn.current = inside;
    if (pageOf(frame.current)) frame.current?.contentWindow?.scrollTo({ top: 0, behavior: 'instant' });
  }, [inside]);

  drawn.current = () => {
    const page = pageOf(frame.current);
    return !page || (isThere(page) && isDrawn(page));
  };

  // a tap has given the site to the finger; left alone, it is covered again
  const taken = useCallback(() => {
    if (!uncover.current) return;
    window.clearTimeout(uncover.current);
    uncover.current = window.setTimeout(() => {
      uncover.current = 0;
      setCovered(true);
    }, 5000);
  }, []);
  useEffect(() => () => window.clearTimeout(uncover.current), []);

  useEffect(() => {
    const f = frame.current;
    const page = pageOf(f);
    if (!shows || !f || !page || !block.current) return;
    const style = page.createElement('style');
    style.textContent = `html{scrollbar-width:none}::-webkit-scrollbar{display:none}${site.game ? 'body{touch-action:none}' : ''}`;
    page.head.append(style);
    if (site.game) return playable(page);
    if (site.mac || wantsCalm()) return;
    return autoScroll(f, block.current, site.curtain ? 4200 : undefined, taken);
  }, [shows, device, site, taken]);

  useEffect(() => {
    const page = pageOf(frame.current);
    if (!loads || !page) return;
    if (site.game || site.mac) return void followPointer(page);
    const films = filmsOnCanvas(page);
    const wheel = keepWheel(page);
    // these stay with the page for as long as it lives
    if (!prepared.has(page)) {
      prepared.add(page);
      warm(page, site.photos);
      if (site.theme) setTheme(page, site.theme[1]);
      keepPage(page);
      keepMaps(page);
      closeByEscape(page);
      followPointer(page, site.pointer);
      if (!wantsCalm()) cleanTheme(page);
    }
    return () => {
      films();
      wheel();
    };
  }, [loads, site]);

  // left out of sight, it is back in the theme it opens with: whoever comes to it finds it as it is meant to be seen
  useEffect(() => {
    const e = block.current;
    const theme = site.theme?.[1];
    if (!e || !theme) return;
    const watch = new IntersectionObserver((seen) => {
      const page = pageOf(frame.current);
      if (page && !seen[seen.length - 1].isIntersecting) setTheme(page, theme);
    });
    watch.observe(e);
    return () => watch.disconnect();
  }, [site.theme]);

  // once the page itself moves, from the end of the site or past it, the site no longer holds it
  useEffect(() => {
    if (covered) return;
    const from = window.scrollY;
    const passed = () => {
      if (!uncover.current && Math.abs(window.scrollY - from) > 8) setCovered(true);
    };
    window.addEventListener('scroll', passed, { passive: true });
    return () => window.removeEventListener('scroll', passed);
  }, [covered]);

  // the strip with the clock has the colour the site has along its top edge, in the very frame in which that changes
  useEffect(() => {
    if (!loads || device === 'desktop') return;
    const look = () => {
      const page = pageOf(frame.current);
      if (!page?.body) return;
      const next = topColour(page, site.top);
      setBar((now) => (now.some((c, i) => Math.abs(c - next[i]) > 1) ? next : now));
    };
    look();
    // (a menu or a theme changes it with nothing being scrolled)
    const id = window.setInterval(look, 200);
    const scrolled = pageOf(frame.current)?.defaultView;
    let asked = 0;
    const soon = () => (asked ||= requestAnimationFrame(() => ((asked = 0), look())));
    scrolled?.addEventListener('scroll', soon, { passive: true });
    return () => {
      window.clearInterval(id);
      cancelAnimationFrame(asked);
      scrolled?.removeEventListener('scroll', soon);
    };
  }, [loads, device, site.top]);

  const light = bar[0] * 0.3 + bar[1] * 0.59 + bar[2] * 0.11 > 140;
  const look = { '--k': scale, '--bar': `rgb(${bar.map(Math.round).join(' ')})`, '--on-bar': light ? '#000' : '#fff', '--ground': `url(${asset(`/img/grounds/${site.ground}.webp`)})` } as CSSProperties;
  return (
    <div ref={block} className={styles.block} data-shape={device} data-away={away || undefined} data-moving={moving || undefined} data-open={!covered || undefined} style={look} onPointerLeave={(e) => e.pointerType === 'mouse' && setCovered(true)}>
      {/* under a laptop's site there is nothing: it has the block to itself */}
      {(moving || device !== 'desktop') && <div className={styles.ground} />}
      <div className={styles.body}>
        <div className={styles.glass}>
          {device !== 'desktop' && (
            <div className={styles.status} aria-hidden="true">
              <span>9:41</span>
              <i />
              <svg viewBox="0 0 78 14" fill="currentColor">
                <rect x="0" y="8.600" width="3.200" height="4.400" rx="1" />
                <rect x="5" y="6.300" width="3.200" height="6.700" rx="1" />
                <rect x="10" y="3.700" width="3.200" height="9.300" rx="1" />
                <rect x="15" y="1" width="3.200" height="12" rx="1" />
                <path d="M33.500 3.500c2.500 0 4.800 1 6.500 2.600.13.120.33.120.46 0l1.230-1.250a.34.340 0 0 0 0-.490 11.900 11.900 0 0 0-16.380 0 .34.340 0 0 0 0 .490l1.230 1.250c.13.120.33.120.46 0a9.400 9.400 0 0 1 6.500-2.600zm0 4.070c1.370 0 2.700.510 3.710 1.430.14.130.35.130.48 0l1.230-1.250a.35.350 0 0 0 0-.500 7.900 7.900 0 0 0-10.840 0 .35.350 0 0 0 0 .500l1.230 1.250c.13.130.34.130.48 0a5.500 5.500 0 0 1 3.710-1.430zm2.420 2.730a.35.350 0 0 1 0 .510l-2.180 2.200a.34.340 0 0 1-.480 0l-2.180-2.200a.35.350 0 0 1 0-.510 3.700 3.700 0 0 1 4.840 0z" />
                <rect x="49.500" y="1.500" width="23" height="11" rx="3.700" fill="none" stroke="currentColor" opacity="0.4" />
                <path d="M74 5.200v3.600c.8-.300 1.300-1 1.300-1.800s-.5-1.500-1.300-1.800z" opacity="0.45" />
                <rect x="51" y="3" width="20" height="8" rx="2.400" />
              </svg>
            </div>
          )}
          <iframe
            ref={frame}
            src={asked.current ? site.src : undefined}
            title={title}
            width={page.w}
            height={page.h + (inside === 'desktop' ? 0 : SEAM)}
            onLoad={() => meet(true)}
          />
        </div>
      </div>
      <div ref={sheet} className={styles.sheet} />
      {covered && (
        <button
          type="button"
          className={styles.cover}
          data-cursor="dot"
          aria-label={title}
          onPointerMove={(e) => {
            if (e.pointerType !== 'mouse' || performance.now() - scrolledAt < 250 || !(e.movementX || e.movementY)) return;
            setCovered(false);
          }}
          onClick={() => {
            setCovered(false);
            if (!window.matchMedia('(hover: none)').matches) return;
            uncover.current = 1;
            taken();
          }}
        />
      )}
    </div>
  );
}
