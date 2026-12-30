import { useCallback, useEffect } from 'react';
import { motion } from 'motion/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useContent } from '@/i18n/content';
import { useT } from '@/i18n';
import { Footer } from '@/components/Footer';
import { useNav, type Passed } from '@/components/Juice';
import { PageStage, type Tone } from '@/components/PageStage';
import { StickerTrail } from '@/components/StickerTrail';
import { WorkBoard } from '@/components/WorkBoard';
import { WipeButton } from '@/components/WipeButton';
import { Words } from '@/components/Words';
import { rise } from '@/components/rise';
import styles from './Works.module.scss';

const EASE = [0.16, 1, 0.3, 1] as const;
/** White while the projects are read, then dark for the closing line. */
const workTone = (): Tone => {
  const box = document.getElementById('works-end')?.getBoundingClientRect();
  // zero height: one project is shown by itself, and there is no closing line
  return box?.height && box.top < window.innerHeight * 0.75 ? 'dark' : 'paper';
};

/** The full list of work. White while the projects are read, then it turns dark for the closing line, which uncovers the same footer as the landing page. */
export default function Works() {
  const nav = useNav();
  const { projects } = useContent();
  const t = useT();
  const { pathname, state } = useLocation();
  const navigate = useNavigate();
  // The project lifted out of the board: by its own address (from the landing page, or a link sent to somebody), or by a click on its card.
  // The latter is a step in the browser's history, so Back puts it away and does not leave the page.
  const slug = pathname.startsWith('/works/') ? pathname.slice('/works/'.length) : null;
  const asked = slug ?? (state as { open?: string } | null)?.open ?? null;
  const selected = projects.some((p) => p.slug === asked) ? asked : null;
  // no such project: the board, under its own address
  const lost = !!slug && !selected;
  useEffect(() => {
    if (lost) navigate('/works', { replace: true });
  }, [lost, navigate]);
  // asked for on the landing page: the project by itself, down to its tools, and Close leads back there
  const alone = (selected && (state as Passed | null)?.alone) || null;
  const select = useCallback(
    (next: string | null) => {
      if (alone) nav.back();
      else if (next) navigate('/works', { state: { open: next }, replace: !!selected });
      else if (slug) navigate('/works', { replace: true });
      else if (selected) navigate(-1);
    },
    [alone, nav, navigate, selected, slug],
  );
  return (
    <main data-alone={!!alone || undefined} className={styles.work}>
      <PageStage tone={workTone} className={styles.page}>
        <header className={styles.head} data-fly="title">
          <motion.h1 className={styles.title} initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.9, ease: EASE }}>
            {t('works.title')}
          </motion.h1>
        </header>
        <div className={styles.grid}>
          <WorkBoard projects={projects} selected={selected} onSelect={select} alone={!!alone} />
        </div>

        <div id="works-end" className={styles.closingBox}>
          <StickerTrail className={styles.closing} aria-labelledby="works-cta">
            <h2 id="works-cta" className={styles.cta} aria-label={`${t('works.ctaLine1')} ${t('works.ctaLine2')}`}>
              <Words lines={[t('works.ctaLine1'), t('works.ctaLine2')]} />
            </h2>
            <motion.div className={styles.start} {...rise(0.3)}>
              <WipeButton arrow variant="chip" onClick={() => nav.section('contact')}>
                {t('nav.start')}
              </WipeButton>
            </motion.div>
          </StickerTrail>
        </div>
      </PageStage>
      {!alone && <Footer />}
    </main>
  );
}
