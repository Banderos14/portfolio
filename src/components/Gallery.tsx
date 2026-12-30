import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Shot } from '@/data/projectDetails';
import { asset, type Project } from '@/data/projects';
import { useT } from '@/i18n';
import { useContent } from '@/i18n/content';
import { scrollStyle } from './calm';
import { Film } from './Film';
import styles from './Gallery.module.scss';

type Item = Shot & { kind: 'film' | 'screen' };

/** How many stand in the row (see the styles). */
const ROW = 4;

const small = (src: string) => asset(src.replace('.webp', '-thumb.webp'));

/**
 * The film about the site and its main screens, small; a press opens them one by one, whole, never larger than the window. Four stand in a row
 * that can be scrolled, and the last one says how many more there are. `all`: there is room under them (a phone's block is taller), so all are laid out.
 */
export function Gallery({ project, all }: { project: Project; all: boolean }) {
  const t = useT();
  const { details } = useContent();
  const info = details[project.slug];
  const [at, setAt] = useState<number | null>(null);
  const box = useRef<HTMLDialogElement>(null);
  const items: Item[] = [
    ...(project.film ? [{ kind: 'film' as const, src: project.image, caption: t('gallery.film') }] : []),
    ...(info.gallery ?? []).map((g) => ({ ...g, kind: 'screen' as const })),
  ];
  // the first of the four that are seen; the row goes back to its beginning when it is laid out, or gathered again
  const row = useRef<HTMLUListElement>(null);
  const [first, setFirst] = useState(0);
  const more = !all && items.length > ROW;
  useLayoutEffect(() => {
    row.current?.scrollTo({ left: 0, behavior: 'instant' });
    setFirst(0);
  }, [all]);
  const step = () => {
    const [a, b] = [...(row.current?.children ?? [])] as HTMLElement[];
    return b ? b.offsetLeft - a.offsetLeft : 1;
  };
  const turn = (by: number) => row.current?.scrollBy({ left: by * step(), behavior: scrollStyle() });
  const before = first;
  const after = items.length - ROW - first;
  const open = at !== null;
  useEffect(() => {
    if (open) box.current?.showModal();
  }, [open]);
  // the page under it stays where it is
  useEffect(() => {
    if (!open) return;
    const bar = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.style.overflow = 'hidden';
    document.documentElement.style.paddingRight = `${bar}px`;
    return () => {
      document.documentElement.style.overflow = '';
      document.documentElement.style.paddingRight = '';
    };
  }, [open]);
  const go = (by: number) => setAt((n) => ((n ?? 0) + by + items.length) % items.length);
  // a finger turns the pictures over as in any album
  const from = useRef<{ x: number; y: number } | null>(null);
  if (!items.length) return null;
  const item = at === null ? null : items[at];
  return (
    <section className={styles.gallery} aria-labelledby={`gallery-${project.slug}`}>
      <h3 id={`gallery-${project.slug}`} className="sr-only">
        {t('gallery.title')}
      </h3>
      <ul ref={row} className={styles.cards} data-all={all || undefined} onScroll={(e) => setFirst(Math.round(e.currentTarget.scrollLeft / step()))}>
        {items.map((it, i) => (
          <li key={`${it.kind}${it.src}`} data-kind={it.kind} data-late={i >= ROW || undefined}>
            <button type="button" className={styles.card} onClick={() => setAt(i)} aria-label={it.caption} title={it.caption}>
              <span className={styles.thumb}>
                <img src={it.kind === 'film' ? asset(it.src.replace('.webp', '-sm.webp')) : small(it.src)} alt="" loading="lazy" decoding="async" />
                {it.kind === 'film' && (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M9 6.500v11l9-5.500z" fill="currentColor" />
                  </svg>
                )}
              </span>
            </button>
            {more && after > 0 && i === first + ROW - 1 && (
              <button type="button" className={styles.rest} onClick={() => turn(after)} aria-label={t('gallery.more', { n: after })}>
                +{after}
              </button>
            )}
            {more && after <= 0 && before > 0 && i === first && (
              <button type="button" className={styles.rest} onClick={() => turn(-before)} aria-label={t('gallery.more', { n: before })}>
                +{before}
              </button>
            )}
          </li>
        ))}
      </ul>
      {item && (
        <dialog
          ref={box}
          className={styles.viewer}
          aria-label={item.caption}
          onClose={() => setAt(null)}
          onClick={(e) => e.target === e.currentTarget && box.current?.close()}
          onKeyDown={(e) => {
            // Escape closes the picture, not the project under it
            if (e.key === 'Escape') e.nativeEvent.stopPropagation();
            if (item.kind === 'film' && (e.target as Element).matches('video')) return;
            if (e.key === 'ArrowRight') go(1);
            if (e.key === 'ArrowLeft') go(-1);
          }}
        >
          <figure
            className={styles.figure}
            data-kind={item.kind}
            onTouchStart={(e) => (from.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null)}
            onTouchEnd={(e) => {
              const start = from.current;
              from.current = null;
              // (on the film a finger pulls its own time bar)
              if (!start || item.kind === 'film') return;
              const x = e.changedTouches[0].clientX - start.x;
              if (Math.abs(x) > 44 && Math.abs(x) > 1.5 * Math.abs(e.changedTouches[0].clientY - start.y)) go(x < 0 ? 1 : -1);
            }}
          >
            {item.kind === 'film' ? (
              <Film key={item.src} name={project.film as string} lite={!project.filmFull} big autoPlay controls loop={false} poster={asset(item.src)} aria-label={item.caption} />
            ) : (
              <img key={item.src} src={asset(item.src)} {...(item.src.includes('/pages/') && { srcSet: `${asset(item.src.replace('.webp', '-1600.webp'))} 1600w, ${asset(item.src)} 3840w`, sizes: '80vw' })} alt={item.caption} />
            )}
            <figcaption>
              <span>{item.caption}</span>
              <span className={styles.count}>
                {(at ?? 0) + 1} / {items.length}
              </span>
            </figcaption>
          </figure>
          <div className={styles.keys}>
            <button type="button" onClick={() => go(-1)} aria-label={t('gallery.back')}>
              ←
            </button>
            <button type="button" onClick={() => go(1)} aria-label={t('gallery.next')}>
              →
            </button>
            <button type="button" onClick={() => box.current?.close()} aria-label={t('works.close')}>
              ×
            </button>
          </div>
        </dialog>
      )}
    </section>
  );
}
