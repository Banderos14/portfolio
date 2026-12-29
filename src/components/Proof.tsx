import { Fragment, useRef, useState } from 'react';
import { motion, useMotionValueEvent, useScroll } from 'motion/react';
import { useContent } from '@/i18n/content';
import { useT } from '@/i18n';
import { useOnScreen } from './useOnScreen';
import styles from './Proof.module.scss';

type CardData = ReturnType<typeof useContent>['proofCards'][number];

// The heading steps back once the section has travelled this share of the screen past the top: the first card is well in by then.
const STEP_BACK = 0.15;
// The last card has cleared the heading once its bottom edge is this high on the screen.
const CLEARED = 0.38;
const LINES = ['proof.title1', 'proof.title2'] as const;

/** A card lies on the page and scrolls with it. Its quote mark turns in 3D; hovering turns the whole card over. */
function Card({ card, index }: { card: CardData; index: number }) {
  const [tapped, setTapped] = useState(false);
  const t = useT();
  const item = useRef<HTMLLIElement>(null);
  // the quote mark starts turning when its own card comes into view, and rests while it is away
  useOnScreen(item);
  return (
    <li ref={item} className={styles.item} data-slot={index}>
      <div className={styles.float} data-slot={index}>
        <button type="button" className={styles.card} data-flipped={tapped} aria-label={t('proof.turnLabel', { name: card.name })} onClick={() => setTapped((v) => !v)}>
          <span className={styles.face}>
            <span className={styles.quoteBox} aria-hidden="true">
              <span className={styles.quote}>“</span>
            </span>
            <span className={styles.meta}>
              <span className={styles.name}>{card.name}</span>
              <span className={styles.row}>
                <span>{card.field}</span>
                <span className={styles.turn}>
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.7M20 4v4.7h-4.7M20 12a8 8 0 0 1-13.7 5.6L4 15.3M4 20v-4.7h4.7" />
                  </svg>
                  {t('proof.turn')}
                </span>
              </span>
            </span>
            <span className={styles.fold} aria-hidden="true" />
          </span>
          <span className={`${styles.face} ${styles.back}`}>
            <span className={styles.text}>{card.back}</span>
            <span className={styles.who}>
              {card.name}
              <span>{card.by}</span>
            </span>
          </span>
        </button>
      </div>
    </li>
  );
}

/**
 * The heading rises word by word, then holds its place while the cards travel up the page in front of it, left, right, left.
 * The cards simply lie on the page, one after another, so they move exactly with the scroll. As soon as the last one has
 * gone, the heading comes back to full strength and leaves with the page.
 */
export function Proof() {
  const { proofCards } = useContent();
  const t = useT();
  const ref = useRef<HTMLElement>(null);
  const cards = useRef<HTMLUListElement>(null);
  const { scrollY } = useScroll();
  // Not tied to the scroll: crossing into the cards starts one timed transition, leaving them runs it back.
  const [stepped, setStepped] = useState(false);
  useMotionValueEvent(scrollY, 'change', () => {
    const last = cards.current?.lastElementChild;
    if (!ref.current || !last) return;
    const vh = window.innerHeight;
    setStepped(ref.current.getBoundingClientRect().top < -STEP_BACK * vh && last.getBoundingClientRect().bottom > CLEARED * vh);
  });

  let order = 0;
  return (
    <section ref={ref} className={styles.proof} aria-labelledby="proof-title">
      <div className={styles.pin}>
        <motion.h2
          id="proof-title"
          className={styles.title}
          animate={{ opacity: stepped ? 0.3 : 1, scale: stepped ? 0.85 : 1 }}
          transition={{ duration: 1.3, ease: [0.33, 1, 0.68, 1] }}
        >
          {LINES.map((key) => (
            <span key={key} className={styles.line}>
              {t(key)
                .split(' ')
                .map((word) => (
                  <Fragment key={word}>
                    <motion.span
                      className={styles.word}
                      initial={{ opacity: 0, y: 48 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: order++ * 0.07 }}
                    >
                      {word}
                    </motion.span>{' '}
                  </Fragment>
                ))}
            </span>
          ))}
        </motion.h2>
      </div>
      <ul ref={cards} className={styles.stage}>
        {proofCards.map((c, i) => (
          <Card key={c.name} card={c} index={i} />
        ))}
      </ul>
    </section>
  );
}
