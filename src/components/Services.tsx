import { useEffect, useLayoutEffect, useRef, type MouseEvent } from 'react';
import { motion } from 'motion/react';
import type { Service } from '@/data/content';
import { useContent } from '@/i18n/content';
import { useT } from '@/i18n';
import { useFruit } from '@/theme/FruitContext';
import { rise } from './rise';
import { FruitIcon } from './FruitIcon';
import { useNav } from './Juice';
import { usePhone, useTouch } from './screens';
import { useFold } from './useFold';
import { useOnScreen } from './useOnScreen';
import { WipeButton } from './WipeButton';
import { Words } from './Words';
import styles from './Services.module.scss';

const REPEAT = 4;
const REPEAT_PHONE = 2; // the lines are as wide as a phone's memory is dear
const EASE = [0.16, 1, 0.3, 1] as const;

/** The endless title with a fruit slice between. It lives in the row all the time and only fades when the row is open. */
function Marquee({ service, reverse }: { service: Service; reverse: boolean }) {
  const { fruit } = useFruit();
  const phone = usePhone();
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
  const group = Array.from({ length: phone ? REPEAT_PHONE : REPEAT }, (_, i) => (
    <span key={i} className={styles.unit}>
      <span className={styles.text} data-text={service.title}>
        {service.title}
      </span>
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

/** One row. The marquee turns into the solid title in place, and the details grow out of its bottom edge (useFold moves it all). */
function Row({ service, reverse, open, closing, onToggle }: { service: Service; reverse: boolean; open: boolean; closing: boolean; onToggle: () => void }) {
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
        <span className={styles.marquee} data-fold="marquee" data-open={open} aria-hidden="true">
          {/* each line slides in a little from the side as it arrives */}
          <motion.span className={styles.enter} initial={{ opacity: 0, x: reverse ? 48 : -48 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: '0px 0px -6% 0px' }} transition={{ duration: 1.1, ease: EASE }}>
            <Marquee service={service} reverse={reverse} />
          </motion.span>
        </span>
        <span className={styles.openTitle} data-fold="title" data-open={open}>
          {service.title}
        </span>
      </button>
      {(open || closing) && (
        <div className={styles.fold} data-fold="fold" data-closing={!open || undefined} {...(open ? {} : { inert: '' })}>
          <div className={styles.detail} data-fold="inner">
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
        </div>
      )}
      <span className={styles.line} data-fold="line" aria-hidden="true" />
    </>
  );
}

export function Services() {
  const { services } = useContent();
  const list = useRef<HTMLUListElement>(null);
  useOnScreen(list);
  const { open, closing, toggle } = useFold(list);
  // What the pointer does on a computer the scroll does under a finger. It begins when the first three rows have come in whole: then the first of them
  // turns white, and from there on each one as it comes up to the same line, only one at a time.
  const touch = useTouch();
  useEffect(() => {
    const rows = [...(list.current?.children ?? [])] as HTMLElement[];
    if (!touch || !rows.length) return;
    const tall = Math.min(...rows.map((row) => row.offsetHeight));
    const line = Math.round(Math.min(0.75, Math.max(0.35, 1 - (3 * tall) / window.innerHeight)) * 100);
    const io = new IntersectionObserver((all) => all.forEach((e) => e.target.toggleAttribute('data-looked', e.isIntersecting)), { rootMargin: `-${line}% 0px -${100 - line}% 0px` });
    rows.forEach((row) => io.observe(row));
    return () => io.disconnect();
  }, [touch]);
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
          <li key={s.id} id={`service-${s.id}`} data-row={s.id} className={styles.item}>
            <Row service={s} reverse={i % 2 === 1} open={open === s.id} closing={closing.includes(s.id)} onToggle={() => toggle(s.id)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
