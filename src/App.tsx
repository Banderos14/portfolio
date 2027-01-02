import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { MotionConfig } from 'motion/react';
import { BrowserRouter, useLocation, useNavigationType } from 'react-router-dom';
import { Cursor } from '@/components/Cursor';
import { Failed } from '@/components/Failed';
import { Guard } from '@/components/Guard';
import { Header } from '@/components/Header';
import { centre, JuiceProvider, type Passed } from '@/components/Juice';
import { answerPresses } from '@/components/press';
import { Preloader } from '@/components/Preloader';
import { ReadyProvider, useReady } from '@/components/Ready';
import { again } from '@/components/recover';
import { LangProvider, useT } from '@/i18n';
import { useContent } from '@/i18n/content';
import { FruitProvider } from '@/theme/FruitContext';
import { onWishWanted, wishWanted } from '@/wish/warm';
import Home from '@/pages/Home';

// Three.js is only needed on the Wish page, so it loads on demand.
const Works = lazy(() => again(() => import('@/pages/Works')));
const Wish = lazy(() => again(() => import('@/pages/Wish')));
const Terms = lazy(() => again(() => import('@/pages/Terms')));

/**
 * The pages share one window scroll, so each visit's place is remembered here: a new page opens at its top, Back and Forward
 * return to where the visitor was. The tab gets the page's own name, and the focus goes to its heading, so a screen reader
 * says where it is and the keyboard carries on from there.
 */
function useArrival() {
  const { key: step, pathname, state } = useLocation();
  // an address typed by hand has no key of its own
  const key = step === 'default' ? pathname : step;
  const open = !!(state as { open?: string } | null)?.open || pathname.startsWith('/works/');
  const how = useNavigationType();
  const places = useRef(new Map<string, number>());
  const here = useRef<string | null>(null);
  // a project opened by itself from the landing page: the row there that led to it
  const alone = (state as Passed | null)?.alone;
  const was = useRef({ pathname, open, alone });

  useEffect(() => {
    const keep = () => {
      if (here.current) places.current.set(here.current, window.scrollY);
    };
    window.addEventListener('scroll', keep, { passive: true });
    return () => window.removeEventListener('scroll', keep);
  }, []);

  useLayoutEffect(() => {
    const first = here.current === null;
    if (here.current === key) return;
    here.current = key;
    // a project lifted out of the Work board, or put back: the same page, and the board looks after its own place
    const sameBoard = was.current.pathname.startsWith('/works') && pathname.startsWith('/works') && (open || was.current.open);
    const row = pathname === '/' && was.current.alone;
    was.current = { pathname, open, alone };
    if (first || sameBoard) return;
    window.scrollTo({ top: how === 'POP' ? (places.current.get(key) ?? 0) : 0, behavior: 'instant' });
    if (row && how === 'POP') centre(row);
    // back at the row that led away: the keyboard goes on from it
    const led = row && how === 'POP' ? document.getElementById(row)?.querySelector<HTMLElement>('h3 a, button[aria-expanded]') : null;
    if (led) return led.focus({ preventScroll: true });
    const heading = [...document.querySelectorAll<HTMLElement>('main h1')].find((h) => h.checkVisibility?.({ visibilityProperty: true }) ?? h.offsetParent);
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }, [key, how, open, pathname, alone]);

  const t = useT();
  const { projects } = useContent();
  useEffect(() => {
    const project = projects.find((p) => pathname === `/works/${p.slug}`);
    const name = project?.title ?? (pathname.startsWith('/works') ? t('sec.work') : pathname === '/wish' ? t('wish.title') : pathname === '/terms' ? t('terms.title') : null);
    document.title = name ? `${name} · Anton Shyshenko` : t('meta.title');
  }, [pathname, projects, t]);
}

/**
 * The landing page, Work and Wish stay mounted (hidden) while another page is open, so going to either is one switch of
 * display and not a rebuild of the whole page under the juice. Wish is built hidden once its model is in.
 */
function Pages() {
  useEffect(answerPresses, []);
  const { pathname } = useLocation();
  useArrival();
  const onWorks = pathname.startsWith('/works');
  const onWish = pathname === '/wish';
  const onTerms = pathname === '/terms';
  // Work is built once, a moment after the page opens (or when first visited), and then only shown and hidden. On a slow line it does not
  // take anything from the first screen.
  const opened = useReady().ready;
  const [worksBuilt, setWorksBuilt] = useState(false);
  useEffect(() => {
    if (onWorks) return setWorksBuilt(true);
    if (!opened) return;
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    const run = () => setWorksBuilt(true);
    if (w.requestIdleCallback) w.requestIdleCallback(run, { timeout: 6000 });
    else window.setTimeout(run, 3000);
  }, [onWorks, opened]);
  // Nothing of Wish exists until it is asked for; then it is built hidden, behind the loading bar, and kept.
  const wanted = useSyncExternalStore(onWishWanted, wishWanted);
  const [visited, setVisited] = useState(false);
  useEffect(() => {
    if (onWish) setVisited(true);
  }, [onWish]);
  // (hidden by visibility, not display: a canvas with no size never draws, and the loading bar waits for its first frame)
  const wishBuilt = wanted || visited || onWish;
  const hide = (hidden: boolean) => (hidden ? { style: { display: 'none' }, 'aria-hidden': true } : {});
  return (
    <>
      <div {...hide(onWorks || onWish || onTerms)}>
        <Home />
      </div>
      {worksBuilt && (
        <div {...hide(!onWorks)}>
          <Guard fallback={onWorks ? <Failed /> : null} resetKey={pathname}>
            <Suspense fallback={null}>
              <Works />
            </Suspense>
          </Guard>
        </div>
      )}
      {onTerms && (
        <Guard fallback={<Failed />} resetKey={pathname}>
          <Suspense fallback={null}>
            <Terms />
          </Suspense>
        </Guard>
      )}
      {wishBuilt && (
        <div {...(onWish ? {} : { style: { position: 'fixed', inset: 0, visibility: 'hidden', pointerEvents: 'none' } as const, 'aria-hidden': true })}>
          <Guard fallback={onWish ? <Failed /> : null} resetKey={pathname}>
            <Suspense fallback={null}>
              <Wish active={onWish} />
            </Suspense>
          </Guard>
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <FruitProvider>
      <LangProvider>
      {/* a new address is shown at once: put off as a transition, it would come late under the juice */}
      <BrowserRouter useTransitions={false}>
        <MotionConfig reducedMotion="user">
        <ReadyProvider>
          <JuiceProvider>
            <Cursor />
            <Preloader />
            <Header />
            <Pages />
          </JuiceProvider>
        </ReadyProvider>
        </MotionConfig>
      </BrowserRouter>
      </LangProvider>
    </FruitProvider>
  );
}
