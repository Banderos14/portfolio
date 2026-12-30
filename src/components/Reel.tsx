import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { asset } from '@/data/projects';
import { REEL_CHAPTERS } from '@/data/reel';
import { useT } from '@/i18n';
import { useContent } from '@/i18n/content';
import { wantsCalm } from './calm';
import { Film } from './Film';
import { useReady } from './Ready';
import { useMedia } from './useMedia';
import { WORK_ADVANCE, WORK_CAP, WORK_PATH, WORK_STEM } from './workOutline';
import styles from './Reel.module.scss';

const SHOWREEL = '/video/showreel';
// cut for a phone held upright: the same shots, each site across the width
const SHOWREEL_SMALL = '/video/showreel-sm';
// Zoom into the stem of the R: the word keeps growing until its letter body fills the screen.
// The video is full screen at 88% of the scroll, and the page lets go right after: it never stands on a finished picture.
const ZOOM_END = 1;

/**
 * Pinned reel. A huge "WORK" is a window onto the project video. As you scroll the word grows towards the stem of
 * the R until the showreel fills the screen and plays on until the section scrolls away.
 */
export function Reel() {
  const t = useT();
  const small = useMedia('(max-width: 800px)');
  // its first picture is fetched once the opening is over, behind what is seen first
  const opened = useReady().ready;
  const ref = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<SVGGElement>(null);
  const wordRef = useRef<SVGPathElement>(null);
  const sheet = useRef<SVGRectElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const videoRef = useRef<HTMLVideoElement>(null);
  const { projects } = useContent();
  // whose site is on the screen: the caption changes on the very cut
  const [slug, setSlug] = useState(REEL_CHAPTERS[0][1]);
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const tell = () => setSlug((REEL_CHAPTERS.filter(([from]) => v.currentTime >= from - 0.01).pop() ?? REEL_CHAPTERS[0])[1]);
    if (!('requestVideoFrameCallback' in v)) {
      (v as HTMLVideoElement).addEventListener('timeupdate', tell);
      return () => (v as HTMLVideoElement).removeEventListener('timeupdate', tell);
    }
    let id = 0;
    const next = () => {
      tell();
      id = v.requestVideoFrameCallback(next);
    };
    id = v.requestVideoFrameCallback(next);
    return () => v.cancelVideoFrameCallback(id);
  }, []);

  // The film never runs behind the first screen. The first scroll fetches it, and it starts from its beginning when the word WORK, which
  // stands in the middle of the pinned screen, comes up over the lower edge of the window.
  useEffect(() => {
    const v = videoRef.current;
    const box = ref.current;
    if (!v || !box || wantsCalm()) return;
    const fetchIt = () => (v.preload = 'auto');
    window.addEventListener('scroll', fetchIt, { passive: true, once: true });
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? void v.play().catch(() => undefined) : v.pause()), { rootMargin: '-1px 0px -40% 0px' });
    io.observe(box);
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', fetchIt);
    };
  }, []);

  useEffect(() => {
    // Geometry of the word in screen pixels: where the outline sits and where the R's stem is (the point to dive into).
    let g = { r: 0.17, x0: 0, base: 0, cx: 0, cy: 0, max: 40 };
    const apply = (v: number) => {
      const zoom = zoomRef.current;
      if (!zoom) return;
      // The stem reaches every screen edge at 88% of the zoom range, so the sheet is gone before the range ends.
      const k = Math.min(Math.max(v / (ZOOM_END * 0.88), 0), 1);
      const s = Math.exp(k * Math.log(g.max));
      zoom.setAttribute('transform', `translate(${g.cx} ${g.cy}) scale(${s}) translate(${-g.cx} ${-g.cy})`);
      if (sheet.current) sheet.current.style.display = k >= 1 ? 'none' : '';
    };
    const measure = () => {
      const svg = sheet.current?.ownerSVGElement;
      if (!svg) return;
      const vw = svg.clientWidth;
      const vh = svg.clientHeight;
      // hidden behind another page it has no size: measured then, the word would be thrown into the corner
      if (!vw || !vh) return;
      // The same size the stylesheet gives the word: --fs-reel-word, resolved through a probe so the unit stays in one place.
      const probe = document.createElement('span');
      probe.style.cssText = 'position:absolute;visibility:hidden;font-size:var(--fs-reel-word)';
      document.body.appendChild(probe);
      const fs = parseFloat(getComputedStyle(probe).fontSize) || vw * 0.17;
      probe.remove();
      const r = fs / 1000;
      const x0 = vw / 2 - (WORK_ADVANCE * r) / 2;
      const base = vh / 2 + (WORK_CAP * r) / 2;
      const cx = x0 + ((WORK_STEM.from + WORK_STEM.to) / 2) * r;
      const cy = base - WORK_CAP * r * 0.5;
      const half = ((WORK_STEM.to - WORK_STEM.from) / 2) * r;
      g = { r, x0, base, cx, cy, max: (1.06 * Math.max(cx, vw - cx)) / half };
      wordRef.current?.setAttribute('transform', `translate(${x0} ${base}) scale(${r})`);
      apply(p.get());
    };
    measure();
    // also tells when the page comes back from behind another one
    const box = new ResizeObserver(measure);
    if (sheet.current?.ownerSVGElement) box.observe(sheet.current.ownerSVGElement);
    const off = p.on('change', apply);
    return () => {
      box.disconnect();
      off();
    };
  }, [p]);

  const scale = useTransform(p, [0, ZOOM_END], [1.05, 1]);
  const capOpacity = useTransform(p, [0.78, 0.94], [0, 1]);

  return (
    <div ref={ref} className={styles.reel} data-reel>
      <div className={styles.pin}>
        <div className={styles.media}>
          <motion.div className={styles.stack} style={{ scale }}>
            <Film ref={videoRef} name={small ? SHOWREEL_SMALL : SHOWREEL} big className={styles.media2} preload="none" poster={opened ? asset(small ? '/img/shots/showreel-poster-sm.jpg' : '/img/shots/showreel-poster.jpg') : undefined} />
          </motion.div>
          <motion.p className={styles.caption} style={{ opacity: capOpacity }}>
            {projects.find((p) => p.slug === slug)?.title}
          </motion.p>
        </div>

        {/* White sheet with the word cut out of it: the video shows through the letters. */}
        <svg className={styles.cover} aria-hidden="true">
          <defs>
            <mask id="reel-word" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
              <rect width="100%" height="100%" fill="#fff" />
              <g ref={zoomRef}>
                <path ref={wordRef} d={WORK_PATH} fill="#000" fillRule="evenodd" />
              </g>
            </mask>
          </defs>
          <rect ref={sheet} className={styles.sheet} width="100%" height="100%" mask="url(#reel-word)" />
        </svg>
        <h2 className="sr-only">{t('reel.selected')}</h2>
      </div>
    </div>
  );
}
