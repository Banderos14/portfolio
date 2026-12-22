import { useRef, useState } from 'react';
import { motion, useMotionValueEvent, useScroll } from 'motion/react';
import { useContent } from '@/i18n/content';
import { useT } from '@/i18n';
import styles from './Proof.module.scss';

type CardData = ReturnType<typeof useContent>['proofCards'][number];

// Measured on the reference: the section holds the heading for 211vh of scrolling. The cards are not animated at all, they
// simply lie on the page 72, 129 and 179vh below the top of the section and travel with the scroll (so the browser moves
// them, smoothly, and the last one leaves just as the section ends).
const STARTS = [72, 129, 179];

/** A card lies on the page and scrolls with it. Its quote mark turns in 3D; hovering turns the whole card over. */
function Card({ card, index }: { card: CardData; index: number }) {
  const [tapped, setTapped] = useState(false);
  const t = useT();
  return (
    <li className={styles.item} data-slot={index} style={{ ['--start' as string]: `${STARTS[index]}vh` }}>
      <div className={styles.float} data-slot={index}>
        <button type="button" className={styles.card} data-flipped={tapped} aria-label={t('proof.turnLabel', { name: card.name })} onClick={() => setTapped((v) => !v)}>
          <span className={styles.face}>
            <span className={styles.quoteBox} aria-hidden="true">
              <span className={styles.quote}>“</span>
            </span>
            <span className={styles.meta}>
              <span className={styles.name}>{card.name}</span>
              <span className={styles.field}>{card.field}</span>
            </span>
            <span className={styles.turn}>{t('proof.turn')}</span>
            <span className={styles.fold} aria-hidden="true" />
          </span>
          <span className={`${styles.face} ${styles.back}`}>
            <span className={styles.text}>{card.back}</span>
            <span className={styles.who}>{card.name}</span>
          </span>
        </button>
      </div>
    </li>
  );
}

export function Proof() {
  const { proofCards } = useContent();
  const t = useT();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  // Measured on the reference: the heading's fade is not tied to the scroll. Crossing 9% of the section starts one timed
  // transition (about 1.3s, a cubic ease-out) to 30% opacity and 85% size; crossing 93% starts the same one back.
  const [stepped, setStepped] = useState(false);
  useMotionValueEvent(scrollYProgress, 'change', (v) => setStepped(v >= 0.09 && v < 0.93));

  return (
    <section ref={ref} className={styles.proof} aria-labelledby="proof-title">
      <div className={styles.pin}>
        <motion.h2
          id="proof-title"
          className={styles.title}
          animate={{ opacity: stepped ? 0.3 : 1, scale: stepped ? 0.85 : 1 }}
          transition={{ duration: 1.3, ease: [0.33, 1, 0.68, 1] }}
        >
          {t('proof.title1')}
          <br />
          {t('proof.title2')}
        </motion.h2>
      </div>
      <ul className={styles.stage}>
        {proofCards.map((c, i) => (
          <Card key={c.name} card={c} index={i} />
        ))}
      </ul>
    </section>
  );
}
