import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { askTargets } from '@/data/content';
import { useContent } from '@/i18n/content';
import { useT } from '@/i18n';
import { AiLink } from './AiLink';
import styles from './AskDock.module.scss';

/**
 * The small pill fixed to the bottom-left corner, like the reference: a label and the assistant icons.
 * It slides away once the "Ask your AI about me" block comes into view, and stays gone down to the end of the page —
 * there the same links are already on the screen.
 */
export function AskDock() {
  const t = useT();
  const { askPrompt } = useContent();
  const q = encodeURIComponent(askPrompt);
  const [away, setAway] = useState(false);

  useEffect(() => {
    const check = () => {
      const ask = document.getElementById('ask');
      if (!ask) return;
      // gone as soon as the block's top has climbed into the lower part of the screen
      setAway(ask.getBoundingClientRect().top < window.innerHeight * 0.85);
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => {
      window.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
    };
  }, []);

  return (
    <motion.div
      className={styles.dock}
      data-chrome
      initial={false}
      animate={{ y: away ? 90 : 0, opacity: away ? 0 : 1, visibility: away ? 'hidden' : 'visible' }}
      transition={{
        duration: 0.8,
        ease: [0.16, 1, 0.3, 1],
        visibility: { delay: away ? 0.8 : 0, duration: 0 },
      }}
    >
      <span className={styles.label}>{t('ask.dock')}</span>
      <div className={styles.icons}>
        {askTargets.map((target) => (
          <AiLink key={target.id} id={target.id} label={target.label} href={target.url(q)} />
        ))}
      </div>
    </motion.div>
  );
}
