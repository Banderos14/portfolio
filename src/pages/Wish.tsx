import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { Texture } from 'three';
import { useNav } from '@/components/Juice';
import { WipeButton } from '@/components/WipeButton';
import { fruits } from '@/theme/fruits';
import { useLang } from '@/i18n';
import type { UiKey } from '@/i18n/ui';
import { useFruit } from '@/theme/FruitContext';
import FruitScene, { preloadFruitModels, type SceneApi } from '@/wish/FruitScene';
import { Juicer } from '@/wish/Juicer';
import type { FruitExport } from '@/wish/FruitScene';
import { playStick } from '@/wish/sound';
import { makeWish } from '@/wish/wishText';
import { loadAllStickerTextures, stickers, stickerUrl } from '@/wish/stickers';
import { signalWishReady } from '@/wish/warm';
import styles from './Wish.module.scss';

// Where each sticker rests until it is picked up: scattered round the fruit, close to it, a little different every time
// you look. Percentages of the stage. Stickers are never used up: after a drop they swing back and can be stuck again.
const SPOTS: Array<[number, number]> = [
  [21, 24],
  [9, 52],
  [24, 76],
  [81, 25],
  [90, 56],
  [78, 79],
];
const spotFor = (i: number) => {
  const [x, y] = SPOTS[i % SPOTS.length];
  return { left: `${x}%`, top: `${y}%` };
};

const ResetIcon = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5" />
  </svg>
);

export default function Wish({ active = true }: { active?: boolean }) {
  const { fruit } = useFruit();
  const { lang, t } = useLang();
  const nav = useNav();
  const apiRef = useRef<SceneApi | null>(null);
  const [textures, setTextures] = useState<Record<string, Texture>>({});
  const [stuck, setStuck] = useState<string[]>([]);
  const [juice, setJuice] = useState<{ data: FruitExport; wish: string; run: number } | null>(null);
  // true once the juice scene has drawn its first frame: the page's own fruit steps aside and the page scrolls up
  const [released, setReleased] = useState(false);
  // true once the film's own fruit is on screen: only then does the page's fruit step aside
  const [fruitGone, setFruitGone] = useState(false);

  // the site's header leaves with the rest of the page, at the moment the button is pressed
  useEffect(() => {
    if (released) document.documentElement.dataset.juicing = '';
    else delete document.documentElement.dataset.juicing;
    return () => {
      delete document.documentElement.dataset.juicing;
    };
  }, [released]);

  const count = stuck.length;
  const fruitName = fruits.find((f) => f.id === fruit)?.name ?? 'Fruit';
  const the = t(`fruit.${fruit}.the` as UiKey);

  useEffect(() => {
    let live = true;
    loadAllStickerTextures().then((all) => {
      if (live) setTextures(all);
    });
    return () => {
      live = false;
    };
  }, []);

  // Tell the juice wipe the page is ready: the fruit is in the scene, the stickers are loaded and a few frames are drawn.
  const loaded = Object.keys(textures).length === stickers.length;
  useEffect(() => {
    let raf = 0;
    let frames = 0;
    const tick = () => {
      if (apiRef.current && loaded && ++frames >= 3) return signalWishReady();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [loaded, fruit]);

  // All three fruits are fetched in the background, so switching between them does not stall.
  useEffect(() => {
    const id = window.setTimeout(() => preloadFruitModels(fruits.map((f) => f.id)), 2500);
    return () => window.clearTimeout(id);
  }, []);

  // The juice film (about 5 MB of models) is fetched once the visitor has stuck a first sticker, or after a long while,
  // so it never competes with the first screen. By the time Get wish is pressed it is usually ready.
  useEffect(() => {
    const id = window.setTimeout(() => {
      import('@/wish/JuiceScene').then((m) => m.preloadJuice(fruit));
    }, count > 0 ? 300 : 9000);
    return () => window.clearTimeout(id);
  }, [fruit, count > 0]);

  // A new fruit starts clean: the previous one's stickers do not carry over.
  useEffect(() => {
    setStuck([]);
    setJuice(null);
    setReleased(false);
    setFruitGone(false);
  }, [fruit]);

  // The page stays built while hidden; leaving it, it goes back to a clean start, as if it were opened afresh.
  useEffect(() => {
    if (active) return;
    apiRef.current?.reset();
    setStuck([]);
    setJuice(null);
    setReleased(false);
    setFruitGone(false);
  }, [active]);

  const reset = () => {
    apiRef.current?.reset();
    setStuck([]);
  };

  const getWish = () => {
    const data = apiRef.current?.exportFruit();
    if (!data) return;
    setFruitGone(false);
    // the page starts to scroll away at once; the film is built while it does, and takes over the fruit when it is ready
    setReleased(true);
    setJuice({ data, wish: makeWish(stuck, lang), run: 1 });
  };

  // Same fruit, same stickers, a different wish, and the juice is made again.
  // Another wish: back to the choice of fruit, with a clean fruit and no stickers, so the next one can be chosen and stuck from scratch.
  const again = () => {
    setJuice(null);
    setReleased(false);
    setFruitGone(false);
    setStuck([]);
    apiRef.current?.reset();
  };

  const hint =
    count === 0
      ? t('wish.dragHint', { fruit: the })
      : t('wish.turnHint', { fruit: the });

  return (
    <main className={styles.wish} data-native-cursor>
      <div className={styles.stage} style={{ visibility: fruitGone ? 'hidden' : 'visible' }}>
        <FruitScene key={fruit} fruit={fruit} apiRef={apiRef} active={active} />
      </div>

      <div className={styles.layer} data-released={released || undefined}>
      <h1 className={styles.title}>
        {t('wish.title')}
      </h1>

      {stickers.map((s, i) => {
        const spot = spotFor(i);
        return (
          <motion.button
            key={`${fruit}-${s.id}`}
            type="button"
            className={styles.sticker}
            style={{ left: spot.left, top: spot.top }}
            initial={{ opacity: 0, scale: 0.4, rotate: s.rotate - 30 }}
            animate={{ opacity: 1, scale: 1, rotate: s.rotate }}
            transition={{ type: 'spring', stiffness: 180, damping: 14, delay: 0.15 + i * 0.07 }}
            whileHover={{ scale: 1.08, rotate: s.rotate + 4 }}
            whileDrag={{ scale: 1.2, rotate: 0, zIndex: 20 }}
            drag
            dragSnapToOrigin
            dragElastic={0.12}
            dragMomentum={false}
            aria-label={t('wish.stickLabel', { label: s.label, fruit: the })}
            onDragEnd={(_, info) => {
              const tex = textures[s.id];
              if (!tex) return;
              const ok = apiRef.current?.attach(info.point.x - window.scrollX, info.point.y - window.scrollY, tex);
              if (ok) {
                playStick();
                setStuck((list) => [...list, s.id]);
              }
            }}
          >
            <img src={stickerUrl(s)} alt="" draggable={false} />
          </motion.button>
        );
      })}

      {count === 0 && (
        <p className={styles.hint} aria-live="polite">
          {hint}
        </p>
      )}

      <AnimatePresence>
        {count > 0 && (
          <motion.div
            key="bar"
            className={styles.bar}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            <WipeButton arrow onClick={getWish}>
              {t('wish.get')}
            </WipeButton>
            <WipeButton onClick={reset} icon={<ResetIcon />}>
              {t('wish.reset')}
            </WipeButton>
          </motion.div>
        )}
      </AnimatePresence>
      </div>

      <AnimatePresence>
        {juice && (
          <Juicer
            key={juice.run}
            fruit={fruit}
            fruitName={fruitName}
            data={juice.data}
            stickerSrcs={stuck.map((id) => stickerUrl(stickers.find((st) => st.id === id) ?? stickers[0]))}
            wish={juice.wish}
            onBack={() => {
              setJuice(null);
              setReleased(false);
              setFruitGone(false);
            }}
            onStart={() => setFruitGone(true)}
            onAgain={again}
            onContact={() => nav.section('contact')}
          />
        )}
      </AnimatePresence>
    </main>
  );
}
