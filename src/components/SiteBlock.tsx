import { useEffect, useRef, useState, type RefObject } from 'react';
import { LIVE } from '@/data/live';
import { asset, type Project } from '@/data/projects';
import { useT } from '@/i18n';
import { useGrow, type Change } from './deviceChange';
import { LiveFrame } from './LiveFrame';
import styles from './SiteBlock.module.scss';

const STILL_MS = 300;

/** Whether the site of a block should be there: once the block is in sight (`early`: half a screen before that) and the page has stopped, for a site takes a moment to start and
 *  that must not be felt under a moving page. It goes again, in the same quiet way, when the block is a screen away or its page is left. */
function usePresence(box: RefObject<HTMLElement>, early: boolean) {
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
    // (of several reports that come at once only the last one counts)
    const near = new IntersectionObserver((all) => {
      if (all[all.length - 1].isIntersecting) return;
      wanted = false;
      settle();
    }, { rootMargin: '100% 0px' });
    const seen = new IntersectionObserver((all) => {
      if (!all[all.length - 1].isIntersecting) return;
      wanted = true;
      settle();
    }, early ? { rootMargin: '55% 0px' } : { threshold: 0.35 });
    near.observe(e);
    seen.observe(e);
    window.addEventListener('scroll', settle, { passive: true });
    return () => {
      window.clearTimeout(timer);
      near.disconnect();
      seen.disconnect();
      window.removeEventListener('scroll', settle);
    };
  }, [box, early]);
  return present;
}

/** A project on the landing page: the picture of its first screen, and over it the site itself, to be scrolled and pressed right there. */
export function SiteBlock({ project, change, sizes }: { project: Project; change: Change; sizes: string }) {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const site = LIVE[project.slug];
  // it starts while the one before it is still being read; not with a curtain, which would open with nobody looking
  const present = usePresence(box, !site.curtain);
  const device = change.shown;
  useGrow(box, device);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!present) setReady(false);
  }, [present]);
  return (
    <div ref={box} className={styles.block} data-device={device}>
      <img src={asset(project.image)} srcSet={`${asset(project.image.replace('.webp', '-sm.webp'))} 960w, ${asset(project.image)} 2560w`} sizes={sizes} alt={project.title} loading="lazy" decoding="async" />
      {present && (
        <div className={styles.site} data-on={ready || change.changed || undefined}>
          <LiveFrame site={site} title={t('live.site', { title: project.title })} change={change} onReady={() => setReady(true)} />
        </div>
      )}
    </div>
  );
}
