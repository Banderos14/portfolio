import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useMotionValue, useMotionValueEvent, useScroll, useTransform, useReducedMotion, type MotionValue } from 'motion/react';
import { useLocation } from 'react-router-dom';
import { useContent } from '@/i18n/content';
import { useT } from '@/i18n';
import { asset } from '@/data/projects';
import { PHONE_DESK } from '@/data/phoneDesk';
import { stickerOf, type StickerId } from '@/wish/stickerData';
import { useFruit } from '@/theme/FruitContext';
import { FruitPicker } from './FruitPicker';
import { scrollToId } from './Juice';
import { useCovered } from './arrival';
import { useReady } from './Ready';
import { usePhone, useTouch, useUprightPad } from './screens';
import { TouchDesk, type Afloat } from './TouchDesk';
import { useMedia } from './useMedia';
import { WipeButton } from './WipeButton';
import styles from './Hero.module.scss';

/** The middle of a card in percent of the screen, and its width in units (see --unit in the styles). */
interface Spot {
  x: number;
  y: number;
  w: number;
  /** Where the window is narrower than `under` px it moves aside by `by` px for each one missing: the words do not shrink as fast as the window. */
  aside?: { under: number; by: number };
}

interface DeskCard {
  src: string;
  alt: string;
  wide: Spot;
  /** The same on a phone or an upright tablet. A card without it is left out there. */
  tall?: Spot;
  rotate: number;
  /** How near it lies: the nearer, the further it goes when the desk is dragged. */
  depth: number;
  /** Stickers from the Wish page: no frame. */
  bare?: boolean;
  /** The same picture in other widths, for the browser to choose from. */
  srcSet?: string;
  /** Its form, where it is not that of a window. */
  ratio?: string;
}

// Cards lie around the headline like objects on a desk. Dragging the background pans the whole desk: near cards
// (higher depth) travel further and tilt, so it reads as 3D. No card starts under the headline, on any screen. On a wide one the desk is a little
// larger than the window: some cards are cut by its edge, to be brought in by a short pull.
const desk: DeskCard[] = [
  // Wide: in two loose arcs over and under the headline, dark beside light and green or orange between them; a few are cut by the edge of the window
  // and the last ones begin just past it, so that a short pull brings them in. Tall: a row above and one below, both going on past the edges.
  { src: '/img/desk/tete.webp', alt: 'Tête-à-Tête Theatre homepage', wide: { x: 34, y: 20, w: 285 }, tall: { x: 46, y: 18, w: 44 }, rotate: -2, depth: 1 },
  { src: '/img/desk/bearlycopy.webp', alt: 'BearlyCopy at the notch of a MacBook', wide: { x: 78.5, y: 78, w: 290 }, tall: { x: -33, y: 18, w: 42 }, rotate: -2.5, depth: 1 },
  { src: '/img/desk/nice_gadgets.webp', alt: 'Nice Gadgets, an online shop', wide: { x: 69, y: 20, w: 275 }, tall: { x: 95, y: 21.5, w: 42 }, rotate: 3, depth: 1.1 },
  { src: '/img/desk/portrait.webp', alt: 'Portrait of Anton', wide: { x: 10.5, y: 27, w: 190 }, tall: { x: 7, y: 21, w: 28 }, rotate: -4, depth: 0.75 },
  { src: '/img/desk/soloway.webp', alt: 'Soloway', wide: { x: 13.5, y: 65, w: 270 }, tall: { x: 133, y: 17.5, w: 42 }, rotate: 3, depth: 1.1 },
  { src: '/img/desk/mibike.webp', alt: 'MiBike landing page', wide: { x: 32.5, y: 91, w: 260 }, tall: { x: 10, y: 80.5, w: 44 }, rotate: -3, depth: 1.2 },
  { src: '/img/desk/game_2048.webp', alt: '2048 game', wide: { x: 5, y: 85.5, w: 185 }, tall: { x: 114, y: 83, w: 28 }, rotate: 4, depth: 1 },
  { src: '/img/desk/brewhaus.webp', alt: 'Brewhaus coffee shop', wide: { x: 55.5, y: 100, w: 265 }, tall: { x: 42, y: 85, w: 36 }, rotate: 2, depth: 1.1 },
  { src: '/img/desk/savva.webp', alt: 'SAVVA coffee shop landing page', wide: { x: 92, y: 40, w: 265 }, tall: { x: 74, y: 79, w: 42 }, rotate: -2, depth: 1.15 },
  { src: '/img/desk/portfolio.webp', alt: 'Portfolio v1', wide: { x: 100.5, y: 66, w: 235 }, tall: { x: -31, y: 83, w: 40 }, rotate: 3, depth: 1 },
];

// A few of the stickers, tucked behind the projects.
const STICKER_SPOTS: Array<Pick<DeskCard, 'wide' | 'tall' | 'rotate' | 'depth'> & { id: StickerId }> = [
  { id: 'speed', wide: { x: 22, y: 47, w: 122, aside: { under: 1680, by: -0.2 } }, tall: { x: 71, y: 24.5, w: 17 }, rotate: -8, depth: 0.5 },
  { id: 'payment', wide: { x: 79.5, y: 51, w: 94, aside: { under: 1440, by: 0.25 } }, tall: { x: 96, y: 74, w: 14 }, rotate: 7, depth: 0.55 },
  { id: 'care', wide: { x: 4, y: 11.5, w: 100 }, rotate: -9, depth: 0.5 },
  { id: 'languages', wide: { x: 51.5, y: 3, w: 112 }, rotate: 6, depth: 0.7 },
  { id: 'security', wide: { x: 87.5, y: 100, w: 108 }, rotate: -5, depth: 0.75 },
  { id: 'motion', wide: { x: 98, y: 9, w: 98 }, tall: { x: 62, y: 88.5, w: 14 }, rotate: -6, depth: 0.5 },
];
const stickerCards: DeskCard[] = STICKER_SPOTS.map(({ id, ...spot }) => {
  const s = stickerOf(id);
  return { src: s.src, srcSet: s.srcSet, alt: s.label, bare: true, ...spot };
});
// stickers first, so the projects sit in front of them
const allCards = [...stickerCards, ...desk];
// a phone has a desk of its own (data/phoneDesk.ts), and an upright tablet the same one
const phoneCards: Array<{ card: DeskCard; spot: Spot }> = PHONE_DESK.map(({ x, y, w, ...card }) => ({ card: { ...card, wide: { x, y, w } }, spot: { x, y, w } }));

// the eye is this far from the desk (.desk in the styles), and the nearest cards this much nearer to it
const VIEW = 1200;
const NEARER = 70;
const BREATH = 1250; // ms, in and out
// how far the desk can be pulled, in shares of the window: far enough to bring in the cards that lie past its edges
const REACH = { x: 0.2, y: 0.18 };
const AT_ONCE = { duration: 0 };
const RIPPLE = 170; // ms by which the furthest card is behind the nearest

/**
 * Choosing a fruit, whichever it is, is answered by the whole desk in one breath: every card is drawn a little towards the fruits
 * and let go again, the near ones first. It starts and ends at rest; chosen again halfway, it goes on from where the cards are.
 */
function answer(ring: HTMLElement) {
  const { innerWidth: vw, innerHeight: vh } = window;
  ring.querySelectorAll<HTMLElement>(`.${styles.card}, .${styles.bare}`).forEach((card) => {
    const { scale, translate } = getComputedStyle(card);
    card.getAnimations().forEach((a) => a.id === 'breath' && a.cancel());
    const box = card.getBoundingClientRect();
    const dx = vw / 2 - (box.left + box.width / 2);
    const dy = vh * 0.6 - (box.top + box.height / 2);
    card.animate(
      [
        { scale, translate, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' },
        { scale: 0.96, translate: `${dx * 0.045}px ${dy * 0.045}px`, offset: 0.36, easing: 'cubic-bezier(0.4, 0, 0.15, 1)' },
        { scale: 1, translate: '0px 0px' },
      ],
      { id: 'breath', duration: BREATH, delay: Math.min(1, Math.hypot(dx / vw, dy / vh) * 1.6) * RIPPLE, fill: 'backwards' },
    );
  });
}

/** The card itself, on any desk. Everything leaves the middle of the screen together and eases into its place in about a second, slowing smoothly
 *  with no bounce, growing a little on the way. */
const Card = memo(function Card({ card, spot, index, ready, grown = 1 }: { card: DeskCard; spot: Spot; index: number; ready: boolean; grown?: number }) {
  // from the middle of the hero to this card's place
  const fromX = ((50 - spot.x) / 100) * window.innerWidth;
  const fromY = ((50 - spot.y) / 100) * window.innerHeight;
  const start = { opacity: 0, scale: 0.55, x: fromX, y: fromY };
  return (
    <motion.div
      className={card.bare ? styles.bare : styles.card}
      style={{ width: `calc(${(spot.w * grown).toFixed(3)} * var(--unit))`, rotate: card.rotate, aspectRatio: card.ratio }}
      initial={start}
      animate={ready ? { opacity: 1, scale: 1, x: 0, y: 0 } : start}
      transition={ready ? { duration: 1.15, ease: [0.16, 1, 0.3, 1], delay: 0.08 + index * 0.015, opacity: { duration: 0.3, delay: 0.08 + index * 0.015 } } : AT_ONCE}
    >
      <img src={card.bare ? card.src : asset(card.src)} srcSet={card.srcSet} sizes={card.srcSet && `calc(${spot.w} * ${window.innerWidth > 900 ? '1.1px' : '1vw'})`} alt={card.bare ? '' : card.alt} draggable={false} />
    </motion.div>
  );
});

interface ItemProps {
  card: DeskCard;
  spot: Spot;
  index: number;
  px: MotionValue<number>;
  py: MotionValue<number>;
  scrolled: MotionValue<number>;
  ready: boolean;
}

/** Its props never change while the page is scrolled, so the hero's own changes pass it by. */
const DeskItem = memo(function DeskItem({ card, spot, index, px, py, scrolled, ready }: ItemProps) {
  const { depth } = card;
  const x = useTransform(px, (v) => v * depth);
  const y = useTransform([py, scrolled], ([dy, sy]: number[]) => dy * depth - sy * 0.16 * depth);
  const rotateY = useTransform(px, (v) => v * 0.018 * depth);
  const rotateX = useTransform(py, (v) => v * -0.022 * depth);
  const z = depth * NEARER;
  return (
    <motion.div className={styles.parallax} style={{ left: spot.aside ? `calc(${spot.x}% + max(0px, ${spot.aside.under}px - 100vw) * ${spot.aside.by})` : `${spot.x}%`, top: `${spot.y}%`, x, y, rotateX, rotateY, z }}>
      <Card card={card} spot={spot} index={index} ready={ready} />
    </motion.div>
  );
});

const reachNow = () => {
  const [x, y] = [window.innerWidth * REACH.x, window.innerHeight * REACH.y];
  return { left: -x, right: x, top: -y, bottom: y };
};

function useReach() {
  const [reach, setReach] = useState(reachNow);
  useEffect(() => {
    const fit = () => setReach(reachNow());
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  return reach;
}

export function Hero() {
  const loaded = useReady().ready;
  const waiting = useCovered();
  const here = useLocation().pathname === '/';
  // the entrance is played after the opening, and again every time the page is come back to: it goes back to its start, unseen, on another page
  const ready = loaded && here && !waiting;
  const { hero } = useContent();
  const t = useT();
  const reduce = !!useReducedMotion();
  const tall = useMedia('(max-width: 900px)');
  const phone = usePhone();
  const pad = useUprightPad();
  const lying = useMemo(() => {
    if (phone || pad) return phoneCards;
    return allCards.flatMap((card) => {
      const spot = tall ? card.tall : card.wide;
      return spot ? [{ card, spot }] : [];
    });
  }, [phone, pad, tall]);
  const touch = useTouch();
  const reach = useReach();
  const { scrollY } = useScroll();
  const ring = useRef<HTMLDivElement>(null);
  // The hero stays behind the whole page. Once the next section has covered it, its cards stop moving and are not
  // painted; half a screen early they are there again, for a fast way back up.
  // Under a finger they do not drift with the scroll: a phone scrolls first and tells the page afterwards, so they would tremble.
  const still = reduce || touch;
  const scrolled = useTransform(scrollY, (v) => (still ? 0 : Math.min(v, window.innerHeight)));
  const [covered, setCovered] = useState(false);
  // (on a phone it is taken down only when the word WORK, which lies over it, has done growing: see Reel)
  useMotionValueEvent(scrollY, 'change', (v) => {
    setCovered(v > window.innerHeight * (touch ? 1.7 : 1.5));
    ring.current?.toggleAttribute('data-under', touch && v > window.innerHeight);
  });
  // the desk answers a new fruit, not the one it opened with
  const { fruit } = useFruit();
  const shown = useRef(fruit);
  useEffect(() => {
    if (shown.current === fruit) return;
    shown.current = fruit;
    if (ring.current && !reduce && !covered) answer(ring.current);
  }, [fruit, reduce, covered]);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const section = useRef<HTMLElement>(null);
  // a desk that was pulled aside lies in the middle again for whoever comes back up, or back from another page
  useEffect(() => {
    if (!covered && here) return;
    px.set(0);
    py.set(0);
  }, [covered, here, px, py]);

  // Under a finger the desk is flat (TouchDesk). On the other one a near card is larger and lies further out, as things do that are nearer: here that is worked out once.
  const things = useMemo<Afloat[]>(
    () =>
      touch
        ? lying.map(({ card, spot }, i) => {
            const near = VIEW / (VIEW - card.depth * NEARER);
            return { key: card.alt, x: 50 + (spot.x - 50) * near, y: 50 + (spot.y - 50) * near, depth: card.depth, card: <Card card={card} spot={spot} index={i} ready={ready} grown={near} /> };
          })
        : [],
    [touch, lying, ready],
  );

  return (
    <section ref={section} className={styles.hero} data-covered={covered || undefined} aria-label={t('hero.intro')}>
      {touch ? (
        <TouchDesk things={things} section={section} ring={ring} ready={ready} away={covered || !here} still={reduce} />
      ) : (
        <div ref={ring} className={styles.desk}>
          {lying.map(({ card, spot }, i) => (
            <DeskItem key={card.alt} card={card} spot={spot} index={i} px={px} py={py} scrolled={scrolled} ready={ready} />
          ))}
        </div>
      )}

      {/* Invisible pan layer: drag anywhere on the background and the desk follows. (A finger: TouchDesk) */}
      {!reduce && !touch && (
        <motion.div
          className={styles.pan}
          style={{ x: px, y: py }}
          drag
          dragConstraints={reach}
          dragElastic={0.18}
          dragTransition={{ power: 0.25, timeConstant: 320, bounceStiffness: 180, bounceDamping: 22 }}
          data-cursor="drag"
          aria-hidden="true"
        />
      )}

      <div className={styles.copy}>
        <h1 className={styles.title}>
          {hero.title.map((line, li) => (
            <span key={line} className={styles.line}>
              <motion.span
                className={styles.lineInner}
                initial={{ y: '110%' }}
                animate={{ y: ready ? '0%' : '110%' }}
                transition={ready ? { duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.1 + li * 0.08 } : AT_ONCE}
              >
                {line}{li < hero.title.length - 1 && ' '}
              </motion.span>
            </span>
          ))}
        </h1>
        <motion.p
          className={styles.sub}
          initial={{ opacity: 0, y: 16 }}
          animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
          transition={ready ? { duration: 0.7, delay: 0.3 } : AT_ONCE}
        >
          {hero.sub}
        </motion.p>
        <motion.div className={styles.actions} initial={{ opacity: 0, y: 16 }} animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }} transition={ready ? { duration: 0.7, delay: 0.42 } : AT_ONCE}>
          <WipeButton arrow="down" onClick={() => scrollToId('work')}>
            {t('hero.work')}
          </WipeButton>
          <FruitPicker />
        </motion.div>
      </div>

      <div className={styles.scroll}>
        <span className={styles.scrollLabel}>{t('hero.scroll')}</span>
        <WipeButton variant="accent" arrow="down" label={t('hero.scrollDown')} onClick={() => scrollToId('work')} />
      </div>
    </section>
  );
}
