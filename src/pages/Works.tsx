import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { motion } from 'motion/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { socials } from '@/data/content';
import { useContent } from '@/i18n/content';
import { useT } from '@/i18n';
import { BRAND } from '@/components/brandIcons';
import { useNav } from '@/components/Juice';
import { WorkBoard } from '@/components/WorkBoard';
import { WipeButton } from '@/components/WipeButton';
import { ProjectPage } from './ProjectPage';
import { stickers, stickerUrl } from '@/wish/stickerData';
import styles from './Works.module.scss';

interface Placed {
  key: number;
  sticker: (typeof stickers)[number];
  x: number;
  y: number;
  turn: number;
}

const EASE = [0.16, 1, 0.3, 1] as const;
const ICONS = { linkedin: 'linkedin', github: 'GitHub', instagram: 'instagram' } as const;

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
    // enough of them stay to reach from one edge of the screen to the other
    const keep = Math.ceil(box.width / 150);
    setPlaced((list) => [...list.slice(1 - keep), next]);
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
  const { projects } = useContent();
  const t = useT();
  const [dark, setDark] = useState(false);
  const { pathname, state } = useLocation();
  const navigate = useNavigate();
  const slug = pathname.startsWith('/works/') ? pathname.slice('/works/'.length) : null;
  const project = projects.find((p) => p.slug === slug);
  // The project lifted out of the board. It is a step in the browser's history, so Back puts it away and does not leave the page.
  const selected = pathname === '/works' ? ((state as { open?: string } | null)?.open ?? null) : null;
  const select = useCallback(
    (next: string | null) => {
      if (next) navigate('/works', { state: { open: next }, replace: !!selected });
      else if (selected) navigate(-1);
    },
    [navigate, selected],
  );
  const closing = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const check = () => {
      const box = closing.current?.getBoundingClientRect();
      // zero height: the page is hidden behind another one
      if (box?.height) setDark(box.top < window.innerHeight * 0.75);
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, []);

  return (
    <main className={styles.page} data-tone={dark ? 'dark' : 'paper'}>
      {project ? (
        <ProjectPage key={project.slug} project={project} />
      ) : (
        <>
          <header className={styles.head}>
            <motion.h1 className={styles.title} initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.9, ease: EASE }}>
              {t('works.title')}
            </motion.h1>
          </header>
          <div className={styles.grid}>
            <WorkBoard projects={projects} selected={selected} onSelect={select} />
          </div>
        </>
      )}

      <div ref={closing}>
        <StickerTrail>
          <h2 id="works-cta" className={styles.cta}>
            {t('works.ctaLine1')}
            <br />
            {t('works.ctaLine2')}
          </h2>
          <div className={styles.actions}>
            <WipeButton arrow variant="chip" onClick={() => nav.section('contact')}>
              {t('nav.start')}
            </WipeButton>
            <ul className={styles.socials}>
              {socials.map((s) => (
                <li key={s.id}>
                  <a href={s.href} target="_blank" rel="noreferrer noopener" aria-label={s.label} title={s.label}>
                    <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
                      <path d={BRAND[ICONS[s.id]]} />
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </StickerTrail>
      </div>
      <p className={styles.legal}>© 2026 Anton Shyshenko</p>
    </main>
  );
}
