import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { asset, type Project } from '@/data/projects';
import { useContent } from '@/i18n/content';
import { useT } from '@/i18n';
import type { UiKey } from '@/i18n/ui';
import { scrollStyle, wantsCalm } from './calm';
import { useNav } from './Juice';
import { ProjectShot } from './ProjectShot';
import { WipeButton } from './WipeButton';
import styles from './WorkBoard.module.scss';

const STATUSES = ['In production', 'In development', 'Live', 'Concept', 'macOS app'];
const FLY = { type: 'spring', stiffness: 170, damping: 26, mass: 0.9 } as const;

/** The open project: short first, then everything about it. */
function Details({ project, onClose }: { project: Project; onClose: () => void }) {
  const { details } = useContent();
  const t = useT();
  const nav = useNav();
  const info = details[project.slug];
  // the keyboard and a screen reader follow the project to where it opened
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  const status = STATUSES.includes(project.status) ? t(`status.${project.status}` as UiKey) : project.status;

  return (
    <motion.div className={styles.details} initial={{ opacity: 0, x: 48 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}>
      <button type="button" className={styles.close} onClick={onClose}>
        {t('works.close')} ×
      </button>
      <h2 ref={heading} tabIndex={-1} className={styles.title}>
        {project.title}
      </h2>
      <p className={styles.short}>{project.short}</p>
      <ul className={styles.tags} aria-label={t('cases.builtWith')}>
        {project.tags.map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
      <dl className={styles.facts}>
        <div>
          <dt>{t('project.kind')}</dt>
          <dd>{project.context}</dd>
        </div>
        <div>
          <dt>{t('project.year')}</dt>
          <dd>{project.year}</dd>
        </div>
        {info?.role && (
          <div>
            <dt>{t('project.role')}</dt>
            <dd>{info.role}</dd>
          </div>
        )}
        <div>
          <dt>{t('project.status')}</dt>
          <dd>{status}</dd>
        </div>
      </dl>
      <p>{project.desc}</p>
      {info?.features && (
        <>
          <h3>{t('cases.whatItDoes')}</h3>
          <ul className={styles.list}>
            {info.features.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </>
      )}
      {info?.how && (
        <>
          <h3>{t('works.how')}</h3>
          <ol className={styles.list}>
            {info.how.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ol>
        </>
      )}
      {info?.audience && (
        <>
          <h3>{t('works.who')}</h3>
          <p>{info.audience}</p>
        </>
      )}
      <div className={styles.links}>
        <WipeButton arrow onClick={() => nav.to(`/works/${project.slug}`)}>
          {t('works.fullPage')}
        </WipeButton>
        {project.live && (
          <WipeButton href={project.live} external arrow>
            {t('cases.openSite')}
          </WipeButton>
        )}
        {project.github && (
          <WipeButton href={project.github} external arrow>
            {t('cases.githubTitle')}
          </WipeButton>
        )}
        {!project.live && !project.github && <span className="label">{t('cases.notPublic')}</span>}
      </div>
    </motion.div>
  );
}

/**
 * All projects on one board. A click lifts a project out of its place to the top left and tells it in full on the right;
 * choosing another sends the first one back to its place while the second flies up.
 */
export function WorkBoard({ projects, selected, onSelect }: { projects: Project[]; selected: string | null; onSelect: (slug: string | null) => void }) {
  const t = useT();
  const stage = useRef<HTMLDivElement>(null);
  const open = projects.find((p) => p.slug === selected);
  // closed again: back to the card it came from
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (!selected && last.current) document.getElementById(`open-${last.current}`)?.focus({ preventScroll: true });
    last.current = selected;
  }, [selected]);

  useEffect(() => {
    if (!selected || !stage.current) return;
    // The opened project sits at the top of the page: go back up to it, unless it is already in view. Going to the very top
    // (not just to the project) keeps the header from lying across a half-scrolled title.
    const top = stage.current.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.45) window.scrollTo({ top: 0, behavior: scrollStyle() });
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onSelect(null);
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [selected, onSelect]);

  return (
    <div className={styles.board}>
      <div ref={stage}>
        {open && (
          <div className={styles.stage}>
            <motion.div key={`picture-${open.slug}`} layoutId={`work-${open.slug}`} layoutDependency={selected} className={styles.lifted} transition={FLY}>
              {open.video ? (
                <video src={asset(open.video)} poster={asset(open.image)} autoPlay={!wantsCalm()} controls={wantsCalm()} muted loop playsInline />
              ) : (
                <img src={asset(open.image)} alt={open.title} />
              )}
            </motion.div>
            <Details key={`details-${open.slug}`} project={open} onClose={() => onSelect(null)} />
          </div>
        )}
      </div>

      <ul className={styles.grid}>
        {projects.map((p, i) => (
          <motion.li
            key={p.slug}
            layout="position"
            // only a project being lifted out or put back moves the cards; without this they would also fly in from the corner
            // each time the hidden page is shown
            layoutDependency={selected}
            className={styles.place}
            data-open={p.slug === selected || undefined}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ layout: FLY, opacity: { duration: 0.5, delay: i * 0.04 } }}
          >
            {p.slug === selected ? (
              <button type="button" className={styles.empty} onClick={() => onSelect(null)} aria-label={t('works.close')} />
            ) : (
              <motion.div layoutId={`work-${p.slug}`} layoutDependency={selected} className={styles.card} data-shot transition={FLY}>
                <ProjectShot project={p} sizes="(max-width: 560px) 100vw, (max-width: 900px) 50vw, 33vw" />
                <button id={`open-${p.slug}`} type="button" className={styles.hit} onClick={() => onSelect(p.slug)} aria-label={t('cases.details', { title: p.title })} data-cursor="view" />
              </motion.div>
            )}
            <span className={styles.name}>{p.title}</span>
            <span className={styles.line}>{p.short}</span>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
