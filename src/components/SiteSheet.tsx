import { useCallback, useEffect, useRef, useState } from 'react';
import { LIVE } from '@/data/live';
import type { Project } from '@/data/projects';
import { tallOf } from '@/data/tall';
import { useT } from '@/i18n';
import { wantsCalm } from './calm';
import { setTheme } from './cleanTheme';
import { useHeld } from './screens';
import { WipeButton } from './WipeButton';
import styles from './SiteSheet.module.scss';

const RISE: KeyframeAnimationOptions = { duration: 460, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' };
const SINK: KeyframeAnimationOptions = { duration: 300, easing: 'cubic-bezier(0.5, 0, 0.8, 0.4)', fill: 'forwards' };
const DOWN = 'translateY(100%)';

/**
 * The site itself over the whole screen of a phone or a tablet, in its own size and not drawn small in a block: it scrolls under the finger
 * like any other site, and the page under it waits where it was. Only one site is ever alive, and only while it is looked at.
 */
export function SiteSheet({ project, onClose }: { project: Project; onClose: () => void }) {
  const t = useT();
  const box = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const site = LIVE[project.slug];
  const held = useHeld();
  const [risen, setRisen] = useState(false);
  const [there, setThere] = useState(false);
  // written before the frame asks for the page, which reads it before its first paint
  useState(() => {
    try {
      if (site.theme) localStorage.setItem(...site.theme);
    } catch {
      // storage blocked: the site follows the system
    }
  });

  useEffect(() => {
    const e = box.current;
    if (!e) return;
    e.showModal();
    // the sheet itself, not its button: Safari would draw the keyboard's ring round that after a tap
    e.focus({ preventScroll: true });
    // a site is a whole page to start: it is asked for once the sheet has come up, and is not felt in its movement
    if (wantsCalm()) return setRisen(true);
    const up = e.animate([{ transform: DOWN }, { transform: 'none' }], RISE);
    up.onfinish = () => setRisen(true);
    return () => up.cancel();
  }, []);

  // the page under it stays where it is
  useEffect(() => {
    const root = document.documentElement;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = '';
    };
  }, []);

  const leaving = useRef(false);
  const leave = useCallback(() => {
    const e = box.current;
    if (!e || leaving.current) return;
    leaving.current = true;
    if (wantsCalm()) return e.close();
    e.animate([{ transform: 'none' }, { transform: DOWN }], SINK).onfinish = () => e.close();
  }, []);

  const picture = tallOf(project.slug, held ?? 'phone')?.srcSet;
  return (
    <dialog
      ref={box}
      className={styles.sheet}
      tabIndex={-1}
      aria-label={t('live.site', { title: project.title })}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        leave();
      }}
    >
      <div className={styles.bar}>
        <span className={styles.name}>{project.title}</span>
        <WipeButton arrow="close" onClick={leave}>
          {t('works.close')}
        </WipeButton>
      </div>
      <div className={styles.site} data-there={there || undefined}>
        {picture && <img srcSet={picture} sizes="100vw" alt="" />}
        {!there && <span className={styles.wait} role="status" aria-label={t('wish.loading')} />}
        {risen && (
          <iframe
            ref={frame}
            src={site.src}
            title={t('live.site', { title: project.title })}
            onLoad={() => {
              const page = frame.current?.contentDocument;
              if (page && site.theme) setTheme(page, site.theme[1]);
              setThere(true);
            }}
          />
        )}
      </div>
    </dialog>
  );
}
