import { useRef } from 'react';
import { asset, type Project } from '@/data/projects';
import styles from './ProjectShot.module.scss';

/**
 * The picture of a project, framed like a tablet. Only the picture reacts to the pointer: the recording starts from its first
 * frame on entry and stops on leave, while the text underneath has no hover logic of its own.
 */
export function ProjectShot({ project, sizes = '(max-width: 767px) 100vw, 50vw' }: { project: Project; sizes?: string }) {
  const video = useRef<HTMLVideoElement>(null);
  // every screenshot in img/shots has a half-size copy beside it
  const small = project.image.includes('/shots/') ? project.image.replace('.webp', '-sm.webp') : null;
  const play = () => {
    const v = video.current;
    if (!v) return;
    v.currentTime = 0;
    void v.play().catch(() => undefined);
  };
  const stop = () => video.current?.pause();

  return (
    <div className={styles.shot} onMouseEnter={play} onMouseLeave={stop}>
      <img
        className={styles.still}
        src={asset(project.image)}
        {...(small && { srcSet: `${asset(small)} 960w, ${asset(project.image)} 1920w`, sizes })}
        alt=""
        style={{ objectPosition: project.focus }} loading="lazy"
        decoding="async"
      />
      {project.video && <video ref={video} className={styles.video} src={asset(project.video)} muted loop playsInline preload="none" />}
    </div>
  );
}
