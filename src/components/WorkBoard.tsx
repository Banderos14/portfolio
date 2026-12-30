import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { LIVE } from '@/data/live';
import { asset, type Project } from '@/data/projects';
import { tallOf } from '@/data/tall';
import { useT } from '@/i18n';
import { wantsCalm } from './calm';
import { FLIGHT_MS, useFlight } from './flight';
import { ArrowKeys } from './ArrowKeys';
import { useDeviceChange, useGrow, type Change, type Device } from './deviceChange';
import { DeviceSwitch } from './DeviceSwitch';
import { Gallery } from './Gallery';
import { LiveFrame } from './LiveFrame';
import { ProjectShot } from './ProjectShot';
import { ProjectStory } from './ProjectStory';
import { usePhone, useTouch } from './screens';
import { TapChip } from './TapChip';
import { TouchSite } from './TouchSite';
import { useKeepInView } from './useKeepInView';
import { useMedia } from './useMedia';
import { WipeButton } from './WipeButton';
import styles from './WorkBoard.module.scss';

/** On the way out the site gives way to its picture, at once and quickly, and that flies back. */
const FADE_MS = 90;
/** A phone or a tablet has a taller block, which takes the shape of the picture meanwhile. */
const SHAPE_MS = 170;
/** Another project is chosen while one is open: the open one goes out where it stands, and only then does the next one set out. */
const SWAP_MS = 180;

/**
 * The picture that has been lifted out. It flies as the very picture the card was showing (`still`). Once it has landed the sharper one is
 * fetched, and the site itself, which comes in over it and starts to scroll. Before the way back (`leaving`) the site gives way to the picture.
 */
function Lifted({ project, still, change, leaving, onClose }: { project: Project; still: string | null; change: Change; leaving: boolean; onClose: () => void }) {
  const t = useT();
  const [landed, setLanded] = useState(!still);
  const [sharp, setSharp] = useState(false);
  const [live, setLive] = useState(false);
  // the picture it took off with, whatever is chosen meanwhile
  const [first] = useState(still);
  useEffect(() => {
    const id = window.setTimeout(() => setLanded(true), FLIGHT_MS + 50);
    return () => window.clearTimeout(id);
  }, []);
  const framing = { objectPosition: project.focus, transform: project.zoom ? `scale(${project.zoom})` : undefined, transformOrigin: project.focus };
  const site = LIVE[project.slug];
  return (
    <>
      {first && <img src={first} alt={project.title} style={framing} decoding="sync" />}
      {landed && <img className={styles.sharp} data-on={sharp || !first || undefined} src={asset(project.image)} alt={first ? '' : project.title} style={framing} onLoad={() => setSharp(true)} />}
      {site && landed && (
        <div className={styles.live} data-on={((live || change.changed) && !leaving) || undefined}>
          <LiveFrame site={site} title={t('live.site', { title: project.title })} change={change} onReady={() => setLive(true)} />
        </div>
      )}
      {!site && <button type="button" className={styles.back} onClick={onClose} aria-label={t('works.close')} data-cursor="close" />}
    </>
  );
}

/** Beside the picture and as tall as it: what it is, in short, its devices, its film and screens, and where to go from here. */
function Summary({ project, devices, roomy }: { project: Project; devices?: ReactNode; roomy: boolean }) {
  const t = useT();
  // the keyboard and a screen reader follow the project to where it opened
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  return (
    <>
      <h2 ref={heading} tabIndex={-1} className={styles.title}>
        {project.title}
      </h2>
      <p className={styles.short}>{project.short}</p>
      <p className={styles.about}>{project.desc}</p>
      {devices && <div className={styles.switches}>{devices}</div>}
      <div className={styles.gallery}>
        <Gallery project={project} all={roomy} />
      </div>
      <div className={styles.links}>
        {project.live && (
          <WipeButton href={project.live} external arrow>
            {t('cases.openSite')}
          </WipeButton>
        )}
        {project.github && (
          <WipeButton href={project.github} external arrow>
            GitHub
          </WipeButton>
        )}
        {!project.live && !project.github && <span className="label">{t('cases.notPublic')}</span>}
      </div>
    </>
  );
}

/** The project that has been lifted out: its site, beside it the words, the devices and the links. */
function Stage({ project, still, leaving, onClose }: { project: Project; still: string | null; leaving: boolean; onClose: () => void }) {
  const t = useT();
  const touch = useTouch();
  const phone = usePhone();
  // one column: the devices go right under the site they change
  const narrow = useMedia('(max-width: 900px)');
  const site = LIVE[project.slug];
  // on a phone the site is not drawn small in the page: its recording is there, and a tap opens the site itself over the whole screen
  const whole = touch && phone && !!site && !site.mac;
  // on a phone a game in a laptop's window would be too small to play
  const [device, setDevice] = useState<Device>(site?.game && !whole && window.innerWidth <= 560 ? 'phone' : 'desktop');
  const change = useDeviceChange(device);
  const shape = leaving ? 'desktop' : change.shown;
  const lifted = useRef<HTMLDivElement>(null);
  const centre = useKeepInView(lifted, change.shown);
  useGrow(lifted, shape, leaving ? SHAPE_MS : undefined);
  const devices = site && !site.mac && !whole && (
    <>
      <DeviceSwitch device={device} onChange={(d) => (d === device ? centre() : setDevice(d))} />
      {site.game && (
        <div className={styles.keys}>
          <ArrowKeys />
          {!touch && <p>{t('keys.hint')}</p>}
        </div>
      )}
    </>
  );
  return (
    <>
      <div className={styles.screen}>
        <div ref={lifted} className={styles.lifted} data-lifted data-device={shape} data-leaving={leaving || undefined} data-whole={whole || undefined} data-fly={`picture-${project.slug}`}>
          {whole ? <TouchSite project={project} tall /> : <Lifted project={project} still={still} change={change} leaving={leaving} onClose={onClose} />}
        </div>
        {site && (!whole || site.test) && (
          <motion.div data-words className={styles.hint} {...ARRIVE} transition={{ ...SOFT, delay: 0.8 }}>
            {narrow && devices}
            {!whole && <span>{t(site.mac ? (touch ? 'live.macTouch' : 'live.mac') : site.game ? (touch ? 'live.playTouch' : 'live.play') : touch ? 'live.hintTouch' : 'live.hint')}</span>}
            {site.test && <span>{t('live.test')}</span>}
          </motion.div>
        )}
      </div>
      <motion.div data-words className={styles.summary} {...ARRIVE} transition={{ ...SOFT, delay: 0.5 }}>
        <Summary project={project} devices={narrow ? undefined : devices} roomy={shape !== 'desktop'} />
      </motion.div>
      <motion.div data-words className={styles.under} {...ARRIVE} transition={{ ...SOFT, delay: 0.6 }}>
        <ProjectStory project={project} />
      </motion.div>
    </>
  );
}

const ARRIVE = { initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 } };
const SOFT = { duration: 0.7, ease: [0.16, 1, 0.3, 1] } as const;

/**
 * All projects on one board. A click lifts a project out of its place to the top left, while the others make way: beside it what it
 * is, under both the why, the how and the tools. Close (or Escape) sends it back along the same road. Choosing another one swaps them.
 * `alone`: only that project, without the board under it.
 */
export function WorkBoard({ projects, selected, onSelect, alone }: { projects: Project[]; selected: string | null; onSelect: (slug: string | null) => void; alone?: boolean }) {
  const t = useT();
  const board = useRef<HTMLDivElement>(null);
  const touch = useTouch();
  const phone = usePhone();
  const { ready, still } = useFlight(board, selected);
  const choose = (slug: string | null) => {
    window.clearTimeout(waiting.current);
    waiting.current = 0;
    setLeaving(false);
    setSwapping(false);
    ready(slug);
    onSelect(slug);
  };
  const [leaving, setLeaving] = useState(false);
  const waiting = useRef(0);
  const leave = () => {
    if (waiting.current) return;
    // nothing to fly back to: the whole page is left
    if (alone) return onSelect(null);
    const lifted = board.current?.querySelector<HTMLElement>('[data-lifted]');
    if (wantsCalm() || !lifted?.querySelector('iframe')) return choose(null);
    setLeaving(true);
    waiting.current = window.setTimeout(() => choose(null), lifted.dataset.device === 'desktop' ? FADE_MS : SHAPE_MS);
  };
  const [swapping, setSwapping] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const pick = (slug: string) => {
    if (waiting.current) return;
    // nothing of the open one is to be seen any more
    if (!selected || wantsCalm() || (stage.current?.getBoundingClientRect().bottom ?? 0) < 0) return choose(slug);
    setSwapping(true);
    waiting.current = window.setTimeout(() => choose(slug), SWAP_MS);
  };
  useEffect(() => () => window.clearTimeout(waiting.current), []);
  const open = projects.find((p) => p.slug === selected);
  // closed again: back to the card it came from
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (!selected && last.current) document.getElementById(`open-${last.current}`)?.focus({ preventScroll: true });
    last.current = selected;
  }, [selected]);

  const close = useRef(() => undefined as void);
  close.current = leave;
  useEffect(() => {
    if (!selected) return;
    // (a picture opened over it closes first)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('dialog[open]') && close.current();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [selected]);

  return (
    <div ref={board} className={styles.board}>
      {open && (
        <div ref={stage} className={styles.stage} data-swapping={swapping || undefined}>
          <button type="button" className={styles.close} onClick={leave}>
            {t('works.close')} ×
          </button>
          <Stage key={open.slug} project={open} still={still} leaving={leaving} onClose={leave} />
        </div>
      )}

      <ul className={styles.grid} hidden={alone}>
        {projects.map((p, i) => (
          <motion.li key={p.slug} data-fly={`place-${p.slug}`} className={styles.place} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, delay: i * 0.04 }}>
            {/* grows from 92% as it arrives, like the pictures on the landing page */}
            <motion.div className={styles.slot} initial={{ scale: 0.92 }} whileInView={{ scale: 1 }} viewport={{ once: true, margin: '0px 0px -8% 0px' }} transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}>
              {/* the card is only hidden while its project is open, so its picture is there, ready, when it comes back */}
              <div className={styles.card} data-shot data-phone={(touch && phone && !!tallOf(p.slug)) || undefined} data-away={p.slug === selected || undefined} {...(p.slug === selected ? {} : { 'data-fly': `picture-${p.slug}` })}>
                <ProjectShot project={p} tall={touch && phone} sizes="(max-width: 560px) 100vw, (max-width: 900px) 50vw, 33vw" />
                <button id={`open-${p.slug}`} type="button" className={styles.hit} onClick={() => pick(p.slug)} aria-label={t('cases.details', { title: p.title })} data-cursor="view" />
                {touch && <TapChip>{phone ? t('touch.look') : undefined}</TapChip>}
              </div>
              {p.slug === selected && <button type="button" className={styles.empty} onClick={leave} aria-label={t('works.close')} />}
            </motion.div>
            <span className={styles.name}>{p.title}</span>
            <span className={styles.line}>{p.short}</span>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
