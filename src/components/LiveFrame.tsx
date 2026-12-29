import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { asset } from '@/data/projects';
import type { LiveSite } from '@/data/live';
import { autoScroll } from './autoScroll';
import { wantsCalm } from './calm';
import { cleanTheme } from './cleanTheme';
import { useDeviceChange, type Device } from './deviceChange';
import { filmsOnCanvas } from './filmsOnCanvas';
import { onPress, tell } from './gameKeys';
import { closeByEscape, keepMaps, keepPage, keepWheel } from './siteReach';
import { topColour } from './topColour';
import styles from './LiveFrame.module.scss';

// the windows the sites are shown in, in their own pixels; `top` is the strip with the clock over them, `rim` the body round the glass
const SIZE = {
  desktop: { w: 1440, h: 810, top: 0, rim: 0 },
  tablet: { w: 820, h: 1152, top: 28, rim: 26 },
  phone: { w: 393, h: 798, top: 54, rim: 14 },
};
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

const prepared = new WeakSet<Document>();

/**
 * The site itself, working, drawn small: across the whole block like on a laptop, or in the body of a tablet or a phone. It is the same
 * window in all three. It scrolls by itself (see autoScroll).
 * Until then it lies under a cover, so that it does not stop whoever is only on the way down this page: the pointer lifts it by moving
 * over the site, a finger by a tap; it comes back when the pointer has left, or the finger has rested.
 */
export function LiveFrame({ site, title, device: chosen, onReady }: { site: LiveSite; title: string; device: Device; onReady: () => void }) {
  const { shown: device, away, changed } = useDeviceChange(chosen);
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
  const [scale, setScale] = useState(0);
  // counted up with every page that comes into the frame: when it can be spoken to, and when it can be shown
  const [loads, setLoads] = useState(0);
  const [shows, setShows] = useState(0);
  const [bar, setBar] = useState<[number, number, number]>(site.top ?? [255, 255, 255]);
  const [covered, setCovered] = useState(true);
  const uncover = useRef(0);
  const ready = useRef(onReady);
  ready.current = onReady;
  const size = device === 'desktop' && site.game ? { ...SIZE.desktop, ...GAME } : SIZE[device];
  const { w, h, top, rim } = size;

  // a site is not waited for down to its last picture: from the first moment the wheel is held, from its first screen on it goes by itself
  const met = useRef<Document | null>(null);
  const seen = useRef<Document | null>(null);
  const meet = useCallback(
    (whole: boolean) => {
      const page = pageOf(frame.current);
      if (page ? !isThere(page) : !whole) return;
      if (!page || met.current !== page) {
        met.current = page;
        setLoads((n) => n + 1);
      }
      if (page && (seen.current === page || !(whole || isDrawn(page)))) return;
      seen.current = page;
      setShows((n) => n + 1);
      window.setTimeout(() => ready.current(), site.curtain ? 0 : 350);
    },
    [site.curtain],
  );
  useEffect(() => {
    const id = window.setInterval(() => meet(false), 120);
    return () => window.clearInterval(id);
  }, [meet]);

  // measured once the block has its height: on the way there the site is out of sight
  useLayoutEffect(() => {
    const e = block.current;
    if (!e || away) return;
    const fit = () => setScale(device === 'desktop' ? e.clientWidth / w : Math.min((e.clientHeight * 0.92) / (h + top + 2 * rim), (e.clientWidth * 0.84) / (w + 2 * rim)));
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(e);
    return () => watch.disconnect();
  }, [device, away, w, h, top, rim]);

  // on another device it is shown from its first screen, or from its curtain
  const shownOn = useRef(device);
  useEffect(() => {
    if (shownOn.current === device) return;
    shownOn.current = device;
    const inside = frame.current?.contentWindow;
    if (!pageOf(frame.current)) return;
    if (site.curtain) inside?.location.reload();
    else inside?.scrollTo({ top: 0, behavior: 'instant' });
  }, [device, site.curtain]);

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
    if (!loads || !page || site.game || site.mac) return;
    const films = filmsOnCanvas(page);
    const wheel = keepWheel(page);
    // these stay with the page for as long as it lives
    if (!prepared.has(page)) {
      prepared.add(page);
      keepPage(page);
      keepMaps(page);
      closeByEscape(page);
      if (!wantsCalm()) cleanTheme(page);
    }
    return () => {
      films();
      wheel();
    };
  }, [loads, site.game, site.mac]);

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

  // the strip with the clock takes the colour of what is under it
  useEffect(() => {
    if (!loads || device === 'desktop') return;
    const look = () => {
      const page = pageOf(frame.current);
      if (!page?.body) return;
      const next = topColour(page, site.top);
      setBar((now) => (now.some((c, i) => Math.abs(c - next[i]) > 1) ? next : now));
    };
    look();
    const id = window.setInterval(look, 250);
    return () => window.clearInterval(id);
  }, [loads, device, site.top]);

  const light = bar[0] * 0.3 + bar[1] * 0.59 + bar[2] * 0.11 > 140;
  const look = { '--k': scale, '--bar': `rgb(${bar.map(Math.round).join(' ')})`, '--on-bar': light ? '#000' : '#fff', '--ground': `url(${asset(`/img/grounds/${site.ground}.webp`)})` } as CSSProperties;
  return (
    <div ref={block} className={styles.block} data-shape={device} data-away={away || undefined} data-ground={changed || device !== 'desktop' || undefined} data-open={!covered || undefined} data-native-cursor style={look} onPointerLeave={(e) => e.pointerType === 'mouse' && setCovered(true)}>
      <div className={styles.body}>
        <div className={styles.glass}>
          {device !== 'desktop' && (
            <div className={styles.status} aria-hidden="true">
              <span>9:41</span>
              <i />
              <svg viewBox="0 0 66 14" fill="currentColor">
                <path d="M0 9h3v4H0zM5 7h3v6H5zM10 4h3v9h-3zM15 1h3v12h-3zM31.500 13l-2.300-2.700a3.500 3.500 0 0 1 4.600 0zM27.500 8.300a6 6 0 0 1 8 0l1.300-1.500a8 8 0 0 0-10.600 0zM24.700 5a10.200 10.200 0 0 1 13.600 0l1.300-1.500a12.200 12.200 0 0 0-16.200 0z" />
                <rect x="44.500" y="1.500" width="18" height="11" rx="3" fill="none" stroke="currentColor" opacity="0.5" />
                <rect x="46" y="3" width="15" height="8" rx="1.800" />
              </svg>
            </div>
          )}
          <iframe
            ref={frame}
            src={site.src}
            title={title}
            width={w}
            height={h + (device === 'desktop' ? 0 : SEAM)}
            onLoad={() => meet(true)}
          />
        </div>
      </div>
      {covered && (
        <button
          type="button"
          className={styles.cover}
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
