import { useState } from 'react';
import { motion, useMotionValue, useMotionValueEvent, useScroll, useTransform, useReducedMotion, type MotionValue } from 'motion/react';
import { useContent } from '@/i18n/content';
import { useT } from '@/i18n';
import { asset } from '@/data/projects';
import { stickers, stickerUrl } from '@/wish/stickerData';
import { FruitPicker } from './FruitPicker';
import { scrollToId } from './Juice';
import { useReady } from './Ready';
import { useMedia } from './useMedia';
import { WipeButton } from './WipeButton';
import styles from './Hero.module.scss';

interface Spot {
  left: number;
  top: number;
  w: number;
}

interface DeskCard {
  src: string;
  alt: string;
  /** Place on the desk, in percent of the screen, and the width in px (see --unit in the styles). */
  wide: Spot;
  /** The same on a phone or an upright tablet, the width in vw at most. A card without it is left out there. */
  tall?: Spot;
  rotate: number;
  depth: number;
  /** Stickers from the Wish page: no frame. */
  bare?: boolean;
}

// Cards lie around the headline like objects on a desk. Dragging the background pans the whole desk: near cards
// (higher depth) travel further and tilt, so it reads as 3D. No card starts under the headline, on any screen.
const desk: DeskCard[] = [
  // Wide: two rows of cards above and below, a column on each side, every card tilted only a couple of degrees
  // (alternating), and in each group one card lies a little over its neighbour. Tall: a cluster above and one below.
  { src: '/img/desk/tete.webp', alt: 'Tête-à-Tête Theatre homepage', wide: { left: 31.5, top: 10, w: 260 }, tall: { left: 33, top: 10, w: 40 }, rotate: -2, depth: 1 },
  { src: '/img/desk/bearlycopy.webp', alt: 'BearlyCopy details view', wide: { left: 44, top: 13, w: 230 }, rotate: 2, depth: 0.8 },
  { src: '/img/desk/nice_gadgets.webp', alt: 'Nice Gadgets catalogue', wide: { left: 62, top: 10, w: 250 }, tall: { left: 63, top: 17.5, w: 38 }, rotate: -2, depth: 1.2 },
  { src: '/img/desk/portrait.webp', alt: 'Portrait of Anton', wide: { left: 3, top: 17, w: 190 }, tall: { left: 4, top: 12.5, w: 32 }, rotate: -3, depth: 0.7 },
  { src: '/img/desk/soloway.webp', alt: 'Soloway', wide: { left: 8, top: 33, w: 250 }, tall: { left: 11, top: 19.5, w: 36 }, rotate: 2, depth: 1.1 },
  { src: '/img/desk/mibike.webp', alt: 'MiBike landing page', wide: { left: 3, top: 62, w: 270 }, tall: { left: -5, top: 76, w: 44 }, rotate: -2, depth: 1.4 },
  { src: '/img/desk/game_2048.webp', alt: '2048 game', wide: { left: 19, top: 73, w: 190 }, rotate: 3, depth: 0.7 },
  { src: '/img/desk/brewhaus.webp', alt: 'Brewhaus coffee shop', wide: { left: 41, top: 75, w: 250 }, tall: { left: 13, top: 86, w: 42 }, rotate: -2, depth: 1.2 },
  { src: '/img/desk/nice_cafe.webp', alt: 'Nice Café landing page', wide: { left: 76, top: 36, w: 250 }, tall: { left: 45, top: 77.5, w: 42 }, rotate: 2, depth: 1.3 },
  { src: '/img/desk/portfolio.webp', alt: 'Portfolio v1', wide: { left: 70, top: 55, w: 260 }, rotate: -2, depth: 1 },
];

// A few of the stickers, tucked behind the projects.
const STICKER_SPOTS: Array<Pick<DeskCard, 'wide' | 'tall' | 'rotate' | 'depth'> & { id: string }> = [
  { id: 'base', wide: { left: 21, top: 47, w: 100 }, tall: { left: 77, top: 9, w: 17 }, rotate: -6, depth: 0.5 },
  { id: 'honey', wide: { left: 80, top: 21, w: 100 }, tall: { left: 83, top: 71, w: 15 }, rotate: 6, depth: 0.55 },
  { id: 'rich', wide: { left: 30, top: 60, w: 105 }, rotate: 5, depth: 0.45 },
  { id: 'shame', wide: { left: 91, top: 50, w: 95 }, tall: { left: 60, top: 89, w: 17 }, rotate: -6, depth: 0.5 },
];
const stickerCards: DeskCard[] = STICKER_SPOTS.flatMap(({ id, ...spot }) => {
  const s = stickers.find((st) => st.id === id);
  return s ? [{ src: stickerUrl(s), alt: s.label, bare: true, ...spot }] : [];
});
// stickers first, so the projects sit in front of them
const allCards = [...stickerCards, ...desk];

interface ItemProps {
  card: DeskCard;
  spot: Spot;
  index: number;
  px: MotionValue<number>;
  py: MotionValue<number>;
  scrolled: MotionValue<number>;
  ready: boolean;
}

function DeskItem({ card, spot, index, px, py, scrolled, ready }: ItemProps) {
  const x = useTransform(px, (v) => v * card.depth);
  const y = useTransform([py, scrolled], ([dy, sy]: number[]) => dy * card.depth - sy * 0.16 * card.depth);
  const rotateY = useTransform(px, (v) => v * 0.03 * card.depth);
  const rotateX = useTransform(py, (v) => v * -0.03 * card.depth);
  const z = card.depth * 70;
  // from the middle of the hero to this card's place
  const fromX = ((50 - spot.left) / 100) * window.innerWidth;
  const fromY = ((50 - spot.top) / 100) * window.innerHeight;

  return (
    <motion.div className={styles.parallax} style={{ left: `${spot.left}%`, top: `${spot.top}%`, x, y, rotateX, rotateY, z }}>
      <motion.div
        className={card.bare ? styles.bare : styles.card}
        style={{ width: `calc(${spot.w} * var(--unit))`, rotate: card.rotate }}
        // Everything leaves the middle of the screen together and eases into its place in about a second, slowing
        // smoothly with no bounce, growing a little on the way.
        initial={{ opacity: 0, scale: 0.55, x: fromX, y: fromY }}
        animate={ready ? { opacity: 1, scale: 1, x: 0, y: 0 } : undefined}
        transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1], delay: 0.08 + index * 0.015, opacity: { duration: 0.3, delay: 0.08 + index * 0.015 } }}
      >
        <img src={card.bare ? card.src : asset(card.src)} alt={card.bare ? '' : card.alt} draggable={false} />
      </motion.div>
    </motion.div>
  );
}

export function Hero() {
  const { ready } = useReady();
  const { hero } = useContent();
  const t = useT();
  const reduce = !!useReducedMotion();
  const tall = useMedia('(max-width: 900px)');
  // with a finger the first screen has to scroll like any other: the desk is dragged with a mouse only
  const canDrag = useMedia('(hover: hover) and (pointer: fine)') && !reduce;
  const { scrollY } = useScroll();
  // The hero stays behind the whole page. Once the next section has covered it, its cards stop moving and are not painted.
  const scrolled = useTransform(scrollY, (v) => (reduce ? 0 : Math.min(v, window.innerHeight)));
  const [covered, setCovered] = useState(false);
  useMotionValueEvent(scrollY, 'change', (v) => setCovered(v > window.innerHeight * 1.02));
  const px = useMotionValue(0);
  const py = useMotionValue(0);

  return (
    <section className={styles.hero} data-covered={covered || undefined} aria-label={t('hero.intro')}>
      <div className={styles.desk}>
        {allCards.map((c, i) => {
          const spot = tall ? c.tall : c.wide;
          return spot && <DeskItem key={c.alt} card={c} spot={spot} index={i} px={px} py={py} scrolled={scrolled} ready={ready} />;
        })}
      </div>

      {/* Invisible pan layer: drag anywhere on the background and the desk follows. */}
      {canDrag && (
        <motion.div
          className={styles.pan}
          style={{ x: px, y: py }}
          drag
          dragConstraints={{ left: -460, right: 460, top: -300, bottom: 300 }}
          dragElastic={0.3}
          dragTransition={{ power: 0.35, timeConstant: 320, bounceStiffness: 180, bounceDamping: 22 }}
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
                animate={ready ? { y: '0%' } : undefined}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.1 + li * 0.08 }}
              >
                {line}
              </motion.span>
            </span>
          ))}
        </h1>
        <motion.p
          className={styles.sub}
          initial={{ opacity: 0, y: 16 }}
          animate={ready ? { opacity: 1, y: 0 } : undefined}
          transition={{ duration: 0.7, delay: 0.3 }}
        >
          {hero.sub}
        </motion.p>
        <motion.div className={styles.actions} initial={{ opacity: 0, y: 16 }} animate={ready ? { opacity: 1, y: 0 } : undefined} transition={{ duration: 0.7, delay: 0.42 }}>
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
