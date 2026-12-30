import { useRef, useState } from 'react';
import type { Project } from '@/data/projects';
import { useT } from '@/i18n';
import { wantsCalm } from './calm';
import { ProjectShot } from './ProjectShot';
import { SiteSheet } from './SiteSheet';
import { TapChip } from './TapChip';
import styles from './TouchSite.module.scss';

/**
 * A project under a finger. The site is not alive in the page, where it would hold the scroll and cost a phone its breath: its recording plays
 * while it is in the middle of the window, and a tap anywhere on it opens the working site over the whole screen.
 */
export function TouchSite({ project, tall, sizes }: { project: Project; tall: boolean; sizes?: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  // Only a finished tap presses it: a finger that comes down on it to scroll the page moves nothing here.
  const press = () => {
    if (wantsCalm()) return setOpen(true);
    card.current?.animate([{ scale: 1 }, { scale: 0.975, offset: 0.4 }, { scale: 1 }], { duration: 320, easing: 'ease-in-out' });
    window.setTimeout(() => setOpen(true), 150);
  };
  return (
    <div ref={card} className={styles.card} data-shot data-phone={tall || undefined}>
      <ProjectShot project={project} tall={tall} sizes={sizes} />
      <button type="button" className={styles.hit} onClick={press} aria-label={`${t('touch.try')}: ${project.title}`} />
      <TapChip>{t('touch.try')}</TapChip>
      {open && <SiteSheet project={project} onClose={() => setOpen(false)} />}
    </div>
  );
}
