import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useLocation } from 'react-router-dom';
import { useFruit } from '@/theme/FruitContext';
import { useT } from '@/i18n';
import { warmWish } from '@/wish/warm';
import { useReady } from './Ready';
import { JuiceWipe, type WipeHandle } from './JuiceWipe';
import styles from './Preloader.module.scss';

/**
 * Opening: a white screen, juice rises from the bottom like a glass filling to about a third; the surface plays there
 * with the name on it while the page gets ready (fonts, and on the Wish page its 3D code and model); then it fills to
 * the top, and the whole thing, name and all, slides up and off the screen, uncovering the site. The juice never runs
 * down here: that is only for Wish <-> Home.
 */
export function Preloader() {
  const { setReady } = useReady();
  const { fruit } = useFruit();
  const t = useT();
  const slogan = t('loading.slogan');
  const reduce = useReducedMotion();
  const { pathname } = useLocation();
  const [gone, setGone] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const wipe = useRef<WipeHandle>(null);
  const start = useRef(pathname);

  useEffect(() => {
    if (reduce) {
      setReady(true);
      setGone(true);
      return;
    }
    let live = true;
    void (async () => {
      const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));
      const began = performance.now();
      const fonts = document.fonts?.ready ?? Promise.resolve();
      const warm = start.current === '/wish' ? warmWish(fruit).catch(() => undefined) : Promise.resolve();
      // the glass fills to about a third, and the surface plays there with the name on it while the page gets ready
      // underneath (never longer than 2.2 s); then it fills to the top and the site simply opens.
      const ready = Promise.race([Promise.all([fonts, warm]), sleep(2200)]);
      // the word is drawn in the display font, so have it before the first drop shows
      await Promise.race([document.fonts?.load('700 64px Archivo', 'ANTON') ?? Promise.resolve(), sleep(500)]).catch(() => undefined);
      void document.fonts?.load("500 20px 'Schibsted Grotesk', 'Golos Text'", slogan).catch(() => undefined);
      await wipe.current?.rise(0.62, 1300);
      // whoever has waited for the page itself on a slow line does not wait for the show as well
      await wipe.current?.hold(ready, Math.max(120, 800 - Math.max(0, began - 900)));
      await wipe.current?.rise(1, 550, true);
      if (!live) return;
      setLeaving(true);
      setReady(true); // the landing starts as the juice, and the name with it, slides off the top
      await wipe.current?.exitUp(750);
      if (live) setGone(true);
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce, setReady]);

  if (gone) return null;

  return (
    <motion.div role="status" aria-label={t('loading')} className={styles.root} style={leaving ? { background: 'transparent' } : undefined}>
      <JuiceWipe ref={wipe} fruit={fruit} z={1} label="ANTON" under={slogan} />
    </motion.div>
  );
}
