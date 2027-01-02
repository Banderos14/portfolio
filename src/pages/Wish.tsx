import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { AnimatePresence, motion, type MotionStyle } from 'motion/react';
import type { Texture } from 'three';
import { useNav } from '@/components/Juice';
import { Guard } from '@/components/Guard';
import { again as askAgain, renewIfOutdated, useTries } from '@/components/recover';
import { useTouch } from '@/components/screens';
import { WipeButton } from '@/components/WipeButton';
import { fruits, type FruitId } from '@/theme/fruits';
import { useLang } from '@/i18n';
import type { UiKey } from '@/i18n/ui';
import { useFruit } from '@/theme/FruitContext';
import FruitScene, { forgetFruitModel, type SceneApi } from '@/wish/FruitScene';
import { Juicer } from '@/wish/Juicer';
import type { FruitExport } from '@/wish/FruitScene';
import { onRush, quietFor, rushed } from '@/wish/quiet';
import { startRelease } from '@/wish/release';
import { armFilmSound, playOff, playStick, prepareSounds, sleepSound, stopFilmSound, wakeSound } from '@/wish/sound';
import { findRecipe, type Recipe } from '@/wish/recipes';
import { features, listFeatures, wishOf } from '@/wish/wishText';
import { setOrder } from '@/wish/order';
import { stickerOf, stickers, type StickerId } from '@/wish/stickerData';
import { loadAllStickerTextures } from '@/wish/stickers';
import { signalWishReady } from '@/wish/warm';
import { TouchSticker } from '@/wish/TouchSticker';
import { WishWords } from '@/wish/WishWords';
import { WornSheet } from '@/wish/WornSheet';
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
  return { '--x': `${x}%`, '--y': `${y}%` };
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
  const touch = useTouch();
  const apiRef = useRef<SceneApi | null>(null);
  const [textures, setTextures] = useState<Record<string, Texture>>({});
  const [stuck, setStuck] = useState<StickerId[]>([]);
  // The film. It is built once, unseen, while the page rests after opening, then kept: it is handed the finished fruit when the
  // button is pressed and wound back afterwards. Another fruit changes only what is in it.
  const [film, setFilm] = useState<{ fruit: FruitId; data: FruitExport; wish: string; gold: Recipe | null } | null>(null);
  const filmLang = useRef(lang);
  // true from the press of the button: the page leaves and the film may start
  const [released, setReleased] = useState(false);
  // true once the film's own fruit is on screen: only then does the page's fruit step aside
  const [fruitGone, setFruitGone] = useState(false);
  // the pointer (or the keyboard) is on the button: the fruit and the stickers get ready
  const [poised, setPoised] = useState(false);
  const poise = (on: boolean) => {
    apiRef.current?.poise(on);
    setPoised(on);
  };
  const stage = useRef<HTMLDivElement>(null);
  const undoRelease = useRef<() => void>(() => undefined);

  // The film, and the fruit on the page: whichever does not come in is asked for again, unseen. If the film never comes, the wish is told in words.
  const filmTries = useTries(() => import('@/wish/JuiceScene').then((m) => m.forgetJuice(fruit)).catch(() => undefined));
  const fruitTries = useTries(() => forgetFruitModel(fruit));
  const inWords = released && filmTries.over;
  const noFruit = fruitTries.over;
  const plainWish = useMemo(() => wishOf([], fruit, lang), [fruit, lang]);

  /** Back to the page as it was before the button: the fruit in its place, no film. */
  const settle = () => {
    undoRelease.current();
    undoRelease.current = () => undefined;
    stopFilmSound();
    setReleased(false);
    setFruitGone(false);
    poise(false);
    filmTries.calm();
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
    askAgain(loadAllStickerTextures)
      .then((all) => {
        if (live) setTextures(all);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  // the loading bar is on screen: everything is got ready at once, the film too
  const rush = useSyncExternalStore(onRush, rushed);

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

  // the first sticker should not wait for its sound to be made
  useEffect(() => {
    const id = window.setTimeout(prepareSounds, rushed() ? 0 : 600);
    return () => window.clearTimeout(id);
  }, []);
  const here = useRef(active);
  here.current = active;
  // a phone is only heard once it has been touched
  useEffect(() => {
    if (!active) return;
    // (opened by its address, there was no tap before; what the touch itself does is painted first)
    const soon = () => void window.setTimeout(wakeSound, 120);
    window.addEventListener('touchend', soon, { passive: true });
    return () => {
      window.removeEventListener('touchend', soon);
      // once the juice has run off
      window.setTimeout(() => !here.current && sleepSound(), 2500);
    };
  }, [active]);

  // The film's code and models are fetched as soon as the fruit is on screen: by the first sticker they are usually in.
  useEffect(() => {
    if (!(active || rush) || !loaded) return;
    const id = window.setTimeout(() => {
      import('@/wish/JuiceScene').then((m) => m.preloadJuice(fruit)).catch(() => undefined);
    }, rush ? 0 : 400);
    return () => window.clearTimeout(id);
  }, [fruit, active, loaded, rush]);

  // A new fruit starts clean: the previous one's stickers do not carry over.
  useEffect(() => {
    setStuck([]);
    settle();
    fruitTries.calm();
  }, [fruit]);

  // A file is missing: perhaps a new version of the site has come out since this tab was opened. Nothing is lost yet, so the page may open afresh.
  const missing = filmTries.n > 0 || filmTries.over;
  useEffect(() => {
    if (missing && active && !released && !count) void renewIfOutdated();
    // (only as it turns out, not whenever the last sticker is taken off)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missing, active]);
  useEffect(() => {
    if (inWords) stopFilmSound();
  }, [inWords]);
  // no 3D on this machine: there is nothing for the loading bar to wait for
  useEffect(() => {
    if (noFruit) signalWishReady();
  }, [noFruit]);

  // The page stays built while hidden; leaving it, it goes back to a clean start, as if it were opened afresh.
  useEffect(() => {
    if (active) return;
    apiRef.current?.reset();
    setStuck([]);
    settle();
  }, [active]);

  const stick = (id: StickerId, x: number, y: number) => {
    const tex = textures[id];
    // (not onto a fruit that is just leaving)
    if (!tex || apiRef.current?.fruit !== fruit || !apiRef.current.attach(x, y, tex)) return false;
    playStick();
    setStuck((list) => [...list, id]);
    return true;
  };
  /** Take one off again: a tap on it, on the fruit or in the row over the button. */
  const peel = (n: number) => {
    if (released) return;
    apiRef.current?.detach(n);
    playOff();
    setStuck((list) => list.filter((_, i) => i !== n));
  };
  // a tap, a click or Enter sticks one too, each a little way round the middle of the fruit so they do not pile up
  const dragged = useRef(false);
  const stickNearMiddle = (id: StickerId) => {
    const box = stage.current?.getBoundingClientRect();
    if (!box) return;
    const turn = count * 2.4;
    const away = count === 0 ? 0 : Math.min(box.width, box.height) * (box.height < 500 ? 0.1 : 0.16);
    stick(id, box.left + box.width / 2 + Math.cos(turn) * away, box.top + box.height / 2 + Math.sin(turn) * away);
  };

  const reset = () => {
    playOff();
    apiRef.current?.reset();
    setStuck([]);
    poise(false);
  };

  const takeFruit = () => {
    const data = apiRef.current?.exportFruit();
    if (!data) return false;
    filmLang.current = lang;
    const gold = findRecipe(stuck);
    setFilm({ fruit, data, gold, wish: wishOf(stuck, fruit, lang) });
    return true;
  };

  // Build the film behind the loading bar, or (another fruit, another language) while nobody is touching the page, so neither the stickers nor the button have to wait for it.
  const built = film?.fruit === fruit && filmLang.current === lang;
  useEffect(() => {
    if (built || !(active || rush) || !loaded || released) return;
    const start = performance.now();
    const id = window.setInterval(() => {
      const waited = performance.now() - start;
      // a hand that never rests does not put it off for ever
      if (rush || (waited > 900 && quietFor(500)) || waited > 6000) takeFruit();
    }, rush ? 30 : 120);
    return () => window.clearInterval(id);
  }, [built, active, rush, loaded, released, fruit, lang, stuck]);

  const getWish = () => {
    if (released || !stage.current || !takeFruit()) return;
    // the fruit lets go of the floor and the page scrolls away at once; the film takes the fruit over a moment later
    armFilmSound(fruit);
    undoRelease.current = startRelease(stage.current);
    setReleased(true);
    filmTries.hurry();
  };

  // Another wish: back to the choice of fruit, with a clean fruit and no stickers, so the next one can be chosen and stuck from scratch.
  const again = () => {
    settle();
    setStuck([]);
    apiRef.current?.reset();
  };

  // the can goes to Anton in plain words, a golden one too: the contact form opens with them written in
  const send = () => {
    if (count > 0) setOrder({ stickers: [...new Set(stuck)] });
    nav.section('contact');
  };

  // the film is a large thing to go through: a sticker more on the fruit is no reason to
  const failed = filmTries.fail;
  const tryNo = filmTries.n;
  const act = useRef({ settle, again, send });
  act.current = { settle, again, send };
  const juicer = useMemo(
    () =>
      film && (
        // a part of the film that did not come in takes nothing away from the page itself
        <Guard resetKey={`${film.fruit}-${tryNo}`} onError={failed}>
          <Juicer
            go={released}
            fruit={film.fruit}
            fruitName={fruitName}
            data={film.data}
            wish={film.wish}
            gold={film.gold}
            onBack={() => act.current.settle()}
            onStart={() => setFruitGone(true)}
            onAgain={() => act.current.again()}
            onContact={() => act.current.send()}
          />
        </Guard>
      ),
    [film, released, fruitName, tryNo, failed],
  );

  // What was pressed is often gone after the press: the keyboard goes on from the page's title, or in the film from its first button, and not from nowhere.
  const page = useRef<HTMLElement>(null);
  const none = count === 0;
  const settled = useRef(false);
  useEffect(() => {
    if (!settled.current) return void (settled.current = true);
    // (under a finger there is no keyboard to go on, and Safari would show the button as chosen)
    if (!active || touch) return;
    const id = window.setTimeout(() => {
      if (document.activeElement && document.activeElement !== document.body && !document.activeElement.closest('[inert]')) return;
      const next = released ? [...(page.current?.querySelectorAll<HTMLElement>('button') ?? [])].find((b) => !b.closest('[inert]')) : page.current?.querySelector<HTMLElement>('h1');
      if (next?.localName === 'h1') next.tabIndex = -1;
      next?.focus({ preventScroll: true });
    }, 400);
    return () => window.clearTimeout(id);
  }, [released, none, active, touch]);

  return (
    <main ref={page} className={styles.wish}>
      <WornSheet />
      {/* never set to 'visible': that would show the fruit through the hidden, prebuilt page, on top of another one */}
      <div ref={stage} className={styles.stage} style={fruitGone || inWords ? { visibility: 'hidden' } : undefined}>
        <Guard
          resetKey={`${fruit}-${fruitTries.n}`}
          onError={(error) => {
            setStuck([]);
            fruitTries.fail(error);
          }}
        >
          <FruitScene fruit={fruit} apiRef={apiRef} onSticker={peel} active={active && !fruitGone} />
        </Guard>
      </div>

      <div className={styles.layer} data-released={released || undefined} data-poised={poised || undefined} {...(released ? { inert: '' } : {})}>
      <h1 className={styles.title}>
        {t('wish.title')}
      </h1>

      {!noFruit && stickers.map((s, i) => {
        const spot = spotFor(i);
        const label = t('wish.stickLabel', { label: features[lang][s.id], fruit: the });
        if (touch) return <TouchSticker key={s.id} sticker={s} className={styles.sticker} style={{ ...spot, '--i': i, '--k': s.scale } as CSSProperties} label={label} onDrop={(x, y) => stick(s.id, x, y)} onTap={() => stickNearMiddle(s.id)} />;
        return (
          <motion.button
            key={s.id}
            type="button"
            className={styles.sticker}
            style={{ ...spot, '--i': i, '--k': s.scale } as MotionStyle}
            initial={{ opacity: 0, scale: 0.4, rotate: s.rotate - 30 }}
            animate={{ opacity: 1, scale: 1, rotate: s.rotate }}
            transition={{ type: 'spring', stiffness: 180, damping: 14, delay: 0.15 + i * 0.07 }}
            whileHover={{ scale: 1.08, rotate: s.rotate + 4 }}
            whileDrag={{ scale: 1.2, rotate: 0, zIndex: 20 }}
            drag
            dragSnapToOrigin
            dragElastic={0.12}
            dragMomentum={false}
            aria-label={label}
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
            <img src={s.src} alt="" draggable={false} />
          </motion.button>
        );
      })}

      {count === 0 && !noFruit && (
        <p className={styles.hint} aria-live="polite">
          {t('wish.dragHint', { fruit: the })}
        </p>
      )}

      <AnimatePresence>
        {count > 0 && (
          <motion.div
            key="bar"
            className={styles.bar}
            data-ready
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* what is on the fruit, in order. A tap takes one off. */}
            <ul className={styles.used}>
              {stuck.map((id, i) => {
                const label = features[lang][id];
                return (
                  <li key={`${id}-${stuck.slice(0, i).filter((x) => x === id).length}`}>
                    <button type="button" onClick={() => peel(i)} aria-label={t('wish.peel', { label })}>
                      <img src={stickerOf(id).src} alt="" />
                    </button>
                  </li>
                );
              })}
            </ul>
            {/* seen people read it on the can; this says it to those who listen */}
            <p className="sr-only" aria-live="polite">
              {listFeatures(stuck, lang)}
            </p>
            <span onPointerEnter={() => poise(true)} onPointerLeave={() => poise(false)} onFocus={() => poise(true)} onBlur={() => poise(false)}>
              {/* (under a finger the dark slab is on its way before the work begins: it is moved by the graphics card and does not mind) */}
              <WipeButton arrow onClick={touch ? () => requestAnimationFrame(() => window.setTimeout(getWish, 0)) : getWish}>
                {t('wish.get')}
              </WipeButton>
            </span>
            <WipeButton onClick={reset} icon={<ResetIcon />}>
              {t('wish.reset')}
            </WipeButton>
          </motion.div>
        )}
      </AnimatePresence>
      </div>

      {juicer}
      {inWords && film && <WishWords wish={film.gold?.wish[lang] ?? film.wish} onBack={settle} onContact={send} />}
      {noFruit && !released && <WishWords wish={plainWish} onContact={send} />}
    </main>
  );
}
