import { useEffect, useRef } from 'react';
import { asset, type Project } from '@/data/projects';
import styles from './ProjectShot.module.scss';

/**
 * The picture of a project. Under the pointer its recording plays and the card is cut open like the fruit of the site:
 * a thin edge of rind, pith and flesh round it.
 */
export function ProjectShot({ project, sizes = '(max-width: 767px) 100vw, 50vw' }: { project: Project; sizes?: string }) {
  const video = useRef<HTMLVideoElement>(null);
  // every screenshot in img/shots has a half-size copy beside it
  const small = project.image.includes('/shots/') ? project.image.replace('.webp', '-sm.webp') : null;
  const shot = useRef<HTMLDivElement>(null);
  // the recording starts from its first frame whenever the card around it (data-shot) is entered, and rests outside
  useEffect(() => {
    const card = shot.current?.closest('[data-shot]');
    if (!card) return;
    const play = () => {
      const v = video.current;
      if (!v) return;
      v.currentTime = 0;
      void v.play().catch(() => undefined);
    };
    const stop = () => video.current?.pause();
    card.addEventListener('pointerenter', play);
    card.addEventListener('pointerleave', stop);
    return () => {
      card.removeEventListener('pointerenter', play);
      card.removeEventListener('pointerleave', stop);
    };
  }, []);

  return (
    <div ref={shot} className={styles.shot}>
      <span className={styles.core}>
        <img
          src={asset(project.image)}
          {...(small && { srcSet: `${asset(small)} 960w, ${asset(project.image)} 1920w`, sizes })}
          alt=""
          style={{ objectPosition: project.focus, scale: project.zoom, transformOrigin: project.focus }}
          loading="lazy"
          decoding="async"
        />
        {project.video && <video ref={video} className={styles.video} src={asset(project.video)} muted loop playsInline preload="none" />}
      </span>
    </div>
  );
}
