import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { useReducedMotion } from 'motion/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useFruit } from '@/theme/FruitContext';
import { rush } from '@/wish/quiet';
import { filmReady } from '@/wish/filmReady';
import { requestWishBuild, warmWish, wishReady } from '@/wish/warm';
import { setCovered, setPassing } from './arrival';
import { scrollStyle } from './calm';
import { JuicePass, type Flow, type PassHandle } from './JuicePass';
import { LoadingBar } from './LoadingBar';

type Go = (to: string, after?: () => void, state?: Passed) => void;
/** `alone`: the project is shown by itself, and closing it leads back to where it was asked for. */
export interface Passed {
  alone?: string;
}

const JuiceContext = createContext<{ go: Go; back: () => void }>({ go: () => undefined, back: () => undefined });

export function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: scrollStyle(), block: 'start' });
}

/** The whole of a project in the middle of the window; one that is taller than the window, from its top, clear of the menu. */
export function centre(row: string) {
  const e = document.getElementById(row);
  if (!e) return;
  const box = e.getBoundingClientRect();
  const room = window.innerHeight - box.height;
  window.scrollTo({ top: window.scrollY + box.top - (room > 0 ? room / 2 : 88), behavior: 'instant' });
}

/** Opening a page, the juice runs down over the screen; going back to where you came from, it runs up again. */
function wayTo(to: string): Flow {
  return to === '/' ? 'up' : 'down';
}

/** Waits until the new page has been drawn and draws evenly: two frames in a row with nothing long between them, five at most. */
const calm = () =>
  new Promise<void>((resolve) => {
    const from = performance.now();
    let last = from;
    let even = 0;
    let frames = 0;
    const look = () => {
      const now = performance.now();
      even = now - last < 24 ? even + 1 : 0;
      last = now;
      frames += 1;
      if (even >= 2 || frames > 4 || now - from > 250) resolve();
      else requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });

/**
 * Full-screen "juice" wipe between pages (every route change). One sheet of fruit-coloured juice runs down the
 * screen in fat drips and on, off its other side, in one movement; the route changes while the screen is covered. About 0.6 s.
 */
export function JuiceProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { pathname, state } = useLocation();
  const opened = !!(state as { open?: string } | null)?.open || pathname.startsWith('/works/');
  const reduce = useReducedMotion();
  const { fruit } = useFruit();
  const busy = useRef(false);
  const wipe = useRef<PassHandle>(null);
  // how far the Wish page has loaded, 0..1; null while no loading bar is shown
  const [loading, setLoading] = useState<number | null>(null);
  const wishLoaded = useRef(new Set<string>());

  const go = useCallback<Go>(
    (to, after, passed) => {
      if (busy.current) return;
      if (to === pathname || (opened && to === '/works')) {
        if (after) return after();
        // already here: the same button brings you back to the top, and puts an opened project away
        if (opened) navigate(to);
        window.scrollTo({ top: 0, behavior: scrollStyle() });
        return;
      }
      if (reduce) {
        navigate(to, { state: passed });
        window.scrollTo(0, 0);
        after?.();
        return;
      }
      busy.current = true;
      void (async () => {
        try {
          const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));
          // Wish is heavy and is fetched only now, on request: the visitor sees a bar fill, and the juice pours when it is full.
          if (to === '/wish' && !wishLoaded.current.has(fruit)) {
            setLoading(0);
            rush(true);
            const from = performance.now();
            const ready = warmWish(fruit, (done) => setLoading((v) => Math.max(v ?? 0, done * 0.7)))
              .then(() => {
                requestWishBuild();
                return Promise.race([wishReady().then(() => true), sleep(5000).then(() => false)]);
              })
              .then(async (drawn) => {
                wishLoaded.current.add(fruit);
                // nothing drawn: no 3D on this machine, and no film to wait for
                if (!drawn) return;
                // the film behind the button is built here too, so the page has nothing left to do once it is seen
                const creep = window.setInterval(() => setLoading((v) => (v === null ? v : v + (0.97 - v) * 0.14)), 200);
                // (on a slow line the page opens without it: it is got ready while the stickers are chosen)
                await Promise.race([filmReady(fruit), sleep(Math.max(600, 7000 - (performance.now() - from)))]);
                window.clearInterval(creep);
              })
              .catch((error: unknown) => console.error(error));
            // a slow or broken connection is not held here for ever
            await Promise.race([ready, sleep(20000)]);
            rush(false);
            setLoading(1);
            await sleep(420);
            // the visitor has gone somewhere else meanwhile (the browser's Back): that is where they stay
            if (window.location.pathname !== pathname) return setLoading(null);
          }
          const warm = to.startsWith('/works') ? import('@/pages/Works').catch(() => undefined) : Promise.resolve();
          setPassing(true);
          await wipe.current?.pass(wayTo(to), async () => {
            await warm;
            setLoading(null);
            setCovered(true);
            // the page is switched while the juice covers everything, and is laid out and painted under it: the frame that takes is not seen
            flushSync(() => navigate(to, { state: passed }));
            window.scrollTo({ top: 0, behavior: 'instant' });
            await calm();
            setCovered(false);
          });
        } catch (error) {
          // whatever went wrong with the juice, the visitor still gets the page
          console.error(error);
          setLoading(null);
          navigate(to, { state: passed });
          wipe.current?.clear();
        } finally {
          setCovered(false);
          setPassing(false);
          rush(false);
          busy.current = false;
        }
        after?.();
      })();
    },
    [navigate, opened, pathname, reduce, fruit],
  );

  // a step back in the history under the juice; the page it leads to puts the project that was read in the middle (see useArrival in App)
  const back = useCallback(
    () => {
      if (busy.current) return;
      busy.current = true;
      const step = () =>
        new Promise<void>((resolve) => {
          const there = () => {
            window.removeEventListener('popstate', there);
            window.clearTimeout(late);
            requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
          };
          const late = window.setTimeout(there, 600);
          window.addEventListener('popstate', there);
          navigate(-1);
        });
      void (async () => {
        try {
          if (reduce) return await step();
          // (two frames of the page that is come back to are waited for in the step itself)
          setPassing(true);
          await wipe.current?.pass('up', step);
        } finally {
          wipe.current?.clear();
          setPassing(false);
          busy.current = false;
        }
      })();
    },
    [navigate, reduce],
  );

  const value = useMemo(() => ({ go, back }), [go, back]);

  return (
    <JuiceContext.Provider value={value}>
      {children}
      <LoadingBar value={loading} />
      <JuicePass ref={wipe} fruit={fruit} />
    </JuiceContext.Provider>
  );
}

export const useJuice = () => useContext(JuiceContext);

/** Navigation helpers: route changes go through the juice wipe, anchors scroll within the home page. */
export function useNav() {
  const { go, back } = useJuice();
  const { pathname } = useLocation();
  return useMemo(
    () => ({
      to: (path: string) => go(path),
      /** One project by itself, and the way back to what led to it: its own row, or the element with the id `from`. */
      details: (path: string, from?: string) => go(path, undefined, { alone: from ?? `row-${path.split('/').pop()}` }),
      back,
      section: (id: string) => {
        if (pathname === '/') scrollToId(id);
        else go('/', () => window.setTimeout(() => scrollToId(id), 60));
      },
    }),
    [go, back, pathname],
  );
}
