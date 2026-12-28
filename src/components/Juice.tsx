import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { useReducedMotion } from 'motion/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useFruit } from '@/theme/FruitContext';
import { requestWishBuild, warmWish, wishReady } from '@/wish/warm';
import { scrollStyle } from './calm';
import { JuiceWipe, type Flow, type WipeHandle } from './JuiceWipe';
import { LoadingBar } from './LoadingBar';

type Go = (to: string, after?: () => void) => void;

const JuiceContext = createContext<Go>(() => undefined);

export function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: scrollStyle(), block: 'start' });
}

/** Opening a page, the juice runs down over the screen; going back to where you came from, it runs up again. */
function wayTo(from: string, to: string): Flow {
  if (to === '/') return 'up';
  return from.startsWith('/works/') && to === '/works' ? 'up' : 'down';
}

/**
 * Full-screen "juice" wipe between pages (every route change). One sheet of fruit-coloured juice runs down the screen ending in fat drips
 * with a few seeds; the route changes while the screen is covered, then the juice runs off the bottom. About 0.85 s.
 */
export function JuiceProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { pathname, state } = useLocation();
  const opened = !!(state as { open?: string } | null)?.open;
  const reduce = useReducedMotion();
  const { fruit } = useFruit();
  const busy = useRef(false);
  const wipe = useRef<WipeHandle>(null);
  // how far the Wish page has loaded, 0..1; null while no loading bar is shown
  const [loading, setLoading] = useState<number | null>(null);
  const wishLoaded = useRef(new Set<string>());

  const go = useCallback<Go>(
    (to, after) => {
      if (busy.current) return;
      if (to === pathname) {
        if (after) return after();
        // already here: the same button brings you back to the top, and puts an opened project away
        if (opened) navigate(to);
        window.scrollTo({ top: 0, behavior: scrollStyle() });
        return;
      }
      if (reduce) {
        navigate(to);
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
            const ready = warmWish(fruit, (done) => setLoading((v) => Math.max(v ?? 0, done)))
              .then(() => {
                requestWishBuild();
                return Promise.race([wishReady(), sleep(5000)]);
              })
              .then(() => wishLoaded.current.add(fruit))
              .catch((error: unknown) => console.error(error));
            // a slow or broken connection is not held here for ever
            await Promise.race([ready, sleep(20000)]);
            setLoading(1);
            await sleep(350);
          }
          const warm = to.startsWith('/works') ? import('@/pages/Works').catch(() => undefined) : Promise.resolve();
          const dir = wayTo(pathname, to);
          await Promise.all([wipe.current?.cover(300, dir), warm]);
          setLoading(null);
          // the page is switched in the very frame the juice closes, and the juice starts to leave at once: no pause
          flushSync(() => navigate(to));
          window.scrollTo({ top: 0, behavior: 'instant' });
          await wipe.current?.reveal(400);
          wipe.current?.set(false);
        } catch (error) {
          // whatever went wrong with the juice, the visitor still gets the page
          console.error(error);
          setLoading(null);
          navigate(to);
          wipe.current?.set(false);
        } finally {
          busy.current = false;
        }
        after?.();
      })();
    },
    [navigate, opened, pathname, reduce, fruit],
  );

  const value = useMemo(() => go, [go]);

  return (
    <JuiceContext.Provider value={value}>
      {children}
      <LoadingBar value={loading} />
      <JuiceWipe ref={wipe} fruit={fruit} z={1000} />
    </JuiceContext.Provider>
  );
}

export const useJuice = () => useContext(JuiceContext);

/** Navigation helpers: route changes go through the juice wipe, anchors scroll within the home page. */
export function useNav() {
  const go = useJuice();
  const { pathname } = useLocation();
  return useMemo(
    () => ({
      to: (path: string) => go(path),
      section: (id: string) => {
        if (pathname === '/') scrollToId(id);
        else go('/', () => window.setTimeout(() => scrollToId(id), 60));
      },
    }),
    [go, pathname],
  );
}
