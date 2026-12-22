import { useEffect, useRef } from 'react';
import { motion, useMotionValueEvent, useScroll, useTransform } from 'motion/react';
import { asset } from '@/data/projects';
import { useT } from '@/i18n';
import { WORK_ADVANCE, WORK_CAP, WORK_PATH, WORK_STEM } from './workOutline';
import styles from './Reel.module.scss';

const SHOWREEL = '/video/showreel.mp4';
// Zoom into the stem of the R: the word keeps growing until its letter body fills the screen.
const ZOOM_END = 0.72;

/**
 * Pinned reel. A huge "WORK" is a window onto the project video. As you scroll the word grows towards the stem of
 * the R until the showreel fills the screen and plays on until the section scrolls away.
 */
export function Reel() {
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<SVGGElement>(null);
  const wordRef = useRef<SVGPathElement>(null);
  const sheet = useRef<SVGRectElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const mediaRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // The 26 MB showreel starts only when the section is near the screen: not while the page is still opening under the juice.
  useEffect(() => {
    const v = videoRef.current;
    const box = ref.current;
    if (!v || !box) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? void v.play().catch(() => undefined) : v.pause()), { rootMargin: '400px 0px' });
    io.observe(box);
    return () => io.disconnect();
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
    window.addEventListener('resize', measure);
    const off = p.on('change', apply);
    return () => {
      window.removeEventListener('resize', measure);
      off();
    };
  }, [p]);

  useMotionValueEvent(p, 'change', (v) => {
    // Tells the header logo when the video covers the whole screen.
    mediaRef.current?.setAttribute('data-covering', String(v > 0.5));
  });

  const scale = useTransform(p, [0, ZOOM_END], [1.05, 1]);
  const capOpacity = useTransform(p, [0.78, 0.9], [0, 1]);

  return (
    <div ref={ref} className={styles.reel} data-reel>
      <div className={styles.pin}>
        <div ref={mediaRef} className={styles.media} data-covering="false">
          <motion.div className={styles.stack} style={{ scale }}>
            <video ref={videoRef} className={styles.media2} src={asset(SHOWREEL)} muted loop playsInline preload="metadata" />
          </motion.div>
          <div className={styles.shade} />
          <motion.p className={styles.caption} style={{ opacity: capOpacity }}>
            <span className="label">{t('reel.label')}</span>
            <strong>Tête-à-Tête · Soloway · MiBike · Nice Gadgets · Nice Café</strong>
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
