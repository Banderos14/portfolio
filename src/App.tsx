import { lazy, Suspense, useEffect, useState } from 'react';
import { HashRouter, useLocation } from 'react-router-dom';
import { Cursor } from '@/components/Cursor';
import { Header } from '@/components/Header';
import { JuiceProvider } from '@/components/Juice';
import { Preloader } from '@/components/Preloader';
import { ReadyProvider } from '@/components/Ready';
import { LangProvider } from '@/i18n';
import { FruitProvider, useFruit } from '@/theme/FruitContext';
import { warmWish, warmWishWhenIdle } from '@/wish/warm';
import Home from '@/pages/Home';

// Three.js is only needed on the Wish page, so it loads on demand.
const Works = lazy(() => import('@/pages/Works'));
const Wish = lazy(() => import('@/pages/Wish'));

/** Fetch the Wish page's code and the current fruit's model in the background while the visitor is on another page. */
function WarmWish() {
  const { fruit } = useFruit();
  useEffect(() => warmWishWhenIdle(fruit), [fruit]);
  return null;
}

/**
 * The landing page, Work and Wish stay mounted (hidden) while another page is open, so going to either is one switch of
 * display and not a rebuild of the whole page under the juice. Wish is built hidden once its model is in.
 */
function Pages() {
  const { pathname } = useLocation();
  const onWorks = pathname === '/works';
  const onWish = pathname === '/wish';
  // Work is built once, a moment after the page opens (or when first visited), and then only shown and hidden.
  const [worksBuilt, setWorksBuilt] = useState(false);
  useEffect(() => {
    if (onWorks) return setWorksBuilt(true);
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    const run = () => setWorksBuilt(true);
    if (w.requestIdleCallback) w.requestIdleCallback(run, { timeout: 6000 });
    else window.setTimeout(run, 3000);
  }, [onWorks]);
  // Wish is built hidden once its code and model are in, so opening it is a switch, not a build under the juice.
  const { fruit } = useFruit();
  const [wishBuilt, setWishBuilt] = useState(false);
  useEffect(() => {
    if (onWish) return setWishBuilt(true);
    if (wishBuilt) return;
    let live = true;
    const id = window.setTimeout(() => {
      warmWish(fruit)
        .catch(() => undefined)
        .then(() => live && setWishBuilt(true));
    }, 4000);
    return () => {
      live = false;
      window.clearTimeout(id);
    };
  }, [onWish, wishBuilt, fruit]);
  const hide = (hidden: boolean) => (hidden ? { style: { display: 'none' }, 'aria-hidden': true } : {});
  return (
    <>
      <div {...hide(onWorks || onWish)}>
        <Home />
      </div>
      {worksBuilt && (
        <div {...hide(!onWorks)}>
          <Suspense fallback={null}>
            <Works />
          </Suspense>
        </div>
      )}
      {wishBuilt && (
        <div {...hide(!onWish)}>
          <Suspense fallback={null}>
            <Wish active={onWish} />
          </Suspense>
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <FruitProvider>
      <LangProvider>
      <HashRouter>
        <ReadyProvider>
          <JuiceProvider>
            <WarmWish />
            <Cursor />
            <Preloader />
            <Header />
            <Pages />
          </JuiceProvider>
        </ReadyProvider>
      </HashRouter>
      </LangProvider>
    </FruitProvider>
  );
}
