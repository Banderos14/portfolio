import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { asset, type Project } from '@/data/projects';
import { socials } from '@/data/content';
import { useContent } from '@/i18n/content';
import { useT } from '@/i18n';
import type { UiKey } from '@/i18n/ui';
import { ProjectShot } from '@/components/ProjectShot';
import { useNav } from '@/components/Juice';
import { WipeButton } from '@/components/WipeButton';
import { stickers, stickerUrl } from '@/wish/stickerData';
import styles from './Works.module.scss';

interface Placed {
  key: number;
  sticker: (typeof stickers)[number];
  x: number;
  y: number;
  turn: number;
}


/** Project sheet: the full description, the feature list, and a gallery that can be paged through. */
const STATUSES = ['In production', 'In development', 'Live', 'Concept', 'macOS app'];
const statusText = (t: (k: UiKey) => string, status: string) => (STATUSES.includes(status) ? t(`status.${status}` as UiKey) : status);

function ProjectSheet({ project, onClose }: { project: Project; onClose: () => void }) {
  const { details } = useContent();
  const t = useT();
  const info = details[project.slug];
  const shots = info?.gallery ?? [{ src: project.image, caption: project.title }];
  const [i, setI] = useState(0);
  const href = project.live ?? project.github;

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setI((v) => (v + 1) % shots.length);
      if (e.key === 'ArrowLeft') setI((v) => (v - 1 + shots.length) % shots.length);
    };
    window.addEventListener('keydown', key);
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', key);
      document.documentElement.style.overflow = prev;
    };
  }, [onClose, shots.length]);

  return (
    <motion.div className={styles.sheetBackdrop} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-label={project.title}
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 30 }}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className={styles.close} onClick={onClose} aria-label={t('works.close')}>
          {t('works.close')}
        </button>
        <div className={styles.viewer}>
          <img className={styles.viewerImg} src={asset(shots[i].src)} alt={shots[i].caption} />
          {shots.length > 1 && (
            <div className={styles.thumbs}>
              {shots.map((s, n) => (
                <button key={s.src} type="button" className={styles.thumb} aria-pressed={n === i} onClick={() => setI(n)}>
                  <img src={asset(s.src)} alt="" loading="lazy" />
                  <span>{s.caption}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className={styles.info}>
          <span className="label">
            {project.context} · {info?.role}
          </span>
          <h2 className={styles.sheetTitle}>{project.title}</h2>
          <p className={styles.sheetDesc}>{project.desc}</p>
          {info?.features && (
            <>
              <span className="label">{t('works.core')}</span>
              <ul className={styles.tags}>
                {info.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </>
          )}
          {info?.how && (
            <>
              <span className="label">{t('works.how')}</span>
              <ol className={styles.how}>
                {info.how.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ol>
            </>
          )}
          {info?.audience && (
            <>
              <span className="label">{t('works.who')}</span>
              <p className={styles.sheetDesc}>{info.audience}</p>
            </>
          )}
          <span className="label">{t('cases.builtWith')}</span>
          <ul className={styles.tags}>
            <li className={styles.status}>{statusText(t, project.status)}</li>
            {project.tags.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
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
            {!href && <span className="label">{t('cases.notPublic')}</span>}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/** Stickers pop up under the pointer as it moves across the closing block, one after another and never the same twice in a row. */
function StickerTrail({ children }: { children: React.ReactNode }) {
  const [placed, setPlaced] = useState<Placed[]>([]);
  const last = useRef({ x: -999, y: -999 });
  const count = useRef(0);

  const onMove = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    if (Math.hypot(x - last.current.x, y - last.current.y) < 150) return;
    last.current = { x, y };
    const n = count.current++;
    const next: Placed = { key: n, sticker: stickers[n % stickers.length], x, y, turn: ((n * 37) % 30) - 15 };
    setPlaced((list) => [...list.slice(-4), next]);
  };

  return (
    <section className={styles.closing} onPointerMove={onMove} aria-labelledby="works-cta">
      <div className={styles.trail} aria-hidden="true">
        {placed.map((p) => (
          <motion.img
            key={p.key}
            className={styles.sticker}
            src={stickerUrl(p.sticker)}
            alt=""
            initial={{ scale: 0.2, opacity: 0, rotate: p.turn - 25 }}
            animate={{ scale: 1, opacity: 1, rotate: p.turn }}
            transition={{ type: 'spring', stiffness: 320, damping: 18 }}
            style={{ left: p.x, top: p.y }}
          />
        ))}
      </div>
      {children}
    </section>
  );
}

/** The full list of work. White while the projects are read, then it turns dark for the closing line, as the home page does. */
export default function Works() {
  const nav = useNav();
  const { projects, repos } = useContent();
  const t = useT();
  const [dark, setDark] = useState(false);
  const [open, setOpen] = useState<Project | null>(null);
  const closing = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const check = () => {
      const top = closing.current?.getBoundingClientRect().top ?? Infinity;
      setDark(top < window.innerHeight * 0.75);
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, []);

  return (
    <main className={styles.page} data-tone={dark ? 'dark' : 'paper'}>
      <header className={styles.head}>
        <motion.h1 className={styles.title} initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}>
          {t('works.title')}
        </motion.h1>
      </header>

      <ol className={styles.list}>
        {projects.map((p, i) => (
          <motion.li
            key={p.slug}
            className={styles.item}
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '0px 0px -8% 0px' }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: (i % 3) * 0.06 }}
          >
            <ProjectShot project={p} />
            <button type="button" className={styles.open} onClick={() => setOpen(p)} aria-label={t('cases.details', { title: p.title })} data-cursor="view">
              <span className="label">
                {String(i + 1).padStart(2, '0')} · {statusText(t, p.status)}
              </span>
              <span className={styles.name}>{p.title}</span>
              <span className={styles.more}>{t('works.more')}</span>
            </button>
          </motion.li>
        ))}
      </ol>

      <section className={styles.repos} aria-labelledby="more-repos">
        <h2 id="more-repos" className={styles.reposTitle}>
          {t('works.repos')}
        </h2>
        <ul className={styles.repoList}>
          {repos.map((r) => (
            <li key={r.name}>
              <a href={r.github} target="_blank" rel="noreferrer noopener">
                <span>{r.title}</span>
                <span className="label">{r.name}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.repos} aria-labelledby="elsewhere">
        <h2 id="elsewhere" className={styles.reposTitle}>
          {t('works.elsewhere')}
        </h2>
        <ul className={styles.repoList}>
          {socials.map((s) => (
            <li key={s.id}>
              <a href={s.href} target="_blank" rel="noreferrer noopener">
                <span>{s.label}</span>
                <span className="label">{t('works.open')}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <div ref={closing}>
        <StickerTrail>
          <h2 id="works-cta" className={styles.cta}>
            {t('works.ctaLine1')}
            <br />
            {t('works.ctaLine2')}
          </h2>
          <WipeButton arrow variant="chip" onClick={() => nav.section('contact')}>
            {t('nav.start')}
          </WipeButton>
        </StickerTrail>
      </div>
      <AnimatePresence>{open && <ProjectSheet project={open} onClose={() => setOpen(null)} />}</AnimatePresence>
      <p className={styles.legal}>© 2026 Anton Shyshenko</p>
    </main>
  );
}
