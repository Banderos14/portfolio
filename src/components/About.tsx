import { useEffect, useRef, useState } from 'react';
import { animate, motion, useInView } from 'motion/react';
import { useContent } from '@/i18n/content';
import { useT } from '@/i18n';
import type { UiKey } from '@/i18n/ui';
import { asset } from '@/data/projects';
import { rise } from './rise';
import { Words } from './Words';
import { ToolIcon } from './ToolIcon';
import { useNav } from './Juice';
import { WipeButton } from './WipeButton';
import styles from './About.module.scss';

function Counter({ value, suffix }: { value: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' });
  const [n, setN] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const c = animate(0, value, { duration: 1.6, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => setN(Math.round(v)) });
    return () => c.stop();
  }, [inView, value]);

  return (
    <span ref={ref}>
      {n}
      {suffix && <span className={styles.plus}>{suffix}</span>}
    </span>
  );
}

const reveal = {
  initial: { opacity: 0, y: 50 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '0px 0px -10% 0px' },
  transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] },
} as const;

/**
 * Same layout as the reference About: a huge heading; on the left a plain portrait with the stack as icon rows;
 * on the right a bold intro, the three texts, minimal stats and a call to action.
 */
const GROUP_KEY: Record<string, UiKey> = {
  Frontend: 'group.frontend',
  Backend: 'group.backend',
  '3D & motion': 'group.motion',
  Tools: 'group.tools',
  Communication: 'group.communication',
};

const BLOCK_KEY: Record<string, UiKey> = { profile: 'about.profile', product: 'about.product', direction: 'about.direction' };

export function About() {
  const nav = useNav();
  const { about } = useContent();
  const t = useT();
  return (
    <section id="about" className={styles.about} aria-labelledby="about-title">
      <h2 id="about-title" className={styles.title} aria-label={about.title.join(' ')}>
        <Words lines={about.title} />
      </h2>

      <div className={styles.grid}>
        <div className={styles.side}>
        <motion.figure
          className={styles.portrait}
          initial={{ opacity: 0, y: 60, rotate: -3 }}
          whileInView={{ opacity: 1, y: 0, rotate: 0 }}
          viewport={{ once: true, margin: '0px 0px -10% 0px' }}
          transition={{ type: 'spring', stiffness: 80, damping: 16 }}
        >
          <img src={asset('/img/portrait.webp')} srcSet={`${asset('/img/portrait-md.webp')} 1280w, ${asset('/img/portrait.webp')} 2560w`} sizes="930px" alt={t('about.portrait')} loading="lazy" />
        </motion.figure>
        <motion.dl className={styles.groups} {...rise()}>
        {about.groups.map((g) => (
          <div key={g.label} className={styles.group}>
            <dt className="label">{GROUP_KEY[g.label] ? t(GROUP_KEY[g.label]) : g.label}</dt>
            <dd>
              {g.items.map((i) => (
                <ToolIcon key={i.name} name={i.name} href={i.href} />
              ))}
            </dd>
          </div>
        ))}
        </motion.dl>
        </div>

        <div className={styles.copy}>
          <motion.p className={styles.intro} {...reveal}>
            {about.intro[0]}
            <br />
            {about.intro[1]}
          </motion.p>

          <div className={styles.blocks}>
            {about.blocks.map((b, i) => (
              <motion.div key={b.id} className={styles.block} data-pos={i} {...reveal} transition={{ ...reveal.transition, delay: i * 0.1 }}>
                <span className="label">{BLOCK_KEY[b.id] ? t(BLOCK_KEY[b.id]) : b.title}</span>
                {b.paragraphs.map((text) => (
                  <p key={text}>{text}</p>
                ))}
              </motion.div>
            ))}
          </div>

        </div>
      </div>

      <ul className={styles.stats}>
        {about.stats.map((s, i) => (
          <motion.li key={s.label} {...reveal} transition={{ ...reveal.transition, delay: i * 0.1 }}>
            <strong className={styles.value}>
              <Counter value={s.value} suffix={s.suffix} />
            </strong>
            <span>{s.label}</span>
          </motion.li>
        ))}
      </ul>

      <motion.div className={styles.cta} {...rise()}>
        <WipeButton arrow="down" onClick={() => nav.section('contact')}>
          {t('about.cta')}
        </WipeButton>
      </motion.div>
    </section>
  );
}
