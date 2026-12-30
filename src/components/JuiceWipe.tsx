import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import type { FruitId } from '@/theme/fruits';
import { aheadOf, bitOf, blowBubbles, juiceFor, strewBits, surfaceAt, writeWord, type Juice } from './wipe/drips';

/**
 * The opening's juice, painted on a canvas because its surface is alive: it fills the screen like a glass and slides off the top.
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
  const sheet = useRef<Juice | null>(null);
  const state = useRef({ bottom: 0, raf: 0, fruit, exit: false });
  state.current.fruit = fruit;

  const draw = () => {
    const c = canvas.current;
    const g = c?.getContext('2d');
    if (!c || !g) return;
    const { bottom: q, exit, fruit: of } = state.current;
    const W = c.width;
    const H = c.height;
    g.clearRect(0, 0, W, H);
    const nothing = q <= 0;
    c.style.visibility = nothing ? 'hidden' : 'visible';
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
    g.strokeStyle = light;
    s.layers.forEach((_, i) => {
      const last = i === s.layers.length - 1;
      const { body, edge } = surfaceAt(s, i, q, W);
      g.save();
      g.translate(0, aheadOf(i, q, H) * 0.45);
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
    if (label) writeWord(g, label, W, H * 0.76 + gone, css.getPropertyValue('--ink').trim() || '#141414', under, W / window.innerWidth);
  };

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const fit = () => {
      // no more points than it takes to look sharp in passing: a 4K screen has four times too many
      const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(4e6 / (window.innerWidth * window.innerHeight))));
      c.width = Math.round(window.innerWidth * dpr);
      c.height = Math.round(window.innerHeight * dpr);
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

  return <canvas ref={canvas} aria-hidden="true" style={{ position: 'fixed', inset: 0, width: '100vw', height: '100vh', zIndex: z, pointerEvents: 'none' }} />;
});
