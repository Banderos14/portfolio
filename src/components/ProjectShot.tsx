import { useEffect, useRef, useState } from 'react';
import { asset, type Project } from '@/data/projects';
import { Film } from './Film';
import styles from './ProjectShot.module.scss';

/**
 * The picture of a project. Under the pointer its recording plays and the card is cut open like the fruit of the site:
 * a thin edge of rind, pith and flesh round it.
 */
export function ProjectShot({ project, sizes = '(max-width: 767px) 100vw, 50vw' }: { project: Project; sizes?: string }) {
  const film = useRef<HTMLVideoElement>(null);
  // every screenshot in img/shots has a half-size copy beside it
  const small = project.image.includes('/shots/') ? project.image.replace('.webp', '-sm.webp') : null;
  // the projects with a recording have a larger picture too, photographed together with it
  const full = project.video ? 2560 : 1920;
  const shot = useRef<HTMLDivElement>(null);
  // fetched once the card comes near, where there is a pointer to play it with
  const [near, setNear] = useState(false);
  // shown only when it really runs: until then the picture stays
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!shot.current || !window.matchMedia('(hover: hover)').matches) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '25% 0px' });
    io.observe(shot.current);
    return () => io.disconnect();
  }, []);
  // the recording starts from its first frame whenever the card around it (data-shot) is entered, and rests outside
  const [over, setOver] = useState(false);
  useEffect(() => {
    const card = shot.current?.closest('[data-shot]');
    if (!card) return;
    const enter = () => setOver(true);
    const leave = () => setOver(false);
    card.addEventListener('pointerenter', enter);
    card.addEventListener('pointerleave', leave);
    return () => {
      card.removeEventListener('pointerenter', enter);
      card.removeEventListener('pointerleave', leave);
    };
  }, []);
  useEffect(() => {
    const v = film.current;
    if (!v) return;
    if (!over) return v.pause();
    v.currentTime = 0;
    void v.play().catch(() => undefined);
  }, [over, near]);

  const framing = { objectPosition: project.focus, transform: project.zoom ? `scale(${project.zoom})` : undefined, transformOrigin: project.focus };

  return (
    <div ref={shot} className={styles.shot}>
      <span className={styles.core} data-round>
        <img
          src={asset(project.image)}
          {...(small && { srcSet: `${asset(small)} 960w, ${asset(project.image)} ${full}w`, sizes })}
          alt=""
          style={framing}
          loading="lazy"
          decoding="async"
        />
        {project.video && (
          <span className={styles.films} data-on={playing || undefined}>
            <Film ref={film} name={project.video} style={framing} preload={near ? 'auto' : 'none'} onPlaying={() => setPlaying(true)} onLoadedData={(e) => over && void e.currentTarget.play().catch(() => undefined)} />
          </span>
        )}
      </span>
    </div>
  );
}
