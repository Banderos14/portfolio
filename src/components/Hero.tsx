import { motion, useMotionValue, useScroll, useTransform, useReducedMotion, type MotionValue } from 'motion/react';
import { useContent } from '@/i18n/content';
import { useT } from '@/i18n';
import { asset } from '@/data/projects';
import { stickers, stickerUrl } from '@/wish/stickerData';
import { scrollToId } from './Juice';
import { useReady } from './Ready';
import { WipeButton } from './WipeButton';
import styles from './Hero.module.scss';

interface DeskCard {
  src: string;
  alt: string;
  left: string;
  top: string;
  w: number;
  rotate: number;
  depth: number;
  /** Stickers from the Wish page: no frame, already a data URL. */
  bare?: boolean;
}

// Cards are scattered around the headline like objects on a desk. Dragging the background
// pans the whole desk: near cards (higher depth) travel further and tilt, so it reads as 3D.
const desk: DeskCard[] = [
  // A composed frame round the headline, not a scatter: two rows of cards above and below, a column on each side, every
  // card tilted only a couple of degrees (alternating), and in each group one card lies a little over its neighbour.
  { src: '/img/tete/home-fr.webp', alt: 'Tête-à-Tête Theatre homepage', left: '31.5%', top: '10%', w: 260, rotate: -2, depth: 1 },
  { src: '/img/bearlycopy/details.webp', alt: 'BearlyCopy details view', left: '44%', top: '13%', w: 230, rotate: 2, depth: 0.8 },
  { src: '/img/projects/nice_gadgets.webp', alt: 'Nice Gadgets catalogue', left: '62%', top: '10%', w: 250, rotate: -2, depth: 1.2 },
  { src: '/img/portrait.webp', alt: 'Portrait of Anton', left: '3%', top: '17%', w: 190, rotate: -3, depth: 0.7 },
  { src: '/img/shots/soloway-1.webp', alt: 'Soloway', left: '8%', top: '33%', w: 250, rotate: 2, depth: 1.1 },
  { src: '/img/projects/mibike.webp', alt: 'MiBike landing page', left: '3%', top: '62%', w: 270, rotate: -2, depth: 1.4 },
  { src: '/img/projects/game_2048.webp', alt: '2048 game', left: '19%', top: '73%', w: 190, rotate: 3, depth: 0.7 },
  { src: '/img/projects/coffee_shop.webp', alt: 'Coffee Shop concept', left: '41%', top: '75%', w: 250, rotate: -2, depth: 1.2 },
  { src: '/img/projects/nice_cafe.webp', alt: 'Nice Café landing page', left: '76%', top: '36%', w: 250, rotate: 2, depth: 1.3 },
  { src: '/img/projects/portfolio.webp', alt: 'Portfolio v2', left: '70%', top: '55%', w: 260, rotate: -2, depth: 1 },
];

// A few of the monobank stickers, tucked behind the projects.
const STICKER_IDS = ['base', 'honey', 'rich', 'shame'];
const STICKER_SPOTS = [
  { left: '21%', top: '47%', w: 100, rotate: -6, depth: 0.5 },
  { left: '80%', top: '21%', w: 100, rotate: 6, depth: 0.55 },
  { left: '30%', top: '60%', w: 105, rotate: 5, depth: 0.45 },
  { left: '91%', top: '50%', w: 95, rotate: -6, depth: 0.5 },
];
const stickerCards: DeskCard[] = STICKER_IDS.flatMap((id, i) => {
  const s = stickers.find((st) => st.id === id);
  return s ? [{ src: stickerUrl(s), alt: s.label, bare: true, ...STICKER_SPOTS[i] }] : [];
});
// stickers first, so the projects sit in front of them
const allCards = [...stickerCards, ...desk];

interface ItemProps {
  card: DeskCard;
  index: number;
  px: MotionValue<number>;
  py: MotionValue<number>;
  scrollY: MotionValue<number>;
  ready: boolean;
}

function DeskItem({ card, index, px, py, scrollY, ready }: ItemProps) {
  const x = useTransform(px, (v) => v * card.depth);
  const y = useTransform([py, scrollY], ([dy, sy]: number[]) => dy * card.depth - sy * 0.16 * card.depth);
  const rotateY = useTransform(px, (v) => v * 0.03 * card.depth);
  const rotateX = useTransform(py, (v) => v * -0.03 * card.depth);
  const z = card.depth * 70;
  // from the middle of the hero to this card's place
  const fromX = ((50 - parseFloat(card.left)) / 100) * window.innerWidth;
  const fromY = ((50 - parseFloat(card.top)) / 100) * window.innerHeight;

  return (
    <motion.div className={styles.parallax} style={{ left: card.left, top: card.top, x, y, rotateX, rotateY, z }}>
      <motion.div
        className={card.bare ? styles.bare : styles.card}
        style={{ width: `calc(${card.w}px * var(--k))`, rotate: card.rotate }}
        // Measured on the reference: everything leaves the middle of the screen together and eases into its place in
        // about a second, slowing smoothly with no bounce, growing a little on the way.
        initial={{ opacity: 0, scale: 0.55, x: fromX, y: fromY }}
        animate={ready ? { opacity: 1, scale: 1, x: 0, y: 0 } : undefined}
        transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1], delay: 0.08 + index * 0.015, opacity: { duration: 0.3, delay: 0.08 + index * 0.015 } }}
      >
        <img src={card.bare ? card.src : asset(card.src)} alt={card.bare ? '' : card.alt} draggable={false} loading="eager" />
      </motion.div>
    </motion.div>
  );
}

export function Hero() {
  const { ready } = useReady();
  const { hero } = useContent();
  const t = useT();
  const reduce = !!useReducedMotion();
  const { scrollY } = useScroll();
  const px = useMotionValue(0);
  const py = useMotionValue(0);

  return (
    <section className={styles.hero} aria-label={t('hero.intro')}>
      <div className={styles.desk}>
        {allCards.map((c, i) => (
          <DeskItem key={c.alt} card={c} index={i} px={px} py={py} scrollY={reduce ? px : scrollY} ready={ready} />
        ))}
      </div>

      {/* Invisible pan layer: drag anywhere on the background and the desk follows. */}
      <motion.div
        className={styles.pan}
        style={{ x: px, y: py }}
        drag={!reduce}
        dragConstraints={{ left: -460, right: 460, top: -300, bottom: 300 }}
        dragElastic={0.3}
        dragTransition={{ power: 0.35, timeConstant: 320, bounceStiffness: 180, bounceDamping: 22 }}
        data-cursor="drag"
        aria-hidden="true"
      />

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
      </div>

      <div className={styles.scroll}>
        <span className={styles.scrollLabel}>{t('hero.scroll')}</span>
        <WipeButton variant="accent" arrow="down" label={t('hero.scrollDown')} onClick={() => scrollToId('work')} />
      </div>
    </section>
  );
}
