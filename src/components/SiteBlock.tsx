import { useEffect, useRef, useState, type RefObject } from 'react';
import { LIVE } from '@/data/live';
import { asset, type Project } from '@/data/projects';
import { useT } from '@/i18n';
import { wantsCalm } from './calm';
import { useGrow, type Change } from './deviceChange';
import { LiveFrame } from './LiveFrame';
import styles from './SiteBlock.module.scss';

// longer than the hand rests between two turns of the wheel
const STILL_MS = 600;
// the theatre's first screen comes in slowly: by then it looks like its picture
const THEATRE_MS = 3000;

/** Whether the site of a block should be there: from most of a screen before the block is in sight, once the page has stopped, for a site takes a moment to start and
 *  that must not be felt under a moving page. It goes again, in the same quiet way, when the block is well out of reach (a way back up does not start it anew) or its page is left. */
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
    // (of several reports that come at once only the last one counts)
    const near = new IntersectionObserver((all) => {
      if (all[all.length - 1].isIntersecting) return;
      wanted = false;
      settle();
    }, { rootMargin: '250% 0px' });
    const seen = new IntersectionObserver((all) => {
      if (!all[all.length - 1].isIntersecting) return;
      wanted = true;
      settle();
    }, { rootMargin: '80% 0px' });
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

/** The theatre's curtain: closed until somebody is looking, then it opens, once, onto the picture of the first screen. */
function useCurtain(box: RefObject<HTMLElement>, has: boolean) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const e = box.current;
    if (!e || !has) return;
    const seen = new IntersectionObserver((all) => {
      if (!all[all.length - 1].isIntersecting) return;
      setOpen(true);
      seen.disconnect();
    }, { threshold: 0.35 });
    seen.observe(e);
    return () => seen.disconnect();
  }, [box, has]);
  return open;
}

/** A project on the landing page: the picture of its first screen, and over it the site itself, to be scrolled and pressed right there. */
export function SiteBlock({ project, change, sizes }: { project: Project; change: Change; sizes: string }) {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const site = LIVE[project.slug];
  // it starts while the one before it is still being read
  const present = usePresence(box);
  const device = change.shown;
  useGrow(box, device);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (present) return;
    window.clearTimeout(arrival.current);
    setReady(false);
  }, [present]);
  // the first screen exactly as the site draws it in this block: one takes the other's place unseen
  const image = site.curtain ? '/img/shots/tete-stage.webp' : project.image;
  const [curtain] = useState(() => !!site.curtain && !wantsCalm());
  const open = useCurtain(box, curtain);
  const arrival = useRef(0);
  const arrived = () => {
    // the curtain drawn here is the one that opens: the site's own would open behind it
    const page = curtain && box.current?.querySelector('iframe')?.contentDocument;
    if (page) page.head.append(Object.assign(page.createElement('style'), { textContent: '[class*="_stage_"]:has(> [class*="_panelLeft_"]){display:none}' }));
    window.clearTimeout(arrival.current);
    arrival.current = window.setTimeout(() => setReady(true), curtain ? THEATRE_MS : 0);
  };
  return (
    <div ref={box} className={styles.block} data-device={device}>
      <img src={asset(image)} srcSet={`${asset(image.replace('.webp', '-sm.webp'))} 960w, ${asset(image)} 2560w`} sizes={sizes} alt={project.title} loading="lazy" decoding="async" />
      {present && (
        <div className={styles.site} data-on={ready || change.changed || undefined}>
          <LiveFrame site={site} title={t('live.site', { title: project.title })} change={change} onReady={arrived} />
        </div>
      )}
      {curtain && (
        <span className={styles.curtain} data-parted={open || change.changed || undefined} aria-hidden="true">
          <i style={{ backgroundImage: `url(${asset('/img/shots/tete-curtain.webp')})` }} />
          <i style={{ backgroundImage: `url(${asset('/img/shots/tete-curtain.webp')})` }} />
        </span>
      )}
    </div>
  );
}
