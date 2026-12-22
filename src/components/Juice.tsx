import { createContext, useCallback, useContext, useMemo, useRef, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { useReducedMotion } from 'motion/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useFruit } from '@/theme/FruitContext';
import { warmWish, wishReady } from '@/wish/warm';
import { JuiceWipe, type WipeHandle } from './JuiceWipe';

type Go = (to: string, after?: () => void) => void;

const JuiceContext = createContext<Go>(() => undefined);

export function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * Full-screen "juice" wipe between pages (every route change). One sheet of fruit-coloured juice runs down the screen ending in fat drips
 * with a few seeds; the route changes while the screen is covered, then the juice runs off the bottom. About 0.85 s.
 */
export function JuiceProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  const { fruit } = useFruit();
  const busy = useRef(false);
  const wipe = useRef<WipeHandle>(null);

  const go = useCallback<Go>(
    (to, after) => {
      if (busy.current) return;
      if (to === pathname) {
        after?.();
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
        // The juice covers the screen fast; while it does, the next page's code and models are fetched, so nothing
        // loads in front of the visitor. A slow connection waits under the juice, but never longer than a moment.
        const warm = to === '/wish' ? Promise.race([warmWish(fruit).catch(() => undefined), new Promise((r) => window.setTimeout(r, 1800))]) : to === '/works' ? import('@/pages/Works').catch(() => undefined) : Promise.resolve();
        // going back to the landing page the pour runs the other way: the same juice, turned upside down
        const dir = to === '/' && pathname === '/wish' ? 'up' : 'down';
        await Promise.all([wipe.current?.cover(300, dir), warm]);
        // Wish is built and drawn already (hidden); only if it is not yet is the juice held, and never for long
        if (to === '/wish') await Promise.race([wishReady(), new Promise((r) => window.setTimeout(r, 1200))]);
        // the page is switched in the very frame the juice closes, and the juice starts to leave at once: no pause
        flushSync(() => navigate(to));
        window.scrollTo({ top: 0, behavior: 'instant' });
        await wipe.current?.reveal(400);
        wipe.current?.set(false);
        busy.current = false;
        after?.();
      })();
    },
    [navigate, pathname, reduce, fruit],
  );

  const value = useMemo(() => go, [go]);

  return (
    <JuiceContext.Provider value={value}>
      {children}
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
