import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react';
import { useLocation } from 'react-router-dom';
import { fruits } from '@/theme/fruits';
import { useFruit } from '@/theme/FruitContext';
import { LANGS, useLang, useT, type Lang } from '@/i18n';
import { CurrentFruit, FruitIcon } from './FruitIcon';
import { expectWish } from '@/wish/warm';
import { useNav } from './Juice';
import { usePhone, useTouch } from './screens';
import { useMedia } from './useMedia';
import { WipeButton } from './WipeButton';
import styles from './Header.module.scss';

// Paths of the author's own AS mark (the two letters fused into one shape), used as a stencil: see .mark in the styles.
const MARK_A = 'M71.292 39.0537L55.7197 88.7559H71.292V115.46H47.3525L37.7842 146H0L49.0771 0.545898H71.292V39.0537Z';
const MARK_S =
  'M87.292 54.9404C89.9892 55.8665 93.024 56.6775 96.3955 57.3721L109.11 60.1504C116.431 61.6785 122.886 63.7159 128.473 66.2627C134.108 68.8094 138.828 71.8422 142.633 75.3613C146.486 78.8805 149.4 82.9324 151.375 87.5166C153.35 92.1008 154.361 97.2411 154.409 102.937C154.361 111.919 152.001 119.629 147.329 126.065C142.657 132.502 135.938 137.434 127.172 140.86C118.454 144.287 107.93 146 95.6006 146C92.5712 146 89.6368 145.891 86.7979 145.678V116.822C89.3841 117.334 92.1737 117.592 95.167 117.592C99.9834 117.592 104.078 116.966 107.449 115.716C110.869 114.466 113.493 112.729 115.323 110.507C117.153 108.284 118.093 105.737 118.142 102.866C118.093 100.181 117.226 97.8886 115.54 95.9902C113.854 94.0455 111.253 92.3783 107.737 90.9893C104.27 89.5539 99.8385 88.2342 94.4443 87.0303L86.7979 85.3125V54.7637C86.9615 54.8219 87.1254 54.8832 87.292 54.9404ZM95.6729 0C107.136 3.11244e-05 117.082 1.8753 125.511 5.62598C133.988 9.33038 140.562 14.5397 145.234 21.2539C149.906 27.9681 152.29 35.7476 152.387 44.5918H118.142C117.66 39.4982 115.516 35.5394 111.711 32.7148C107.954 29.844 102.584 28.4082 95.6006 28.4082C92.2654 28.4082 89.3311 28.7102 86.7979 29.3125V0.411133C89.6655 0.137704 92.6239 0 95.6729 0Z';

const MARK = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 155 146"><path d="${MARK_A}"/><path d="${MARK_S}"/></svg>`)}")`;

const NAME = 'ANTON SHYSHENKO';
// Letters that always stay: the initials.
const KEEP = new Set([0, NAME.indexOf(' ') + 1]);
// Indices that get typed or deleted, left to right.
const TYPED = NAME.split('').map((_, i) => i).filter((i) => !KEEP.has(i));
// Milliseconds per character: typed at a reading pace, deleted quickly, so it is short before the next section comes under it.
const TYPE = 34;
const DELETE = 18;

/**
 * The name is plain text that is deleted one character at a time, from "ANTON SHYSHENKO" down to the two initials,
 * and typed back the same way. When only the initials are left they turn into the author's own AS mark (the two letters
 * fused), set to the same height and in the same place as the letters it replaces.
 */
function Logo({ short }: { short: boolean }) {
  const [n, setN] = useState(short ? 0 : TYPED.length);
  const target = short ? 0 : TYPED.length;

  useEffect(() => {
    if (n === target) return;
    const t = window.setTimeout(() => setN((v) => v + Math.sign(target - v)), n > target ? DELETE : TYPE);
    return () => window.clearTimeout(t);
  }, [n, target]);

  const shown = new Set(TYPED.slice(0, n));
  const text = NAME.split('')
    .filter((_, i) => KEEP.has(i) || shown.has(i))
    .join('');
  const closed = short && n === 0;
  return (
    <span className={styles.name} data-closed={closed || undefined} aria-hidden="true">
      <span className={styles.word}>{text}</span>
      <span className={styles.mark} style={{ maskImage: MARK, WebkitMaskImage: MARK }} />
    </span>
  );
}

// starts as gently as it ends, in the same time as the fill of a button
const PANEL_EASE = [0.45, 0, 0.2, 1] as const;

/** The dark slab that rises under the letters, as in the buttons beside it (WipeButton). */
const Filled = ({ children }: { children: ReactNode }) => (
  <>
    <span className={styles.wipe} aria-hidden="true" />
    <span className={styles.over}>{children}</span>
  </>
);

const UNFOLDS = {
  initial: { width: 0, opacity: 0 },
  animate: { width: 'auto', opacity: 1, transition: { width: { duration: 0.8, ease: PANEL_EASE }, opacity: { duration: 0.6, delay: 0.1 } } },
  exit: { width: 0, opacity: 0, transition: { width: { duration: 0.7, ease: PANEL_EASE }, opacity: { duration: 0.45 } } },
};
// Under a finger the choices come out from behind the button in one movement, whole, moved by the graphics card alone.
const COMES_OUT = {
  shut: { transform: 'translateX(101%)', transition: { duration: 0.28, ease: PANEL_EASE } },
  open: { transform: 'translateX(0%)', transition: { duration: 0.46, ease: [0.22, 1, 0.36, 1] } },
};

/**
 * A square in the header with more choices folded away to its left: hover, a tap or the keyboard slides them out; choosing one,
 * Esc or a click anywhere else folds them back.
 */
function SlideMenu({ id, label, trigger, plain, children }: { id: string; label: string; trigger: ReactNode; plain?: boolean; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const touch = useTouch();
  const box = useRef<HTMLDivElement>(null);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    window.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', away);
      window.removeEventListener('keydown', key);
    };
  }, [open]);

  return (
    <div
      ref={box}
      className={`${styles.switch} ${plain ? '' : styles.bare}`}
      // a finger has no hover: there the first tap would open the menu and its click would close it again
      onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen(false)}
    >
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={id}
            className={styles.slide}
            role="group"
            aria-label={label}
            {...(touch ? { initial: 'shut', animate: 'open', exit: 'shut' } : UNFOLDS)}
          >
            <motion.div className={styles.slideInner} variants={touch ? COMES_OUT : undefined}>
              {children(close)}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <button type="button" className={`${styles.trigger} ${plain ? styles.plain : ''}`} aria-expanded={open} aria-controls={id} aria-label={label} onClick={() => setOpen((v) => !v)}>
        {plain ? <Filled>{trigger}</Filled> : trigger}
      </button>
    </div>
  );
}

/** The fruit on the Wish page. On the landing page the three fruits lie under the headline (FruitPicker). */
function FruitSwitch() {
  const { fruit, setFruit } = useFruit();
  const { t } = useLang();
  return (
    <SlideMenu id="fruit-panel" label={t('nav.fruit')} trigger={<CurrentFruit fruit={fruit} size={22} />}>
      {(close) =>
        fruits
          .filter((f) => f.id !== fruit)
          .map((f) => (
            <button
              key={f.id}
              type="button"
              className={styles.choice}
              aria-label={`${t(`fruit.${f.id}`)}: ${t(`fruit.${f.id}.line`)}`}
              title={t(`fruit.${f.id}`)}
              onClick={() => {
                setFruit(f.id);
                close();
              }}
            >
              <FruitIcon fruit={f.id} size={22} />
            </button>
          ))
      }
    </SlideMenu>
  );
}

/** The language: a white, outlined square like the buttons beside it. */
function LangMenu() {
  const { lang, setLang, t } = useLang();
  return (
    <SlideMenu id="lang-panel" plain label={`${t('lang.label')}: ${lang.toUpperCase()}`} trigger={lang.toUpperCase()}>
      {(close) =>
        LANGS.filter((l) => l !== lang).map((l) => (
          <button
            key={l}
            type="button"
            className={`${styles.choice} ${styles.plain}`}
            lang={l}
            onClick={() => {
              setLang(l);
              close();
            }}
          >
            <Filled>{l.toUpperCase()}</Filled>
          </button>
        ))
      }
    </SlideMenu>
  );
}

/** EN / FR / RU side by side, for the footer. English is the default for a first visit; the choice is remembered. */
export function LangSwitch() {
  const { lang, setLang, t } = useLang();
  return (
    <div className={styles.lang} role="group" aria-label={t('lang.label')}>
      {LANGS.map((l: Lang) => (
        <button key={l} type="button" className={styles.langBtn} aria-pressed={lang === l} lang={l} onClick={() => setLang(l)}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

/**
 * The menu of a phone: one word in the corner, and behind it, in a panel under the header, everything that stands in a row on a wide screen,
 * each choice as wide as a thumb needs. A choice, a tap outside it or Escape folds it away.
 */
function PhoneMenu({ onWork, onTerms }: { onWork: boolean; onTerms: boolean }) {
  const nav = useNav();
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', away);
    window.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', away);
      window.removeEventListener('keydown', key);
    };
  }, [open]);
  const lead = (go: () => void) => () => {
    setOpen(false);
    go();
  };
  return (
    <div ref={box} className={styles.phoneMenu}>
      <div className={styles.switch} data-open={open || undefined}>
        <button type="button" className={`${styles.trigger} ${styles.plain} ${styles.word2}`} aria-expanded={open} aria-controls="phone-menu" onClick={() => setOpen((v) => !v)}>
          <Filled>
            <span className={styles.turn} data-open={open || undefined}>
              <span aria-hidden={open || undefined}>{t('nav.menu')}</span>
              <span aria-hidden={!open || undefined}>{t('works.close')}</span>
            </span>
          </Filled>
        </button>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.nav
            id="phone-menu"
            className={styles.sheet}
            aria-label={t('nav.primary')}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.5 }}
          >
            {(onWork || onTerms) && <WipeButton onClick={lead(() => nav.to('/'))}>{t('nav.home')}</WipeButton>}
            {!onWork && <WipeButton onClick={lead(() => nav.to('/works'))}>{t('nav.work')}</WipeButton>}
            <WipeButton onClick={lead(() => nav.section('services'))}>{t('sec.services')}</WipeButton>
            <WipeButton onClick={lead(() => nav.section('about'))}>{t('sec.about')}</WipeButton>
            <WipeButton onClick={lead(() => nav.section('ask'))}>{t('nav.ask')}</WipeButton>
            <WipeButton arrow onClick={lead(() => nav.section('contact'))}>
              {t('nav.start')}
            </WipeButton>
            <LangSwitch />
          </motion.nav>
        )}
      </AnimatePresence>
    </div>
  );
}

const LOST_MS = 10000; // nobody has touched the Wish page for so long: perhaps the way back is being looked for
const SAID_MS = 6000;

/** The mark is the way back from the Wish page. To someone who has stopped, it says so: an arrow and a word slide out from behind it, and in again. */
function BackHint() {
  const t = useT();
  const [on, setOn] = useState(false);
  useEffect(() => {
    let timer = 0;
    const wait = () => {
      window.clearTimeout(timer);
      setOn(false);
      timer = window.setTimeout(() => {
        setOn(true);
        timer = window.setTimeout(wait, SAID_MS);
      }, LOST_MS);
    };
    wait();
    window.addEventListener('pointerdown', wait, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', wait);
    };
  }, []);
  return (
    <span className={styles.back} data-on={on || undefined} aria-hidden="true">
      <span>
        <HomeArrow />
        {t('nav.back')}
      </span>
    </span>
  );
}

const HomeArrow = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </svg>
);

export function Header() {
  const { pathname } = useLocation();
  const nav = useNav();
  const { fruit } = useFruit();
  const { t } = useLang();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  // between a phone and a laptop the full name does not fit beside the menu in every language
  // (on a phone the menu is one word, and the name has room again)
  const narrow = useMedia('(max-width: 339px), (min-width: 701px) and (max-width: 1060px)');
  const phone = usePhone();
  const lastY = useRef(0);
  const onWish = pathname === '/wish';
  const onWork = pathname.startsWith('/works');
  const onTerms = pathname === '/terms';

  useMotionValueEvent(scrollY, 'change', (v) => {
    // two thresholds, so a page resting near one of them does not type and delete the name in turn
    // (on Work the large title comes under it sooner than anything on the landing page)
    setScrolled((was) => v > (was ? 40 : onWork ? 56 : 100));
    const before = lastY.current;
    if (Math.abs(v - before) < 4) return;
    lastY.current = v;
    document.documentElement.toggleAttribute('data-chrome-hidden', !onWish && !phone && v > before && v > 240);
  });
  useEffect(() => {
    document.documentElement.removeAttribute('data-chrome-hidden');
    setScrolled(window.scrollY > 100);
  }, [pathname]);

  return (
    <>
      {/* Kept outside <header>: the menu leaves while the page is read, the logo always stays. */}
      <button type="button" className={styles.logo} data-chrome data-wish={onWish || undefined} data-short={scrolled || narrow || onWish} onClick={() => nav.to('/')} aria-label={t('nav.logo')}>
        <Logo short={scrolled || narrow || onWish} />
        {onWish && phone && <BackHint />}
      </button>
      <header className={styles.header} data-chrome data-wish={onWish || undefined}>
        {onWish ? (
          <FruitSwitch />
        ) : phone ? (
          <div className={styles.nav}>
            <span className={styles.tipped} onPointerEnter={() => expectWish(fruit)}>
              <WipeButton onClick={() => nav.to('/wish')} label={`${t('nav.wish')}: ${t('wish.title')}`} icon={<CurrentFruit fruit={fruit} size={22} />} />
              <span className={styles.tip} aria-hidden="true">
                {t('wish.title')}
              </span>
            </span>
            <PhoneMenu onWork={onWork} onTerms={onTerms} />
          </div>
        ) : (
          <nav className={styles.nav} aria-label={t('nav.primary')}>
            {(onWork || onTerms) && (
              <WipeButton onClick={() => nav.to('/')} label={t('nav.logo')} iconMove="back" icon={<HomeArrow />}>
                {t('nav.home')}
              </WipeButton>
            )}
            <span className={styles.tipped} onPointerEnter={() => expectWish(fruit)} onFocus={() => expectWish(fruit)}>
              <WipeButton onClick={() => nav.to('/wish')} label={`${t('nav.wish')}: ${t('wish.title')}`} icon={<CurrentFruit fruit={fruit} size={22} />}>
                {t('nav.wish')}
              </WipeButton>
              <span className={styles.tip} aria-hidden="true">
                {t('wish.title')}
              </span>
            </span>
            <WipeButton onClick={() => nav.to('/works')}>{t('nav.work')}</WipeButton>
            <span className={styles.hideSm}>
              <WipeButton onClick={() => nav.section('ask')}>{t('nav.ask')}</WipeButton>
            </span>
            <LangMenu />
            <WipeButton arrow onClick={() => nav.section('contact')}>
              <span className={styles.full}>{t('nav.start')}</span>
              <span className={styles.short}>{t('nav.startShort')}</span>
            </WipeButton>
          </nav>
        )}
      </header>
    </>
  );
}
