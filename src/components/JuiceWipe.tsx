import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import type { FruitId } from '@/theme/fruits';
import { aheadOf, bitOf, blowBubbles, juiceFor, strewBits, surfaceAt, writeWord, type Juice } from './wipe/drips';

/**
 * The page wipe: the fruit's juice runs down the screen and ends in uneven, fat-bellied drips, with a few bits of the fruit and bubbles
 * in it (wipe/drips). It comes in three sheets, one behind another, each a shade lighter than the one before it, like the juice in the
 * letters of LET'S TALK. They are flat shapes set out once and only slid along, so they cost next to nothing to paint.
 *
 * `cover` pours the juice over the screen, `reveal` lets it run off the bottom. Each returns a promise.
 */
export type Flow = 'down' | 'up';
export interface WipeHandle {
  /** Which way the juice runs: 'down' from the top, 'up' from the bottom. */
  cover: (ms?: number, dir?: Flow) => Promise<void>;
  reveal: (ms?: number) => Promise<void>;
  /** The opening: juice rises from the bottom like a glass filling, with a calm, living surface (no fingers). */
  rise: (to: number, ms: number, accelerate?: boolean) => Promise<void>;
  /** The opening's ending: the whole juice, with the word on it, slides up and off the top of the screen. */
  exitUp: (ms: number) => Promise<void>;
  /** Keep the surface playing at its level until `until` has settled and at least `minMs` have passed. */
  hold: (until: Promise<unknown>, minMs: number) => Promise<void>;
  /** Jump to fully covered (true) or fully clear (false). */
  set: (covered: boolean) => void;
}

const easeSine = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t); // the gentlest start and stop
const easeIn = (t: number) => 0.5 * (t * t * (1.6 - 0.6 * t)) + 0.5 * easeSine(t); // gravity pulls it along, but it settles softly instead of stopping dead

export const JuiceWipe = forwardRef<WipeHandle, { fruit: FruitId; z?: number; covered?: boolean; label?: string; under?: string }>(function JuiceWipe({ fruit, z = 1000, covered = false, label, under }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const sheet = useRef<Juice | null>(null);
  const state = useRef({ top: 0, bottom: covered ? 1 : 0, raf: 0, fruit, dir: 'down' as Flow, flat: false, exit: false });
  state.current.fruit = fruit;

  const draw = () => {
    const c = canvas.current;
    const g = c?.getContext('2d');
    if (!c || !g) return;
    const { top, bottom, dir, flat, exit, fruit: of } = state.current;
    const W = c.width;
    const H = c.height;
    g.clearRect(0, 0, W, H);
    const nothing = bottom <= 0 || top >= 1;
    c.style.visibility = nothing ? 'hidden' : 'visible';
    if (nothing) return;
    const css = getComputedStyle(document.documentElement);
    const s = (sheet.current ??= juiceFor(W, H));
    // coming, the juice hangs from the side it comes from; leaving, it is the same pour turned over and run backwards on the other side
    const leaving = top > 0;
    const q = leaving ? 1 - top : bottom;
    const colour = (name: string) => css.getPropertyValue(name).trim();
    const [front, back, light] = [colour('--accent') || '#fc6d03', colour('--accent-bright') || '#ff903d', colour('--accent-soft') || '#fdd8b7'];
    g.save();
    if ((dir === 'up') !== leaving) {
      g.translate(0, H);
      g.scale(1, -1);
    }
    g.translate(0, q * s.reach - s.room);
    g.lineWidth = Math.max(2, H * 0.0024);
    g.strokeStyle = light;
    s.layers.forEach((layer, i) => {
      const last = i === s.layers.length - 1;
      const { body, edge } = flat ? surfaceAt(s, i, q, W) : layer;
      g.save();
      g.translate(0, aheadOf(i, q, H) * (flat ? 0.45 : 1));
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
    // the opening's juice takes the word and the bits away with it; between pages the bits are only drawn along a little
    const gone = exit ? (bottom - 1) * s.reach : 0;
    const drawn = flat ? 0 : (leaving ? top : bottom - 1) * H * 0.1 * (dir === 'up' ? -1 : 1);
    strewBits(g, bitOf(of), W, H, top + (exit ? 1 : bottom), gone + drawn);
    blowBubbles(g, W, H, top + (exit ? 1 : bottom), gone + drawn, light);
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
    const run = (key: 'top' | 'bottom', ease: (t: number) => number, ms: number) =>
      new Promise<void>((resolve) => {
        const st = state.current;
        const t0 = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - t0) / ms);
          st[key] = ease(t);
          draw();
          if (t < 1) st.raf = requestAnimationFrame(tick);
          else resolve();
        };
        st.raf = requestAnimationFrame(tick);
      });
    return {
      cover: (ms = 420, dir = 'down') => {
        cancelAnimationFrame(state.current.raf);
        state.current.dir = dir;
        state.current.top = 0;
        state.current.bottom = 0;
        return run('bottom', easeIn, ms);
      },
      rise: (to, ms, accelerate = false) =>
        new Promise<void>((resolve) => {
          const st = state.current;
          cancelAnimationFrame(st.raf);
          st.dir = 'up';
          st.flat = true;
          st.top = 0;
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
          st.dir = 'down';
          st.flat = true;
          st.exit = true;
          st.top = 0;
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
      reveal: (ms = 520) => {
        cancelAnimationFrame(state.current.raf);
        state.current.top = 0;
        state.current.bottom = 1;
        return run('top', easeSine, ms);
      },
      set: (isCovered) => {
        cancelAnimationFrame(state.current.raf);
        state.current.top = 0;
        state.current.bottom = isCovered ? 1 : 0;
        draw();
      },
    };
  }, []);

  return <canvas ref={canvas} aria-hidden="true" style={{ position: 'fixed', inset: 0, width: '100vw', height: '100vh', zIndex: z, pointerEvents: 'none' }} />;
});
