import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { askTargets } from '@/data/content';
import { useContent } from '@/i18n/content';
import { useT } from '@/i18n';
import { AiLink } from './AiLink';
import { usePhone } from './screens';
import styles from './AskDock.module.scss';

/**
 * The small pill fixed to the bottom-left corner, like the reference: a label and the assistant icons.
 * On a computer it belongs to the first screen: further down it would lie across the words. On a phone it goes along, in the colour of the page,
 * until the Ask block, which has the same links.
 */
export function AskDock() {
  const t = useT();
  const phone = usePhone();
  const { askPrompt } = useContent();
  const q = encodeURIComponent(askPrompt);
  const [away, setAway] = useState(false);

  useEffect(() => {
    const check = () => {
      const vh = window.innerHeight;
      const ask = phone && document.getElementById('ask');
      setAway(ask ? ask.getBoundingClientRect().top < vh * 0.6 : window.scrollY > vh * 0.6);
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => {
      window.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
    };
  }, [phone]);

  return (
    <motion.div
      className={styles.dock}
      data-chrome
      initial={false}
      // gone altogether once it is away: Safari paints the strip under the page in the colour of whatever is fixed there, seen or not
      animate={{ y: away ? 90 : 0, opacity: away ? 0 : 1, display: away ? 'none' : 'flex' }}
      transition={{
        duration: 0.8,
        ease: [0.16, 1, 0.3, 1],
        display: { delay: away ? 0.8 : 0, duration: 0 },
      }}
    >
      <span className={styles.label}>{t(phone ? 'ask.dockShort' : 'ask.dock')}</span>
      <div className={styles.icons}>
        {askTargets.map((target) => (
          <AiLink key={target.id} id={target.id} label={target.label} href={target.url(q)} />
        ))}
      </div>
    </motion.div>
  );
}
