import type { MouseEvent, ReactNode } from 'react';
import { motion } from 'motion/react';
import type { Project } from '@/data/projects';
import { useT } from '@/i18n';
import { useNav } from './Juice';
import { ProjectShot } from './ProjectShot';
import { rise } from './rise';
import styles from './ScatterGrid.module.scss';

// how wide each picture gets, for the browser to pick a file
const SIZES = ['(max-width: 767px) 100vw, 83vw', '(max-width: 767px) 100vw, 58vw', '(max-width: 767px) 100vw, 42vw'];

/**
 * The landing page's projects as one composition (see the styles). The whole card is a link: the picture plays the recording
 * on hover, a click pours over to the project's own page. `more` (the way to the rest) takes the free corner at the bottom left.
 */
export function ScatterGrid({ projects, more }: { projects: Project[]; more: ReactNode }) {
  const nav = useNav();
  const t = useT();
  const open = (path: string) => (e: MouseEvent) => {
    // new tab, new window and the like stay the browser's business
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    nav.to(path);
  };
  return (
    <ul className={styles.grid}>
      {projects.map((p, i) => (
        <motion.li key={p.slug} className={styles.card} {...rise()}>
          <a className={styles.link} data-shot href={`#/works/${p.slug}`} onClick={open(`/works/${p.slug}`)} aria-label={t('cases.details', { title: p.title })} data-cursor="view">
            {/* the picture grows from 92% over about a second as it arrives */}
            <motion.span className={styles.picture} initial={{ scale: 0.92 }} whileInView={{ scale: 1 }} viewport={{ once: true, margin: '0px 0px -12% 0px' }} transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}>
              <ProjectShot project={p} sizes={SIZES[i]} />
            </motion.span>
            <span className={styles.words}>
              <span className={styles.name}>{p.title}</span>
              <span className={styles.about}>
                <span className={styles.short}>{p.short}</span>
                <span className={styles.tools}>{p.tags.join(', ')}</span>
              </span>
            </span>
          </a>
        </motion.li>
      ))}
      <li className={styles.more}>{more}</li>
    </ul>
  );
}
