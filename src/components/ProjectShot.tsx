import { useRef } from 'react';
import { asset, type Project } from '@/data/projects';
import styles from './ProjectShot.module.scss';

interface Props {
  project: Project;
  /** Slimmer frame, used by the collage on the landing page. */
  thin?: boolean;
  /** Another picture in place of the project's main still (the gallery of an opened project). */
  image?: string;
}

/**
 * The picture of a project, framed like a tablet. Only the picture reacts to the pointer: the recording starts from its first
 * frame on entry and stops on leave, while the text underneath has no hover logic of its own.
 */
export function ProjectShot({ project, thin, image }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const play = () => {
    const v = video.current;
    if (!v) return;
    v.currentTime = 0;
    void v.play().catch(() => undefined);
  };
  const stop = () => video.current?.pause();

  return (
    <div className={thin ? `${styles.shot} ${styles.thin}` : styles.shot} onMouseEnter={play} onMouseLeave={stop}>
      <img key={image ?? project.image} className={styles.still} src={asset(image ?? project.image)} alt="" style={{ objectPosition: project.focus }} loading="lazy" />
      {project.video && !image && <video ref={video} className={styles.video} src={asset(project.video)} muted loop playsInline preload="metadata" />}
    </div>
  );
}
