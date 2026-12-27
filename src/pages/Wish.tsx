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
import { startRelease } from '@/wish/release';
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
  // The film. It is built, unseen, as soon as there is a sticker on the fruit, and handed the finished fruit when the button is pressed.
  const [film, setFilm] = useState<{ data: FruitExport; wish: string; srcs: string[] } | null>(null);
  // true from the press of the button: the page leaves and the film may start
  const [released, setReleased] = useState(false);
  // true once the film's own fruit is on screen: only then does the page's fruit step aside
  const [fruitGone, setFruitGone] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const undoRelease = useRef<() => void>(() => undefined);

  /** Back to the page as it was before the button: the fruit in its place, no film. */
  const settle = () => {
    undoRelease.current();
    undoRelease.current = () => undefined;
    setFilm(null);
    setReleased(false);
    setFruitGone(false);
  };

  // the site's header leaves with the rest of the page, at the moment the button is pressed
  useEffect(() => {
    if (!released) return;
    const chrome = document.querySelectorAll('[data-chrome]');
    document.documentElement.dataset.juicing = '';
    chrome.forEach((el) => el.setAttribute('inert', ''));
    return () => {
      delete document.documentElement.dataset.juicing;
      chrome.forEach((el) => el.removeAttribute('inert'));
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

  // The film's code and models are fetched as soon as the fruit is on screen: by the first sticker they are usually in.
  useEffect(() => {
    if (!active || !loaded) return;
    const id = window.setTimeout(() => {
      import('@/wish/JuiceScene').then((m) => m.preloadJuice(fruit)).catch(() => undefined);
    }, 400);
    return () => window.clearTimeout(id);
  }, [fruit, active, loaded]);

  // A new fruit starts clean: the previous one's stickers do not carry over.
  useEffect(() => {
    setStuck([]);
    settle();
  }, [fruit]);

  // The page stays built while hidden; leaving it, it goes back to a clean start, as if it were opened afresh.
  useEffect(() => {
    if (active) return;
    apiRef.current?.reset();
    setStuck([]);
    settle();
  }, [active]);

  const stick = (id: string, x: number, y: number) => {
    const tex = textures[id];
    if (!tex || !apiRef.current?.attach(x, y, tex)) return;
    playStick();
    setStuck((list) => [...list, id]);
  };
  // a tap, a click or Enter sticks one too, each a little way round the middle of the fruit so they do not pile up
  const dragged = useRef(false);
  const stickNearMiddle = (id: string) => {
    const box = stage.current?.getBoundingClientRect();
    if (!box) return;
    const turn = count * 2.4;
    const away = count === 0 ? 0 : Math.min(box.width, box.height) * 0.16;
    stick(id, box.left + box.width / 2 + Math.cos(turn) * away, box.top + box.height / 2 + Math.sin(turn) * away);
  };

  const reset = () => {
    apiRef.current?.reset();
    setStuck([]);
    setFilm(null);
  };

  const takeFruit = () => {
    const data = apiRef.current?.exportFruit();
    if (!data) return false;
    setFilm({ data, wish: makeWish(stuck, lang), srcs: stuck.map((id) => stickerUrl(stickers.find((st) => st.id === id) ?? stickers[0])) });
    return true;
  };

  // Build the film behind the page once the first sticker is on and its wobble is over, so the button starts it at once.
  const prepare = count > 0 && active && !released && !film;
  useEffect(() => {
    if (!prepare) return;
    const id = window.setTimeout(takeFruit, 700);
    return () => window.clearTimeout(id);
  }, [prepare]);

  const getWish = () => {
    if (released || !stage.current || !takeFruit()) return;
    // the fruit lets go of the floor and the page scrolls away at once; the film takes the fruit over a moment later
    undoRelease.current = startRelease(stage.current);
    setReleased(true);
  };

  // Another wish: back to the choice of fruit, with a clean fruit and no stickers, so the next one can be chosen and stuck from scratch.
  const again = () => {
    settle();
    setStuck([]);
    apiRef.current?.reset();
  };

  const hint =
    count === 0
      ? t('wish.dragHint', { fruit: the })
      : t('wish.turnHint', { fruit: the });

  return (
    <main className={styles.wish} data-native-cursor>
      {/* never set to 'visible': that would show the fruit through the hidden, prebuilt page, on top of another one */}
      <div ref={stage} className={styles.stage} style={fruitGone ? { visibility: 'hidden' } : undefined}>
        <FruitScene key={fruit} fruit={fruit} apiRef={apiRef} active={active} />
      </div>

      <div className={styles.layer} data-released={released || undefined} {...(released ? { inert: '' } : {})}>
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
              stick(s.id, info.point.x - window.scrollX, info.point.y - window.scrollY);
              // the click that ends a drag comes right after it
              window.setTimeout(() => {
                dragged.current = false;
              }, 0);
            }}
            onDragStart={() => {
              dragged.current = true;
            }}
            onClick={() => !dragged.current && stickNearMiddle(s.id)}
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
        {film && (
          <Juicer
            key="film"
            go={released}
            fruit={fruit}
            fruitName={fruitName}
            data={film.data}
            stickerSrcs={film.srcs}
            wish={film.wish}
            onBack={settle}
            onStart={() => setFruitGone(true)}
            onAgain={again}
            onContact={() => nav.section('contact')}
          />
        )}
      </AnimatePresence>
    </main>
  );
}
