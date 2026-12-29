import { useEffect, useRef, useState, type RefObject } from 'react';
import { LIVE } from '@/data/live';
import { asset, type Project } from '@/data/projects';
import { useT } from '@/i18n';
import { useGrow, type Device } from './deviceChange';
import { LiveFrame } from './LiveFrame';
import styles from './SiteBlock.module.scss';

const STILL_MS = 300;

/** Whether the site of a block should be there: once the block is in sight and the page has stopped, for a site takes a moment to start and
 *  that must not be felt under a moving page. It goes again, in the same quiet way, when the block is a screen away or its page is left. */
function usePresence(box: RefObject<HTMLElement>) {
  const [present, setPresent] = useState(false);
  useEffect(() => {
    const e = box.current;
    if (!e) return;
    let wanted = false;
    let timer = 0;
    const settle = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setPresent(wanted), STILL_MS);
    };
    const near = new IntersectionObserver(([i]) => {
      if (i.isIntersecting) return;
      wanted = false;
      settle();
    }, { rootMargin: '100% 0px' });
    const seen = new IntersectionObserver(([i]) => {
      if (!i.isIntersecting) return;
      wanted = true;
      settle();
    }, { threshold: 0.35 });
    near.observe(e);
    seen.observe(e);
    window.addEventListener('scroll', settle, { passive: true });
    return () => {
      window.clearTimeout(timer);
      near.disconnect();
      seen.disconnect();
      window.removeEventListener('scroll', settle);
    };
  }, [box]);
  return present;
}

/** A project on the landing page: the picture of its first screen, and over it the site itself, to be scrolled and pressed right there. */
export function SiteBlock({ project, device, sizes }: { project: Project; device: Device; sizes: string }) {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const present = usePresence(box);
  useGrow(box, device);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!present) setReady(false);
  }, [present]);
  const site = LIVE[project.slug];
  return (
    <div ref={box} className={styles.block} data-device={device}>
      <img src={asset(project.image)} srcSet={`${asset(project.image.replace('.webp', '-sm.webp'))} 960w, ${asset(project.image)} 2560w`} sizes={sizes} alt={project.title} loading="lazy" decoding="async" />
      {present && (
        <div className={styles.site} data-on={ready || device !== 'desktop' || undefined}>
          <LiveFrame site={site} title={t('live.site', { title: project.title })} device={device} onReady={() => setReady(true)} />
        </div>
      )}
    </div>
  );
}
