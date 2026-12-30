import { useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { motion } from 'motion/react';
import type { Project } from '@/data/projects';
import { useT } from '@/i18n';
import { DeviceSwitch } from './DeviceSwitch';
import { useNav } from './Juice';
import { useDeviceChange, type Device } from './deviceChange';
import { rise } from './rise';
import { usePhone, useTouch } from './screens';
import { SiteBlock } from './SiteBlock';
import { TouchSite } from './TouchSite';
import { useKeepInView } from './useKeepInView';
import { WipeButton } from './WipeButton';
import styles from './ProjectRows.module.scss';

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

/** One project: its site, working, and beside it the story and the devices the site can be put on. Under a finger: its recording, and the site over
 *  the whole screen on a tap (TouchSite); on a phone the story is one line, the rest is behind "Read more". */
function Row({ project: p, index }: { project: Project; index: number }) {
  const nav = useNav();
  const t = useT();
  const touch = useTouch();
  const phone = usePhone();
  const [device, setDevice] = useState<Device>('desktop');
  const picture = useRef<HTMLDivElement>(null);
  const change = useDeviceChange(device);
  const centre = useKeepInView(picture, change.shown);
  const open = (path: string) => (e: MouseEvent) => {
    // new tab, new window and the like stay the browser's business
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    nav.details(path);
  };
  return (
    <motion.li id={`row-${p.slug}`} className={styles.row} {...rise()}>
      {/* the picture grows from 92% over about a second as it arrives */}
      <motion.div ref={picture} className={styles.picture} initial={{ scale: 0.92 }} whileInView={{ scale: 1 }} viewport={{ once: true, margin: '0px 0px -12% 0px' }} transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}>
        {touch ? <TouchSite project={p} tall={phone} sizes="(max-width: 900px) 100vw, 58vw" /> : <SiteBlock project={p} change={change} sizes="(max-width: 900px) 100vw, 58vw" />}
      </motion.div>
      <div className={styles.words}>
        <div className={styles.top}>
          <p>
            <span>{NUMERALS[index] ?? index + 1}</span>
            <span>{p.context}</span>
            <span>{p.year}</span>
          </p>
          {!touch && <DeviceSwitch device={device} onChange={(d) => (d === device ? centre() : setDevice(d))} />}
        </div>
        <h3 className={styles.name}>
          <a href={`/works/${p.slug}`} onClick={open(`/works/${p.slug}`)} aria-label={t('cases.details', { title: p.title })}>
            {p.title}
          </a>
        </h3>
        {(phone && touch ? [p.short] : (p.landing ?? [p.desc])).map((words) => (
          <p key={words} className={styles.story}>
            {words}
          </p>
        ))}
        {phone && touch && (
          <ul className={styles.tags}>
            {p.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
        )}
        <div className={styles.more}>
          <WipeButton arrow href={`/works/${p.slug}`} onClick={open(`/works/${p.slug}`)} label={t('cases.details', { title: p.title })}>
            {t('cases.more')}
          </WipeButton>
        </div>
      </div>
    </motion.li>
  );
}

/**
 * The landing page's projects, one to a row: the working site beside its story, changing sides from row to row.
 * The name and "Read more" lead to the project on the Work page, alone there; closing it brings back to this very row.
 * `more` (the way to the rest) comes under them.
 */
export function ProjectRows({ projects, more }: { projects: Project[]; more: ReactNode }) {
  return (
    <div className={styles.list}>
      <ol className={styles.rows}>
        {projects.map((p, i) => (
          <Row key={p.slug} project={p} index={i} />
        ))}
      </ol>
      <motion.div className={styles.rest} {...rise()}>
        {more}
      </motion.div>
    </div>
  );
}
