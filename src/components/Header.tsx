import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react';
import { useLocation } from 'react-router-dom';
import { fruits } from '@/theme/fruits';
import { useFruit } from '@/theme/FruitContext';
import { LANGS, useLang, type Lang } from '@/i18n';
import { FruitIcon } from './FruitIcon';
import { useNav } from './Juice';
import { useReady } from './Ready';
import { WipeButton } from './WipeButton';
import styles from './Header.module.scss';

// Paths of the author's own AS mark (the two letters fused into one shape), filled with the current text colour.
const MARK_A = 'M71.292 39.0537L55.7197 88.7559H71.292V115.46H47.3525L37.7842 146H0L49.0771 0.545898H71.292V39.0537Z';
const MARK_S =
  'M87.292 54.9404C89.9892 55.8665 93.024 56.6775 96.3955 57.3721L109.11 60.1504C116.431 61.6785 122.886 63.7159 128.473 66.2627C134.108 68.8094 138.828 71.8422 142.633 75.3613C146.486 78.8805 149.4 82.9324 151.375 87.5166C153.35 92.1008 154.361 97.2411 154.409 102.937C154.361 111.919 152.001 119.629 147.329 126.065C142.657 132.502 135.938 137.434 127.172 140.86C118.454 144.287 107.93 146 95.6006 146C92.5712 146 89.6368 145.891 86.7979 145.678V116.822C89.3841 117.334 92.1737 117.592 95.167 117.592C99.9834 117.592 104.078 116.966 107.449 115.716C110.869 114.466 113.493 112.729 115.323 110.507C117.153 108.284 118.093 105.737 118.142 102.866C118.093 100.181 117.226 97.8886 115.54 95.9902C113.854 94.0455 111.253 92.3783 107.737 90.9893C104.27 89.5539 99.8385 88.2342 94.4443 87.0303L86.7979 85.3125V54.7637C86.9615 54.8219 87.1254 54.8832 87.292 54.9404ZM95.6729 0C107.136 3.11244e-05 117.082 1.8753 125.511 5.62598C133.988 9.33038 140.562 14.5397 145.234 21.2539C149.906 27.9681 152.29 35.7476 152.387 44.5918H118.142C117.66 39.4982 115.516 35.5394 111.711 32.7148C107.954 29.844 102.584 28.4082 95.6006 28.4082C92.2654 28.4082 89.3311 28.7102 86.7979 29.3125V0.411133C89.6655 0.137704 92.6239 0 95.6729 0Z';

const NAME = 'ANTON SHYSHENKO';
// Letters that always stay: the initials.
const KEEP = new Set([0, NAME.indexOf(' ') + 1]);
// Indices that get typed or deleted, left to right.
const TYPED = NAME.split('').map((_, i) => i).filter((i) => !KEEP.has(i));
// One character every 34 ms, as on the reference.
const TICK = 34;

/**
 * The name is plain text that is deleted one character at a time, from "ANTON SHYSHENKO" down to the two initials,
 * and typed back the same way. When only the initials are left they turn into the author's own AS mark (an SVG,
 * the two letters fused), set to the same height and in the same place as the letters it replaces.
 */
function Logo({ short }: { short: boolean }) {
  const [n, setN] = useState(short ? 0 : TYPED.length);
  const target = short ? 0 : TYPED.length;

  useEffect(() => {
    if (n === target) return;
    const t = window.setTimeout(() => setN((v) => v + Math.sign(target - v)), TICK);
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
      <svg className={styles.mark} viewBox="0 0 155 146" fill="currentColor">
        <path d={MARK_A} />
        <path d={MARK_S} />
      </svg>
    </span>
  );
}

const PANEL_EASE = [0.16, 1, 0.3, 1] as const;

/**
 * One universal fruit, cut open, sits in the header. A click opens a small panel under it, slowly and in order: first the
 * frame unfolds, then the title, the note and the fruits arrive one after another. Choosing a fruit, Esc or a click
 * anywhere else folds it back. A short note slides out under the button once, to say the site can change colour; it
 * never appears again once a fruit has been picked.
 */
function FruitSwitch() {
  const { fruit, setFruit, chosen, confirm } = useFruit();
  const { t } = useLang();
  const { ready } = useReady();
  const [note, setNote] = useState(false);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ready || chosen) return;
    const show = window.setTimeout(() => setNote(true), 1400);
    const hide = window.setTimeout(() => setNote(false), 6400);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, [ready, chosen]);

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
      className={styles.switch}
      data-open={open || undefined}
      onMouseEnter={() => {
        setNote(false);
        setOpen(true);
      }}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setNote(false)}
    >
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id="fruit-panel"
            className={styles.slide}
            role="group"
            aria-label={t('nav.fruit')}
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 'auto', opacity: 1, transition: { width: { duration: 0.7, ease: PANEL_EASE }, opacity: { duration: 0.4, delay: 0.1 } } }}
            exit={{ width: 0, opacity: 0, transition: { width: { duration: 0.45, ease: [0.4, 0, 0.6, 1] }, opacity: { duration: 0.2 } } }}
          >
            <div className={styles.slideInner}>
              {fruits
                .filter((f) => f.id !== fruit)
                .map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={styles.fruitBtn}
                    aria-label={`${t(`fruit.${f.id}`)}: ${t(`fruit.${f.id}.line`)}`}
                    title={t(`fruit.${f.id}`)}
                    onClick={() => {
                      setFruit(f.id);
                      confirm();
                      setOpen(false);
                    }}
                  >
                    <FruitIcon fruit={f.id} kind="slice" size={22} />
                  </button>
                ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <button
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        aria-controls="fruit-panel"
        aria-label={t('nav.fruit')}
        onClick={() => {
          setNote(false);
          setOpen((v) => !v);
        }}
      >
        <FruitIcon fruit={fruit} kind="slice" size={22} />
      </button>

      <AnimatePresence>
        {note && !chosen && !open && (
          <motion.p
            key="note"
            className={styles.note}
            role="status"
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.45, ease: PANEL_EASE }}
          >
            {t('nav.fruitNote')}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * The logo takes the opposite tone of whatever is under it: ink on light or fruit-coloured sections,
 * paper on dark ones. Blend modes cannot do this on a coloured section, so the background is sampled instead.
 */
/**
 * EN / FR / RU. English is the default for a first visit; the choice is remembered. In the header on wide screens; on phones
 * there is no room beside the other buttons, so the footer carries it (`always`).
 */
export function LangSwitch({ always = false }: { always?: boolean }) {
  const { lang, setLang, t } = useLang();
  return (
    <div className={`${styles.lang} ${always ? styles.langAlways : styles.langHeader}`} role="group" aria-label={t('lang.label')}>
      {LANGS.map((l: Lang) => (
        <button key={l} type="button" className={styles.langBtn} aria-pressed={lang === l} lang={l} onClick={() => setLang(l)}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

/**
 * The language in the header: only the chosen one shows, on a square like the fruit's. Hover (or a tap) slides the other two out beside
 * it, exactly like the fruit switch, and a click picks one. The footer keeps the plain three-button version for phones.
 */
function LangMenu() {
  const { lang, setLang, t } = useLang();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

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
    <div ref={box} className={`${styles.switch} ${styles.langHeader}`} data-open={open || undefined} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id="lang-panel"
            className={styles.slide}
            role="group"
            aria-label={t('lang.label')}
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 'auto', opacity: 1, transition: { width: { duration: 0.7, ease: PANEL_EASE }, opacity: { duration: 0.4, delay: 0.1 } } }}
            exit={{ width: 0, opacity: 0, transition: { width: { duration: 0.45, ease: [0.4, 0, 0.6, 1] }, opacity: { duration: 0.2 } } }}
          >
            <div className={styles.slideInner}>
              {LANGS.filter((l) => l !== lang).map((l: Lang) => (
                <button
                  key={l}
                  type="button"
                  className={`${styles.fruitBtn} ${styles.langCode}`}
                  lang={l}
                  onClick={() => {
                    setLang(l);
                    setOpen(false);
                  }}
                >
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <button type="button" className={`${styles.trigger} ${styles.langCode}`} aria-expanded={open} aria-controls="lang-panel" aria-label={`${t('lang.label')}: ${lang.toUpperCase()}`} onClick={() => setOpen((v) => !v)}>
        {lang.toUpperCase()}
      </button>
    </div>
  );
}

function useLogoTone() {
  const [tone, setTone] = useState<'dark' | 'light' | 'accent'>('dark');
  useEffect(() => {
    let raf = 0;
    const setLight = (v: boolean) => setTone(v ? 'light' : 'dark');
    const sample = () => {
      raf = 0;
      for (const el of document.elementsFromPoint(Math.max(96, Math.round(window.innerWidth * 0.084) + 24), 48)) {
        if (el.closest('[data-chrome]')) continue;
        if (el.closest('[data-accent]')) {
          setTone('accent');
          return;
        }
        if (el instanceof HTMLImageElement || el instanceof HTMLVideoElement) {
          // Only the reel's full-screen video counts as a dark backdrop; other pictures are ignored.
          // Over the reel's full-screen video the mark stays black, as on the reference.
          if (el.closest('[data-covering="true"]')) {
            setLight(false);
            return;
          }
          continue;
        }
        const m = getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
        if (!m) continue;
        const [r, g, b, a = '1'] = m.map(Number);
        if (Number(a) < 0.5) continue;
        setLight(0.2126 * r + 0.7152 * g + 0.0722 * b < 110);
        return;
      }
      setLight(false);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(sample);
    };
    sample();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return tone;
}

export function Header() {
  const { pathname } = useLocation();
  const tone = useLogoTone();
  const nav = useNav();
  const { fruit } = useFruit();
  const { t } = useLang();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const onWish = pathname === '/wish';

  useMotionValueEvent(scrollY, 'change', (v) => setScrolled(v > 120));
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 600px)');
    const sync = () => setNarrow(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  return (
    <>
      {/* Kept outside <header> so its colour change is independent of the header's own layer. */}
      <button type="button" className={styles.logo} data-chrome data-tone={tone} data-short={scrolled || narrow || onWish} onClick={() => nav.to('/')} aria-label={t('nav.logo')}>
        <Logo short={scrolled || narrow || onWish} />
        {onWish && (
          <span className={styles.back} aria-hidden="true">
            <svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 10V2M2.5 5.5 6 2l3.5 3.5" />
            </svg>
            <span className={styles.backLabel}>{t('nav.back')}</span>
          </span>
        )}
      </button>
      <header className={styles.header} data-chrome>
        <FruitSwitch />
        {!onWish && (
          <nav className={styles.nav} aria-label={t('nav.primary')}>
            <WipeButton onClick={() => nav.to('/wish')} label={t('nav.wish')} icon={<FruitIcon fruit={fruit} kind="slice" size={22} />}>
              <span className={styles.wishText}>{t('nav.wish')}</span>
            </WipeButton>
            <span className={styles.hideSm}>
              <WipeButton onClick={() => nav.to('/works')}>{t('nav.work')}</WipeButton>
            </span>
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
