import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion, useInView } from 'motion/react';
import { asset, type Project } from '@/data/projects';
import type { Details } from '@/data/projectDetails';
import { useContent } from '@/i18n/content';
import { useT } from '@/i18n';
import type { UiKey } from '@/i18n/ui';
import { BRAND } from './brandIcons';
import { ProjectShot } from './ProjectShot';
import { WipeButton } from './WipeButton';
import styles from './Cases.module.scss';

// The status of a project is kept in English in the data and translated where it is shown.
const STATUSES = ['In production', 'In development', 'Live', 'Concept', 'macOS app'];

function useDesktop() {
  const [yes, setYes] = useState(() => (typeof window === 'undefined' ? true : window.matchMedia('(min-width: 768px)').matches));
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const on = () => setYes(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return yes;
}

function shotsOf(p: Project, details: Record<string, Details>, overview: string) {
  return [{ src: p.image, caption: overview }, ...(details[p.slug]?.gallery ?? [])];
}

function Thumbs({ project, active, onPick }: { project: Project; active: number; onPick: (i: number) => void }) {
  const { details } = useContent();
  const t = useT();
  const shots = shotsOf(project, details, t('cases.overview'));
  if (shots.length < 2) return null;
  return (
    <ul className={styles.thumbs}>
      {shots.map((s, i) => (
        <li key={`${i}-${s.src}`}>
          <button type="button" className={styles.thumb} aria-pressed={i === active} aria-label={s.caption} onClick={() => onPick(i)}>
            <img src={asset(s.src)} alt="" loading="lazy" />
          </button>
        </li>
      ))}
    </ul>
  );
}

/** A row of labels. The text sits in a span: on hover it slides right and an accent square appears on the left, the tag keeps its size. */
function TagList({ items }: { items: string[] }) {
  return (
    <ul className={styles.tags}>
      {items.map((t) => (
        <li key={t}>
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

function Status({ project }: { project: Project }) {
  const t = useT();
  const known = STATUSES.includes(project.status);
  return (
    <p className={styles.status} data-state={project.status === 'In development' ? 'dev' : project.status === 'Concept' ? 'idea' : 'live'}>
      <span className={styles.dot} aria-hidden="true" />
      {known ? t(`status.${project.status}` as UiKey) : project.status}
      {known && <small>{t(`statusNote.${project.status}` as UiKey)}</small>}
    </p>
  );
}

/** The links of a project, stacked and left-aligned: the live site as a line that fills on hover, the repository as a plain GitHub icon button under it. */
function OpenLinks({ project }: { project: Project }) {
  const t = useT();
  if (!project.live && !project.github) return <span className="label">{t('cases.notPublic')}</span>;
  return (
    <div className={styles.openRow}>
      {project.live && (
        <a className={styles.next} href={project.live} target="_blank" rel="noreferrer noopener" aria-label={t('cases.openLive', { title: project.title })}>
          <span className={styles.nextLabel}>{t('cases.openSite')}</span>
          <span className={styles.nextName}>{project.title}</span>
          <span className={styles.nextBar} aria-hidden="true" />
        </a>
      )}
      {project.github && (
        <a className={styles.iconBtn} href={project.github} target="_blank" rel="noreferrer noopener" aria-label={t('cases.openGithub', { title: project.title })} title={t('cases.githubTitle')}>
          <span className={styles.slide}>
            {[0, 1].map((i) => (
              <svg key={i} viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
                <path d={BRAND.GitHub} />
              </svg>
            ))}
          </span>
        </a>
      )}
    </div>
  );
}

function Panel({ project, nextTitle, onClose, onNext }: { project: Project; nextTitle: string; onClose: () => void; onNext: () => void }) {
  const { details } = useContent();
  const t = useT();
  const info = details[project.slug];
  return (
    <div className={styles.panelBody}>
      <button type="button" className={styles.close} onClick={onClose} data-cursor="close">
        {t('cases.close')}
      </button>
      <span className="label">
        {project.context}
        {info?.role ? ` · ${info.role}` : ''}
      </span>
      <h3 className={styles.panelTitle}>{project.title}</h3>
      <p className={styles.panelDesc}>{project.desc}</p>
      <Status project={project} />
      {info?.features && <span className="label">{t('cases.whatItDoes')}</span>}
      {info?.features && (
        <TagList items={info.features} />
      )}
      <span className="label">{t('cases.builtWith')}</span>
      <TagList items={project.tags} />
      <div className={styles.links}>
        {project.live && (
          <WipeButton href={project.live} external arrow>
            {t('cases.liveSite')}
          </WipeButton>
        )}
        {project.github && (
          <WipeButton href={project.github} external arrow>
            {t('cases.source')}
          </WipeButton>
        )}
        {!project.live && !project.github && <span className="label">{t('cases.notPublic')}</span>}
      </div>
      <button type="button" className={styles.next} onClick={onNext}>
        <span className={styles.nextLabel}>{t('cases.nextProject')}</span>
        <span className={styles.nextName}>
          {nextTitle} <span className={styles.nextArrow}>→</span>
        </span>
        <span className={styles.nextBar} aria-hidden="true" />
      </button>
    </div>
  );
}

function Caption({ index, project }: { index: number; project: Project }) {
  return (
    <span className={styles.cap}>
      <span className="label">{String(index + 1).padStart(2, '0')}</span>
      <span className={styles.capName}>{project.title}</span>
    </span>
  );
}

function press(fn: () => void) {
  return (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fn();
    }
  };
}

export function Cases() {
  const { projects, details } = useContent();
  const t = useT();
  const ref = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const maskRef = useRef<HTMLDivElement>(null);
  const hoverTimer = useRef(0);
  // watched on the mask, not on the heading: the heading starts below the mask's clip, where nothing of it is 'in view'
  const titleIn = useInView(maskRef, { once: true });
  const desktop = useDesktop();
  // White at first, with the heading in ink; it turns dark as the list comes up, and white again at "A DECISION" (and back when scrolled up).
  const [tone, setTone] = useState<'paper' | 'dark'>('paper');
  // desktop: the project shown on the right (always one); phones: the row opened in place
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const [shot, setShot] = useState(0);

  const activate = (i: number) => {
    window.clearTimeout(hoverTimer.current);
    setActive(i);
    setShot(0);
  };
  // a short pause before a hover counts, so the preview does not flicker while the pointer crosses the list on its way to the picture
  const hoverIn = (i: number) => {
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => activate(i), 90);
  };
  const hoverOut = () => window.clearTimeout(hoverTimer.current);

  const revealStage = () => {
    const top = stageRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const toggle = (slug: string) => {
    const next = open === slug ? null : slug;
    setOpen(next);
    setShot(0);
    if (next) revealStage();
  };

  // phones: the next project in the list, wrapping around
  const next = (dir: 1 | -1) => {
    const i = projects.findIndex((p) => p.slug === open);
    if (i < 0) return;
    setOpen(projects[(i + dir + projects.length) % projects.length].slug);
    setShot(0);
    revealStage();
  };

  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const top = stageRef.current?.getBoundingClientRect().top;
      if (top === undefined) return;
      // dark while the projects are looked at; white again once "A DECISION" is in full view, together with the section below
      const next = document.getElementById('manifesto')?.getBoundingClientRect().top;
      if (next !== undefined && next < window.innerHeight * 0.65) setTone('paper');
      else setTone(top < window.innerHeight * 0.6 ? 'dark' : 'paper');
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
      window.clearTimeout(hoverTimer.current);
    };
  }, []);

  // up and down move through the list, and focusing a row selects it
  const onListKey = (e: KeyboardEvent<HTMLUListElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const rows = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button'));
    const at = rows.indexOf(document.activeElement as HTMLButtonElement);
    rows[Math.max(0, Math.min(rows.length - 1, at + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus();
  };

  return (
    <motion.section id="work" ref={ref} className={styles.cases} data-tone={tone} aria-labelledby="work-title">
      <div className={styles.head}>
        <div ref={maskRef} className={styles.mask}>
          <motion.h2
            id="work-title"
            className={styles.title}
            initial={{ y: '105%' }}
            animate={titleIn ? { y: '0%' } : undefined}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          >
            {t('cases.title')}
          </motion.h2>
        </div>
      </div>

      {desktop ? (
        <div ref={stageRef} className={styles.index}>
          <ul className={styles.list} onKeyDown={onListKey}>
            {projects.map((p, i) => (
              <li key={p.slug}>
                <button
                  type="button"
                  className={styles.row}
                  data-active={i === active ? '' : undefined}
                  aria-current={i === active}
                  onMouseEnter={() => hoverIn(i)}
                  onMouseLeave={hoverOut}
                  onFocus={() => activate(i)}
                  onClick={() => activate(i)}
                >
                  <span className="label">{String(i + 1).padStart(2, '0')}</span>
                  <span className={styles.rowMark} aria-hidden="true" />
                  <span className={styles.rowTitle}>{p.title}</span>
                  <span className={styles.rowStatus}>{STATUSES.includes(p.status) ? t(`status.${p.status}` as UiKey) : p.status}</span>
                </button>
              </li>
            ))}
          </ul>

          <div className={styles.previews}>
            {projects.map((p, i) => {
              const on = i === active;
              const g = shotsOf(p, details, t('cases.overview'));
              const info = details[p.slug];
              return (
                <div key={p.slug} className={styles.preview} data-on={on ? '' : undefined} aria-hidden={!on} {...(on ? {} : ({ inert: '' } as object))}>
                  <ProjectShot project={p} thin image={on && shot > 0 ? g[shot]?.src : undefined} />
                  <Thumbs project={p} active={on ? shot : 0} onPick={setShot} />
                  <Status project={p} />
                  <p className={styles.panelDesc}>{p.desc}</p>
                  {info?.features && (
                    <>
                      <span className="label">{t('cases.whatItDoes')}</span>
                      <TagList items={info.features} />
                    </>
                  )}
                  <span className="label">{t('cases.builtWith')}</span>
                  <TagList items={p.tags} />
                  <OpenLinks project={p} />
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div ref={stageRef} className={styles.stack}>
          {projects.map((p, i) => {
            const isOpen = p.slug === open;
            return (
              <article key={p.slug} className={styles.stackItem}>
                <div
                  role="button"
                  tabIndex={0}
                  className={styles.hit}
                  aria-expanded={isOpen}
                  aria-label={t(isOpen ? 'cases.toggleClose' : 'cases.toggleOpen', { title: p.title })}
                  onClick={() => toggle(p.slug)}
                  onKeyDown={press(() => toggle(p.slug))}
                >
                  <ProjectShot project={p} thin image={isOpen && shot > 0 ? shotsOf(p, details, t('cases.overview'))[shot]?.src : undefined} />
                  <div className={styles.capWrap}>
                    <Caption index={i} project={p} />
                  </div>
                </div>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      className={styles.stackPanel}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <Thumbs project={p} active={shot} onPick={setShot} />
                      <Panel project={p} nextTitle={projects[(i + 1) % projects.length].title} onClose={() => setOpen(null)} onNext={() => next(1)} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </article>
            );
          })}
        </div>
      )}

    </motion.section>
  );
}
