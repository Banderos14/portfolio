import { useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { Service } from '@/data/content';
import { useContent } from '@/i18n/content';
import { useT } from '@/i18n';
import { useFruit } from '@/theme/FruitContext';
import { rise } from './rise';
import { FruitIcon } from './FruitIcon';
import { useNav } from './Juice';
import { useOnScreen } from './useOnScreen';
import { WipeButton } from './WipeButton';
import { Words } from './Words';
import styles from './Services.module.scss';

const REPEAT = 4;
const EASE = [0.16, 1, 0.3, 1] as const;

/** The endless title with a fruit slice between. It lives in the row all the time and only fades when the row is open. */
function Marquee({ service, reverse }: { service: Service; reverse: boolean }) {
  const { fruit } = useFruit();
  const trackRef = useRef<HTMLSpanElement>(null);
  // The track slides by one group, at a constant 60px per second like the reference.
  useLayoutEffect(() => {
    const track = trackRef.current;
    const first = track?.firstElementChild as HTMLElement | null;
    if (!track || !first) return;
    const set = () => track.style.setProperty('--dur', `${first.offsetWidth / 60}s`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(first);
    return () => ro.disconnect();
  }, []);
  const group = Array.from({ length: REPEAT }, (_, i) => (
    <span key={i} className={styles.unit}>
      <span className={styles.text}>{service.title}</span>
      <FruitIcon fruit={fruit} size={96} className={styles.slice} />
    </span>
  ));

  return (
    <span ref={trackRef} className={styles.track} data-reverse={reverse}>
      <span className={styles.group}>{group}</span>
      <span className={styles.group}>
        {group}
      </span>
    </span>
  );
}

// Open: the details unfold downward from the title. Closed: they fold back up into it.
const body = {
  initial: { height: 0, opacity: 0 },
  animate: { height: 'auto', opacity: 1, transition: { height: { duration: 0.7, ease: EASE }, opacity: { duration: 0.45, delay: 0.1 } } },
  exit: { height: 0, opacity: 0, transition: { height: { duration: 0.45, ease: [0.32, 0.72, 0, 1] }, opacity: { duration: 0.25, ease: 'easeOut' } } },
} as const;

/** One row. The header never moves: the marquee turns into the solid title in place, and the details grow out of its bottom edge. */
function Row({ service, reverse, open, onToggle }: { service: Service; reverse: boolean; open: boolean; onToggle: () => void }) {
  const nav = useNav();
  const t = useT();
  const { projects } = useContent();
  const proof = service.projects.flatMap((slug) => projects.filter((p) => p.slug === slug));
  const lead = (go: () => void) => (e: MouseEvent) => {
    // new tab, new window and the like stay the browser's business
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    go();
  };
  return (
    <>
      <button type="button" className={styles.row} onClick={onToggle} aria-expanded={open} data-cursor={open ? 'close' : 'open'} data-open={open}>
        <span className={styles.marquee} data-open={open} aria-hidden="true">
          {/* each line slides in a little from the side as it arrives */}
          <motion.span className={styles.enter} initial={{ opacity: 0, x: reverse ? 48 : -48 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: '0px 0px -6% 0px' }} transition={{ duration: 1.1, ease: EASE }}>
            <Marquee service={service} reverse={reverse} />
          </motion.span>
        </span>
        <span className={styles.openTitle} data-open={open}>
          {service.title}
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div key="body" className={styles.fold} {...body}>
            <div className={styles.detail}>
              <p className={styles.problem}>{service.problem}</p>
              <p className={styles.desc}>{service.detail}</p>
              <p className={styles.proof}>
                <span>{t('services.proof')}</span>
                {service.here && (
                  <a href="/wish" onClick={lead(() => nav.to('/wish'))}>
                    {t('services.here')}
                  </a>
                )}
                {proof.map((p) => (
                  <a key={p.slug} href={`/works/${p.slug}`} onClick={lead(() => nav.details(`/works/${p.slug}`, `service-${service.id}`))}>
                    {p.title}
                  </a>
                ))}
              </p>
              <div className={styles.foot}>
                <ul className={styles.tags}>
                  {service.tags.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <WipeButton arrow onClick={() => nav.section('contact')}>
                  {t('nav.start')}
                </WipeButton>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function Services() {
  const [open, setOpen] = useState<string | null>(null);
  const { services } = useContent();
  const list = useRef<HTMLUListElement>(null);
  useOnScreen(list);
  const t = useT();

  return (
    <section id="services" className={styles.services} aria-labelledby="services-title">
      <div className={styles.head}>
        <h2 id="services-title" className={styles.heading} aria-label={t('services.title')}>
          <Words lines={[t('services.title')]} blur />
        </h2>
        <motion.p className={styles.lede} {...rise(0.12)}>
          {t('services.lede')}
        </motion.p>
      </div>
      <ul ref={list} className={styles.list}>
        {services.map((s, i) => (
          <li key={s.id} id={`service-${s.id}`} className={styles.item}>
            <Row service={s} reverse={i % 2 === 1} open={open === s.id} onToggle={() => setOpen(open === s.id ? null : s.id)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
