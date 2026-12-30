import { useEffect, useRef, useState } from 'react';
import { asset, type Project } from '@/data/projects';
import { tallOf } from '@/data/tall';
import { wantsCalm } from './calm';
import { Film } from './Film';
import { DeviceShell } from './DeviceShell';
import { useTouch, type Held } from './screens';
import { useInMiddle } from './useInMiddle';
import styles from './ProjectShot.module.scss';

// Under a finger one recording may be shown in two places, on its card and in the project that was opened from it: each goes on from where the other was.
const reached = new Map<string, number>();

/**
 * The picture of a project. Under the pointer its recording plays and the card is cut open like the fruit of the site:
 * a thin edge of rind, pith and flesh round it. Where there is no pointer, both happen to the card in the middle of the window.
 * `held`: the site as it is on a phone or on a tablet, for a visitor who holds one.
 */
export function ProjectShot({ project, held = null, sizes = '(max-width: 767px) 100vw, 50vw' }: { project: Project; held?: Held | null; sizes?: string }) {
  const film = useRef<HTMLVideoElement>(null);
  const upright = held ? tallOf(project.slug, held) : null;
  const video = upright ? upright.film : project.video;
  // every screenshot in img/shots has a half-size copy beside it
  const small = project.image.includes('/shots/') ? project.image.replace('.webp', '-sm.webp') : null;
  // the projects with a recording have a larger picture too, photographed together with it
  const full = project.video ? 2560 : 1920;
  const shot = useRef<HTMLDivElement>(null);
  const touch = useTouch();
  const looked = useInMiddle(shot, touch);
  // fetched once the card comes near, where there is a pointer to play it with
  const [near, setNear] = useState(false);
  // shown only when it really runs: until then the picture stays
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!shot.current || touch) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '25% 0px' });
    io.observe(shot.current);
    return () => io.disconnect();
  }, [touch]);
  // the recording starts from its first frame whenever the card around it (data-shot) is entered, and rests outside
  const [over, setOver] = useState(false);
  useEffect(() => {
    const card = shot.current?.closest('[data-shot]');
    if (!card || touch) return;
    const enter = () => setOver(true);
    const leave = () => setOver(false);
    card.addEventListener('pointerenter', enter);
    card.addEventListener('pointerleave', leave);
    return () => {
      card.removeEventListener('pointerenter', enter);
      card.removeEventListener('pointerleave', leave);
    };
  }, [touch]);
  const plays = touch ? looked.here && !wantsCalm() : over;
  const fetched = touch ? looked.near && !wantsCalm() : near;
  useEffect(() => {
    const v = film.current;
    if (!v) return;
    if (!plays) return v.pause();
    // under a finger it goes on from where it was: the card may only have been scrolled past and back
    if (!touch) v.currentTime = 0;
    else if (video) {
      const at = reached.get(video);
      if (at !== undefined && Math.abs(v.currentTime - at) > 0.3) v.currentTime = at;
    }
    void v.play().catch(() => undefined);
  }, [plays, fetched, touch, video]);

  const framing = upright ? undefined : { objectPosition: project.focus, transform: project.zoom ? `scale(${project.zoom})` : undefined, transformOrigin: project.focus };
  const picture = upright
    ? { src: upright.image, srcSet: upright.srcSet, sizes: held === 'pad' ? '60vw' : '100vw' }
    : { src: asset(project.image), ...(small && { srcSet: `${asset(small)} 960w, ${asset(project.image)} ${full}w`, sizes }) };

  const screen = (
    <>
        <img {...picture} alt="" style={framing} loading="lazy" decoding="async" />
        {/* (on a phone it is not even in the page before it is needed: a row of waiting films costs memory there) */}
        {video && (!touch || fetched) && (
          <span className={styles.films} data-on={playing || undefined}>
            <Film ref={film} name={video} style={framing} preload={fetched ? 'auto' : 'none'} onPlaying={() => setPlaying(true)} onTimeUpdate={(e) => touch && plays && reached.set(video, e.currentTarget.currentTime)} onLoadedData={(e) => {
              const at = touch && reached.get(video);
              if (at && Math.abs(e.currentTarget.currentTime - at) > 0.3) e.currentTarget.currentTime = at;
              if (plays) void e.currentTarget.play().catch(() => undefined);
            }} />
          </span>
        )}
    </>
  );
  // a visitor on a phone sees a phone, the site on its screen, and one on a tablet a tablet
  if (upright && held) {
    return (
      <div ref={shot} className={styles.shot} data-tall>
        <DeviceShell held={held} bar={upright.bar}>{screen}</DeviceShell>
      </div>
    );
  }
  return (
    <div ref={shot} className={styles.shot} data-looked={(touch && looked.here) || undefined}>
      <span className={styles.core} data-round>
        {screen}
      </span>
    </div>
  );
}
