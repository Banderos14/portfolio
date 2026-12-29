import { useEffect, useRef, useState } from 'react';
import type { Shot } from '@/data/projectDetails';
import { asset, type Project } from '@/data/projects';
import { useT } from '@/i18n';
import { useContent } from '@/i18n/content';
import { Film } from './Film';
import styles from './Gallery.module.scss';

type Item = Shot & { kind: 'film' | 'screen' };

const small = (src: string) => asset(src.replace('.webp', '-thumb.webp'));

/** The film about the site and its three main screens, small, in one row; a press opens them one by one, whole, never larger than the window. */
export function Gallery({ project }: { project: Project }) {
  const t = useT();
  const { details } = useContent();
  const info = details[project.slug];
  const [at, setAt] = useState<number | null>(null);
  const box = useRef<HTMLDialogElement>(null);
  const items: Item[] = [
    ...(project.film ? [{ kind: 'film' as const, src: project.image, caption: t('gallery.film') }] : []),
    ...(info.gallery ?? []).map((g) => ({ ...g, kind: 'screen' as const })),
  ];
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
  if (!items.length) return null;
  const go = (by: number) => setAt((n) => ((n ?? 0) + by + items.length) % items.length);
  const item = at === null ? null : items[at];
  return (
    <section className={styles.gallery} aria-labelledby={`gallery-${project.slug}`}>
      <h3 id={`gallery-${project.slug}`} className="sr-only">
        {t('gallery.title')}
      </h3>
      <ul className={styles.cards}>
        {items.map((it, i) => (
          <li key={`${it.kind}${it.src}`} data-kind={it.kind}>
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
          </li>
        ))}
      </ul>
      {item && (
        <dialog
          ref={box}
          className={styles.viewer}
          data-native-cursor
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
          <figure className={styles.figure} data-kind={item.kind}>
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
