import { useRef } from 'react';
import { motion, useInView } from 'motion/react';
import { HOME_SLUGS } from '@/data/projects';
import { useContent } from '@/i18n/content';
import { useT } from '@/i18n';
import { useNav } from './Juice';
import { ProjectRows } from './ProjectRows';
import { WipeButton } from './WipeButton';
import styles from './Cases.module.scss';

export function Cases() {
  const { projects: all } = useContent();
  // the landing page shows a few (HOME_SLUGS); all of them live on the Work page
  const projects = HOME_SLUGS.flatMap((slug) => all.filter((p) => p.slug === slug));
  const t = useT();
  const nav = useNav();
  const maskRef = useRef<HTMLDivElement>(null);
  // watched on the mask, not on the heading: the heading starts below the mask's clip, where nothing of it is 'in view'
  const titleIn = useInView(maskRef, { once: true });

  return (
    <section id="work" className={styles.cases} aria-labelledby="work-title">
      <div className={styles.head}>
        <div ref={maskRef} className={styles.mask}>
          {/* the words come up one after another, as on the reference */}
          <h2 id="work-title" className={styles.title} aria-label={t('cases.title')}>
            {t('cases.title')
              .split(' ')
              .map((word, i) => (
                <motion.span
                  key={`${word}-${i}`}
                  aria-hidden="true"
                  className={styles.word}
                  initial={{ y: '105%' }}
                  animate={titleIn ? { y: '0%' } : undefined}
                  transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: i * 0.08 }}
                >
                  {word}
                </motion.span>
              ))}
          </h2>
        </div>
      </div>

      <div id="work-list">
        <ProjectRows
          projects={projects}
          more={
            <>
              <p>{t('cases.rest')}</p>
              <WipeButton arrow onClick={() => nav.to('/works')}>
                {t('cases.all')}
              </WipeButton>
            </>
          }
        />
      </div>
    </section>
  );
}
