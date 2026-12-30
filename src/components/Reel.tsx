import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { asset } from '@/data/projects';
import { REEL_CHAPTERS, REEL_CHAPTERS_TALL } from '@/data/reel';
import { useT } from '@/i18n';
import { useContent } from '@/i18n/content';
import { wantsCalm } from './calm';
import { Film } from './Film';
import { useReady } from './Ready';
import { useHeld, usePhone, useTouch } from './screens';
import { useMedia } from './useMedia';
import { WORK_ADVANCE, WORK_CAP, WORK_PATH, WORK_STEM } from './workOutline';
import styles from './Reel.module.scss';

const SHOWREEL = '/video/showreel';
// for a tablet held upright: the same shots, each site across the width
const SHOWREEL_SMALL = '/video/showreel-sm';
// for a phone: the sites as a phone shows them, each over the whole screen
const SHOWREEL_TALL = '/video/showreel-tall';
// Zoom into the stem of the R: the word keeps growing until its letter body fills the screen.
// The video is full screen at 88% of the scroll, and the page lets go right after: it never stands on a finished picture.
const ZOOM_END = 1;
// a phone: how much larger the word is on each next sheet
const STEP = 1.6;
// There the block comes up with the word whole in the middle of it and nothing moving but the page. Once it stands, the word grows over GROWS of the way,
// and the screen goes right into the stem of the R until there is nothing but the film.
const GROWS = 0.62;
const SOFT = 0.22; // of that way at either end: the word sets out and arrives gently, and in between it grows by the same share with every point of the page
/** 0 to 1, gathering speed over `SOFT`, even after that, and slowing down over the last `SOFT`. */
const evenly = (u: number) => {
  const top = 1 / (1 - SOFT);
  if (u < SOFT) return (top * u * u) / (2 * SOFT);
  if (u > 1 - SOFT) return 1 - (top * (1 - u) * (1 - u)) / (2 * SOFT);
  return top * (u - SOFT / 2);
};
// A finger moves the page in jerks, and let go it throws the page across the whole block in a third of a second. So it is the size of the word that is
// led, not the page: on a spring that never swings over, and never quicker than an eye can follow. Moved slowly, the word goes with the finger; thrown,
// it grows a little quicker the further it is behind, evenly and to the end, and is through as the film leaves.
const WEIGHT = 40; // ms: a finger must not feel it
const QUICKEST = 0.002; // of the whole zoom in a ms
const HURRY = 0.0016; // and so much more when it is all of it behind
const PUSH = 0.000012; // the most its speed may gain in a ms: thrown, it still sets out gently
// of each sheet's time, the last part in which the next one comes up over it: their edges are not equally sharp, and a cut from one to the other is seen
const BLEND = 0.35;
// frames without a hitch after which the film is taken to run evenly, and the ms after which nobody waits for it any more
const EVEN = 3;
const PATIENCE = 320;
const AT_LEAST = 200; // ms: the screen itself may be behind the page. The word is seldom in the window any earlier
const SHEET_DOTS = 2.4e6; // the most dots in a drawing after the first
// The film has white pictures too, and a word cut out of white paper is not to be read on them: so it is darkened while the word is still a word.
const DIMMED = 0.6;
const CLEARS = 0.62; // of the zoom

/**
 * Pinned reel. A huge "WORK" is a window onto the project video. As you scroll the word grows towards the stem of
 * the R until the showreel fills the screen and plays on until the section scrolls away.
 */
export function Reel() {
  const t = useT();
  const phone = usePhone();
  const touch = useTouch();
  const pad = useHeld() === 'pad';
  const veil = useRef<HTMLDivElement>(null);
  const upright = useMedia('(max-width: 800px), (hover: none) and (max-width: 1100px) and (orientation: portrait)');
  const chapters = phone ? REEL_CHAPTERS_TALL : REEL_CHAPTERS;
  const [film, poster] = phone ? [SHOWREEL_TALL, 'showreel-poster-tall'] : upright ? [SHOWREEL_SMALL, 'showreel-poster-sm'] : [SHOWREEL, 'showreel-poster'];
  // its first picture is fetched once the opening is over, behind what is seen first
  const opened = useReady().ready;
  const ref = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<SVGGElement>(null);
  const wordRef = useRef<SVGPathElement>(null);
  const sheet = useRef<SVGRectElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  const dim = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const videoRef = useRef<HTMLVideoElement>(null);
  const { projects } = useContent();
  // whose site is on the screen: the caption changes on the very cut
  const [slug, setSlug] = useState(chapters[0][1]);
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const tell = () => setSlug((chapters.filter(([from]) => v.currentTime >= from - 0.01).pop() ?? chapters[0])[1]);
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
  }, [chapters]);

  // The film never runs behind the first screen. The first scroll fetches it, and it starts from its beginning when the word WORK, which
  // stands in the middle of the pinned screen, comes up over the lower edge of the window.
  useEffect(() => {
    const v = videoRef.current;
    const box = ref.current;
    if (!v || !box || wantsCalm()) return;
    const fetchIt = () => (v.preload = 'auto');
    window.addEventListener('scroll', fetchIt, { passive: true, once: true });
    // (a phone starts it as soon as the word looks in: getting a film going costs it a few frames, and they must not be those of the zoom)
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? void v.play().catch(() => undefined) : v.pause()), { rootMargin: touch ? '-1px 0px -4% 0px' : '-1px 0px -40% 0px' });
    io.observe(box);
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', fetchIt);
    };
  }, [touch]);

  // Getting the film going holds Safari up for a moment, longest on a tablet's large screen, and the shape of the word is the last thing to come: the film would lie
  // bare in its place. So the sheet is plain paper there until the film runs evenly, and then the word comes up in it.
  useEffect(() => {
    const cloth = veil.current;
    const box = ref.current;
    if (!touch || !cloth || !box) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const since = performance.now();
      let last = since;
      let even = 0;
      const look = (now: number) => {
        even = now - last < 25 && (videoRef.current?.currentTime ?? 0) > 0 ? even + 1 : 0;
        last = now;
        if ((even >= EVEN && now - since > AT_LEAST) || now - since > PATIENCE) return void (cloth.dataset.lifted = '');
        raf = requestAnimationFrame(look);
      };
      raf = requestAnimationFrame(look);
      // (the block touches the lower edge of the window from the start: that is not yet coming in)
    }, { rootMargin: '0px 0px -2% 0px' });
    io.observe(box);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [touch]);

  useEffect(() => {
    // Geometry of the word in screen pixels: where the outline sits and where the R's stem is (the point to dive into).
    const paper = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim() || 'white';
    let g = { r: 0.17, x0: 0, base: 0, cx: 0, cy: 0, mid: 0, max: 40 };
    const word = new Path2D(WORK_PATH);
    let sheets: HTMLElement[] = [];
    let shown = -1;
    let size = '';
    // the header stands on the film: its name turns light (Header)
    let under = false;
    const tell = () => document.documentElement.toggleAttribute('data-film', !!stack.current && under && shown < 0);
    /** The stem is brought to the middle of the screen on the way in, as if one walked up to it: how far aside it is at this size of the word. */
    const aside = (s: number) => (g.mid - g.cx) * ((1 - 1 / s) / (1 - 1 / g.max));
    /** How far the zoom should be at this point of the page. */
    const wanted = (v: number) => {
      const way = Math.min(Math.max(v / (touch ? GROWS : ZOOM_END * 0.88), 0), 1);
      return touch ? evenly(way) : way;
    };
    // how far it is
    let at = wanted(p.get());
    const apply = (k: number) => {
      // The stem reaches every screen edge at 88% of the zoom range, so the sheet is gone before the range ends.
      const s = Math.exp(k * Math.log(g.max));
      if (dim.current) dim.current.style.opacity = String(DIMMED * (1 - Math.min(Math.max(k / CLEARS, 0), 1)));
      zoomRef.current?.setAttribute('transform', `translate(${g.cx} ${g.cy}) scale(${s}) translate(${-g.cx} ${-g.cy})`);
      if (sheet.current) sheet.current.style.display = k >= 1 ? 'none' : '';
      // a phone: the sheet drawn for the nearest smaller size of the word, only enlarged from there, and over it, in time, the next one
      const step = Math.log(s) / Math.log(STEP) + 1e-6;
      const on = k >= 1 ? -1 : Math.min(sheets.length - 1, Math.floor(step));
      const over = on < 0 || on + 1 >= sheets.length ? 0 : Math.max(0, (step - on - (1 - BLEND)) / BLEND);
      const lay = (n: number, opacity: number) => {
        const sheetOf = sheets[n];
        if (!sheetOf) return;
        // it is drawn with the stem where it belongs at its own size, so it only has to go the little way from there, and never bares an edge of the film
        if (opacity) {
          const larger = s / STEP ** n;
          sheetOf.style.transform = `translate3d(${(aside(s) - aside(STEP ** n) * larger).toFixed(2)}px, 0, 0) scale(${larger.toFixed(5)})`;
        }
        sheetOf.style.opacity = String(opacity);
      };
      if (on >= 0) {
        lay(on, 1);
        lay(on + 1, over);
      }
      if (on === shown) return;
      sheets.forEach((_, n) => (on < 0 || n < on || n > on + 1) && lay(n, 0));
      shown = on;
      tell();
    };
    /**
     * The sheet with the word cut out of it, for each size of the word once: scrolling then draws nothing, it only moves what is there.
     * On a phone the whole sheet is one drawing. As large as a tablet's screen, Safari would put it up in tiles, one after another, with the film bare
     * between them: there only the box round the word is a drawing, and the rest of the sheet is four plain plates, which cost nothing.
     */
    const draw = (vw: number, vh: number) => {
      const box = stack.current;
      if (!box) return;
      const dpr = window.devicePixelRatio || 1;
      sheets = Array.from({ length: Math.ceil(Math.log(g.max) / Math.log(STEP)) }, (_, i) => {
        const size = STEP ** i;
        const c = document.createElement('canvas');
        const leaf = pad ? document.createElement('div') : c;
        leaf.className = styles.leaf;
        leaf.dataset.leaf = '';
        leaf.style.transformOrigin = `${g.cx}px ${g.cy}px`;
        leaf.style.opacity = '0';
        // the word on this sheet, with a little paper round it, as far as it is on the screen
        const cx = g.cx + aside(size);
        const air = 0.06 * WORK_CAP * g.r * size + 4;
        const x0 = !pad ? 0 : Math.max(0, Math.floor(cx + (g.x0 - g.cx) * size - air));
        const x1 = !pad ? vw : Math.min(vw, Math.ceil(cx + (g.x0 + WORK_ADVANCE * g.r - g.cx) * size + air));
        const y0 = !pad ? 0 : Math.max(0, Math.floor(g.cy + (g.base - WORK_CAP * g.r - g.cy) * size - air));
        const y1 = !pad ? vh : Math.min(vh, Math.ceil(g.cy + (g.base - g.cy) * size + air));
        const [w, h] = [x1 - x0, y1 - y0];
        // the first one is looked at while it stands still (a tablet's screen is four phones large: there the others are drawn a little coarser)
        const d = i ? Math.min(dpr, 2, Math.sqrt(SHEET_DOTS / (w * h))) : dpr;
        c.width = Math.round(w * d);
        c.height = Math.round(h * d);
        if (pad) {
          c.style.cssText = `left:${x0}px;top:${y0}px;width:${w}px;height:${h}px`;
          leaf.append(c);
          // the plates lie a hair over the drawing's edge, which is plain paper too: no seam opens between them
          for (const [left, top, width, height] of [
            [0, 0, vw, y0 + 1],
            [0, y1 - 1, vw, vh - y1 + 1],
            [0, y0, x0 + 1, h],
            [x1 - 1, y0, vw - x1 + 1, h],
          ]) {
            if (width <= 1 || height <= 1) continue;
            const plate = document.createElement('i');
            plate.style.cssText = `left:${left}px;top:${top}px;width:${width}px;height:${height}px`;
            leaf.append(plate);
          }
        }
        const pen = c.getContext('2d');
        if (!pen) return leaf;
        pen.fillStyle = paper;
        pen.fillRect(0, 0, c.width, c.height);
        pen.globalCompositeOperation = 'destination-out';
        pen.scale(c.width / w, c.height / h);
        pen.translate(cx - x0, g.cy - y0);
        pen.scale(size, size);
        pen.translate(g.x0 - g.cx, g.base - g.cy);
        pen.scale(g.r, g.r);
        pen.fill(word, 'evenodd');
        return leaf;
      });
      shown = -1;
      box.replaceChildren(...sheets);
    };
    const measure = () => {
      const cover = stack.current ?? sheet.current?.ownerSVGElement;
      if (!cover) return;
      const vw = cover.clientWidth;
      const vh = cover.clientHeight;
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
      g = { r, x0, base, cx, cy, mid: vw / 2, max: (1.06 * (touch ? vw / 2 : Math.max(cx, vw - cx))) / half };
      if (size !== `${vw}x${vh}`) draw(vw, vh);
      size = `${vw}x${vh}`;
      wordRef.current?.setAttribute('transform', `translate(${x0} ${base}) scale(${r})`);
      if (!touch) at = wanted(p.get());
      apply(at);
    };
    measure();
    // also tells when the page comes back from behind another one
    const box = new ResizeObserver(measure);
    const cover = stack.current ?? sheet.current?.ownerSVGElement;
    if (cover) box.observe(cover);
    let raf = 0;
    let last = 0;
    let speed = 0;
    const follow = (now: number) => {
      let dt = Math.min(now - last, 50);
      last = now;
      const to = wanted(p.get());
      // in small steps, so that a frame that came late does not change the way it moves
      for (; dt > 0; dt -= 4) {
        const h = Math.min(dt, 4);
        const push = (to - at) / (WEIGHT * WEIGHT) - (2 * speed) / WEIGHT;
        // (slowing down it is free to be as quick as it must)
        speed += (push * speed < 0 ? push : Math.min(Math.max(push, -PUSH), PUSH)) * h;
        const most = QUICKEST + HURRY * Math.abs(to - at);
        speed = Math.min(Math.max(speed, -most), most);
        at = Math.min(Math.max(at + speed * h, 0), 1);
      }
      const done = Math.abs(to - at) < 0.0002 && Math.abs(speed) < 0.000004;
      if (done) {
        at = to;
        speed = 0;
      }
      apply(at);
      raf = done ? 0 : requestAnimationFrame(follow);
    };
    const off = p.on('change', (v) => {
      if (!touch) return apply((at = wanted(v)));
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(follow);
    });
    const top = new IntersectionObserver((all) => {
      under = all[all.length - 1].isIntersecting;
      tell();
    }, { rootMargin: '-36px 0px -90% 0px' });
    if (ref.current) top.observe(ref.current);
    return () => {
      box.disconnect();
      top.disconnect();
      off();
      cancelAnimationFrame(raf);
      document.documentElement.removeAttribute('data-film');
    };
  }, [p, touch, pad]);

  const scale = useTransform(p, [0, ZOOM_END], [1.05, 1]);
  const capOpacity = useTransform(p, [0.78, 0.94], [0, 1]);

  return (
    <div ref={ref} className={styles.reel} data-reel>
      <div className={styles.pin}>
        <div className={styles.media}>
          <motion.div className={styles.stack} style={touch ? undefined : { scale }}>
            <Film ref={videoRef} name={film} big className={styles.media2} preload="none" poster={opened ? asset(`/img/shots/${poster}.jpg`) : undefined} />
          </motion.div>
          {touch && <div ref={dim} className={styles.dim} />}
          <motion.p className={styles.caption} style={{ opacity: capOpacity }}>
            {projects.find((p) => p.slug === slug)?.title}
          </motion.p>
        </div>

        {touch && <div ref={veil} className={styles.veil} aria-hidden="true" />}
        {/* White sheet with the word cut out of it: the video shows through the letters. A phone's browser draws a mask anew for the whole screen in
            every frame, on the processor; there the same sheet lies ready in a few sizes (draw). */}
        {touch ? <div ref={stack} className={styles.cover} aria-hidden="true" /> : <svg className={styles.cover} aria-hidden="true">
          <defs>
            <mask id="reel-word" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
              <rect width="100%" height="100%" fill="#fff" />
              <g ref={zoomRef}>
                <path ref={wordRef} d={WORK_PATH} fill="#000" fillRule="evenodd" />
              </g>
            </mask>
          </defs>
          <rect ref={sheet} className={styles.sheet} width="100%" height="100%" mask="url(#reel-word)" />
        </svg>}
        <h2 className="sr-only">{t('reel.selected')}</h2>
      </div>
    </div>
  );
}
