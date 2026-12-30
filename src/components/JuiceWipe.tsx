import { forwardRef, useEffect, useId, useImperativeHandle, useRef } from 'react';
import type { FruitId } from '@/theme/fruits';
import { aheadOf, bitOf, blowBubbles, juiceFor, shoreOf, strewBits, surfaceAt, wordOn, type Juice } from './wipe/drips';

/**
 * The opening's juice, painted on a canvas because its surface is alive: it fills the screen like a glass and slides off the top.
 * The words on it are not painted: they are letters (SVG), so they are as sharp as the screen they are on.
 * (The juice between two pages, with its drips, is JuicePass.)
 */
export interface WipeHandle {
  /** Juice rises from the bottom like a glass filling, with a calm, living surface (no fingers). */
  rise: (to: number, ms: number, accelerate?: boolean) => Promise<void>;
  /** The ending: the whole juice, with the word on it, slides up and off the top of the screen. */
  exitUp: (ms: number) => Promise<void>;
  /** Keep the surface playing at its level until `until` has settled and at least `minMs` have passed. */
  hold: (until: Promise<unknown>, minMs: number) => Promise<void>;
}

const easeSine = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t); // the gentlest start and stop

export const JuiceWipe = forwardRef<WipeHandle, { fruit: FruitId; z?: number; label?: string; under?: string }>(function JuiceWipe({ fruit, z = 1000, label, under }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const words = useRef<SVGSVGElement>(null);
  const size = useRef({ W: 0, H: 0 }); // what everything is measured in; the canvas has as many points as the screen
  const clip = `juice${useId().replace(/\W/g, '')}`;
  const sheet = useRef<Juice | null>(null);
  const state = useRef({ bottom: 0, raf: 0, fruit, exit: false });
  state.current.fruit = fruit;

  const draw = () => {
    const c = canvas.current;
    const g = c?.getContext('2d');
    if (!c || !g) return;
    const { bottom: q, exit, fruit: of } = state.current;
    const { W, H } = size.current;
    g.setTransform(c.width / W, 0, 0, c.height / H, 0, 0);
    g.clearRect(0, 0, W, H);
    const nothing = q <= 0;
    c.style.visibility = nothing ? 'hidden' : 'visible';
    if (words.current) words.current.style.visibility = c.style.visibility;
    if (nothing) return;
    const css = getComputedStyle(document.documentElement);
    const s = (sheet.current ??= juiceFor(W, H));
    const colour = (name: string) => css.getPropertyValue(name).trim();
    const [front, back, light] = [colour('--accent') || '#fb9526', colour('--accent-bright') || '#ffb257', colour('--accent-soft') || '#ffe4c2'];
    g.save();
    // rising, it is the sheet turned over; leaving, it is upright
    if (!exit) {
      g.translate(0, H);
      g.scale(1, -1);
    }
    g.translate(0, q * s.reach - s.room);
    g.lineWidth = Math.max(2, H * 0.0024);
    const shores: string[] = [];
    let risen = 0;
    g.strokeStyle = light;
    s.layers.forEach((_, i) => {
      const last = i === s.layers.length - 1;
      const { body, edge, heights } = surfaceAt(s, i, q, W);
      const ahead = aheadOf(i, q, H) * 0.45;
      const level = q * s.reach - s.room + ahead;
      risen = Math.max(risen, level);
      shores.push(shoreOf(heights, W, H, level));
      g.save();
      g.translate(0, ahead);
      g.fillStyle = i === 0 ? back : front;
      g.fill(body);
      if (i === 1) {
        // halfway between the two
        g.globalAlpha = 0.5;
        g.fillStyle = back;
        g.fill(body);
      }
      // the light along its edge
      g.globalAlpha = last ? 0.75 : 0.35;
      g.stroke(edge);
      g.restore();
    });
    g.restore();
    // leaving, it takes the word and the bits away with it
    const gone = exit ? (q - 1) * s.reach : 0;
    const at = exit ? 1 : q;
    strewBits(g, bitOf(of), W, H, at, gone);
    blowBubbles(g, W, H, at, gone, light);
    const svg = words.current;
    if (!svg) return;
    svg.style.transform = exit ? `translate3d(0, ${((gone / H) * 100).toFixed(3)}%, 0)` : '';
    // they show only where the juice has come, until it is over them
    if (exit || risen > H * 0.36) svg.querySelector('g')?.removeAttribute('clip-path');
    else svg.querySelectorAll('clipPath path').forEach((path, i) => path.setAttribute('d', shores[i]));
  };

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const fit = () => {
      const [w, h] = [c.clientWidth, c.clientHeight];
      const dpr = window.devicePixelRatio || 1;
      const unit = Math.min(dpr, 2, Math.max(1, Math.sqrt(4e6 / (w * h))));
      const { W, H } = (size.current = { W: Math.round(w * unit), H: Math.round(h * unit) });
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      const svg = words.current;
      if (svg) {
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        const at = wordOn(W, H, unit);
        svg.querySelectorAll('text').forEach((text, i) => {
          text.setAttribute('x', String(W / 2));
          text.setAttribute('y', String(at[i].y));
          text.style.fontSize = `${at[i].size}px`;
          text.style.letterSpacing = `${at[i].spacing}px`;
        });
      }
      sheet.current = null;
      draw();
    };
    fit();
    window.addEventListener('resize', fit);
    return () => {
      window.removeEventListener('resize', fit);
      cancelAnimationFrame(state.current.raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useImperativeHandle(ref, () => {
    return {
      rise: (to, ms, accelerate = false) =>
        new Promise<void>((resolve) => {
          const st = state.current;
          cancelAnimationFrame(st.raf);
          const from = st.bottom;
          const t0 = performance.now();
          const tick = (now: number) => {
            const t = Math.min(1, (now - t0) / ms);
            st.bottom = from + (to - from) * (accelerate ? t * t * t : easeSine(t)); // accelerating: it flows straight into the slide up
            draw();
            if (t < 1) st.raf = requestAnimationFrame(tick);
            else resolve();
          };
          st.raf = requestAnimationFrame(tick);
        }),
      exitUp: (ms) =>
        new Promise<void>((resolve) => {
          const st = state.current;
          cancelAnimationFrame(st.raf);
          // fully covered now: the same sheet, upright, slides up; its lower edge is the living surface
          st.exit = true;
          st.bottom = 1;
          const t0 = performance.now();
          const tick = (now: number) => {
            const t = Math.min(1, (now - t0) / ms);
            st.bottom = 1 - (1 - (1 - t) * (1 - t)); // starts at the speed the fill ended with, then settles
            draw();
            if (t < 1) st.raf = requestAnimationFrame(tick);
            else resolve();
          };
          st.raf = requestAnimationFrame(tick);
        }),
      hold: (until, minMs) =>
        new Promise<void>((resolve) => {
          const st = state.current;
          cancelAnimationFrame(st.raf);
          let done = false;
          const t0 = performance.now();
          void until.then(() => {
            done = true;
          });
          const tick = (now: number) => {
            draw(); // the surface moves on its own
            if (done && now - t0 >= minMs) resolve();
            else st.raf = requestAnimationFrame(tick);
          };
          st.raf = requestAnimationFrame(tick);
        }),
    };
  }, []);

  const cover = { position: 'fixed', inset: 0, width: '100vw', height: '100vh', zIndex: z, pointerEvents: 'none' } as const;
  return (
    <>
      <canvas ref={canvas} aria-hidden="true" style={cover} />
      {label && (
        <svg ref={words} aria-hidden="true" preserveAspectRatio="none" style={{ ...cover, visibility: 'hidden', willChange: 'transform' }}>
          <clipPath id={clip}>
            <path />
            <path />
            <path />
          </clipPath>
          <g clipPath={`url(#${clip})`} fill="var(--ink)" textAnchor="middle">
            <text dominantBaseline="central" style={{ fontFamily: "Archivo, 'Arial Black', sans-serif", fontWeight: 700 }}>{label}</text>
            {under && <text dominantBaseline="central" style={{ fontFamily: "'Schibsted Grotesk', 'Golos Text', Arial, sans-serif", fontWeight: 500 }}>{under}</text>}
          </g>
        </svg>
      )}
    </>
  );
});
