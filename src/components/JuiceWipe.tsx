import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import type { FruitId } from '@/theme/fruits';

/**
 * The page wipe: one sheet of the fruit's juice that runs down the screen and ends in uneven, fat-bellied drips,
 * with a few seeds floating in it. It is drawn on a canvas, so it is cheap and the drips merge like real liquid.
 *
 * `cover` pours the juice over the screen, `reveal` lets it run off the bottom. Each returns a promise.
 */
export interface WipeHandle {
  /** dir 'down': juice pours from the top; 'up': the very same pour turned upside down, from the bottom. */
  cover: (ms?: number, dir?: 'down' | 'up') => Promise<void>;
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

const rnd = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// The edge of the juice is a row of fingers of different width and length: near-vertical sides, round ends, and the
// gaps between them rounded too. It is built once as a profile over the screen's width (0 = the sheet, 1 = the longest
// finger) and then only slid down as a whole, so the shape never wobbles or changes while it moves.
const FINGERS = (() => {
  const n = 9;
  const raw = Array.from({ length: n }, (_, i) => ({ w: 0.035 + rnd(i, 3) * 0.045, gap: rnd(i, 4) * 0.012, len: i % 4 === 2 ? 0.14 + rnd(i, 2) * 0.16 : 0.3 + rnd(i, 2) * 0.7 }));
  const total = raw.reduce((t, f) => t + f.w * 2 + f.gap, 0);
  const k = 1.04 / total;
  let at = -0.02;
  return raw.map((f) => {
    const w = f.w * k;
    const x = at + w;
    at += (f.w * 2 + f.gap) * k;
    return { x, w, len: f.len };
  });
})();

const PROFILE_N = 1024;
const PROFILE = (() => {
  const prof = new Float32Array(PROFILE_N + 1);
  for (let i = 0; i <= PROFILE_N; i++) {
    const u = i / PROFILE_N;
    let h = 0;
    for (const f of FINGERS) {
      const dd = Math.abs(u - f.x) / f.w;
      if (dd < 1) h = Math.max(h, f.len * Math.pow(1 - Math.pow(dd, 3), 1 / 3)); // a rounded block: steep sides, round end
    }
    prof[i] = h;
  }
  // blur twice: this rounds the corners both ways, the ends of the fingers and the gaps between them
  const blur = (src: Float32Array, r: number) => {
    const out = new Float32Array(src.length);
    for (let i = 0; i < src.length; i++) {
      let t = 0;
      let c = 0;
      for (let j = -r; j <= r; j++) {
        const k = Math.min(src.length - 1, Math.max(0, i + j));
        t += src[k];
        c++;
      }
      out[i] = t / c;
    }
    return out;
  };
  return blur(blur(prof, 9), 7);
})();
const profileAt = (u: number) => {
  const f = Math.min(PROFILE_N, Math.max(0, u * PROFILE_N));
  const i = Math.floor(f);
  const j = Math.min(PROFILE_N, i + 1);
  return PROFILE[i] + (PROFILE[j] - PROFILE[i]) * (f - i);
};

// Bits of the fruit, spread over the whole screen: a jittered grid, so none are bunched and none are missing from a corner.
const COLS = 6;
const ROWS = 4;
const SEEDS = Array.from({ length: COLS * ROWS }, (_, i) => {
  const cx = i % COLS;
  const cy = Math.floor(i / COLS);
  return {
    x: (cx + 0.1 + rnd(i, 11) * 0.8) / COLS,
    y: (cy + 0.1 + rnd(i, 12) * 0.8) / ROWS,
    a: rnd(i, 13) * Math.PI * 2,
    s: 0.75 + rnd(i, 14) * 0.7,
    ph: rnd(i, 15) * Math.PI * 2, // float phase
    fx: 0.8 + rnd(i, 16) * 0.8, // float speed
  };
});

const easeSineEarly = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);
const easeIn = (t: number) => 0.5 * (t * t * (1.6 - 0.6 * t)) + 0.5 * easeSineEarly(t); // gravity pulls it along, but it settles softly instead of stopping dead
const easeSine = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t); // the gentlest start and stop

export const JuiceWipe = forwardRef<WipeHandle, { fruit: FruitId; z?: number; covered?: boolean; label?: string }>(function JuiceWipe({ fruit, z = 1000, covered = false, label }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef({ top: 0, bottom: covered ? 1 : 0, raf: 0, fruit, dir: 'down' as 'down' | 'up', flat: false, exit: false });
  state.current.fruit = fruit;

  const draw = () => {
    const c = canvas.current;
    if (!c) return;
    const g = c.getContext('2d');
    if (!g) return;
    const { top, bottom } = state.current;
    const W = c.width;
    const H = c.height;
    g.clearRect(0, 0, W, H);
    if (bottom <= 0 || top >= 1) return;
    g.save();
    if (state.current.dir === 'up') {
      g.translate(0, H);
      g.scale(1, -1);
    }

    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#ff4d6d';
    const lead = H * 0.5;
    const room = lead * 1.05; // the longest finger never shows before the pour starts
    const reach = H + room;

    // Height of the juice's edge at x for progress q: the same rigid shape, slid down.
    const edge = (x: number, q: number) => {
      if (!state.current.flat) return q * reach - room + profileAt(x / W) * lead;
      // glass filling: a soft surface that moves on its own and settles flat as the glass fills
      const env = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, q))), 0.8) * 0.3;
      const t = performance.now() / 420;
      const u = x / W;
      return q * reach - room + (0.5 + 0.28 * Math.sin(u * 8.2 + t) + 0.22 * Math.sin(u * 13.7 - t * 1.4 + 1)) * env * lead * 1.6;
    };

    const STEP = Math.max(2, Math.round(W / 420));
    g.fillStyle = accent;
    g.beginPath();
    if (top <= 0) {
      // pouring: juice hangs from the top, its lower edge drips
      g.moveTo(0, -2);
      for (let x = 0; x <= W + STEP; x += STEP) g.lineTo(x, edge(x, bottom));
      g.lineTo(W + STEP, -2);
    } else {
      // leaving: the same pour, turned upside down and run backwards; juice sits on the bottom, its upper edge drips up
      g.moveTo(0, H + 2);
      for (let x = 0; x <= W + STEP; x += STEP) g.lineTo(x, H - edge(x, 1 - top));
      g.lineTo(W + STEP, H + 2);
    }
    g.closePath();
    g.fill();

    // a word that shows only where the juice has risen: it appears with the juice, following its surface
    if (label) {
      g.save();
      g.clip();
      if (state.current.dir === 'up') {
        g.translate(0, H);
        g.scale(1, -1); // undo the flip so the word reads upright
      }
      g.fillStyle = '#141414';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `700 ${Math.round(Math.min(W * 0.07, 170))}px Archivo, 'Arial Black', sans-serif`;
      (g as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${-Math.round(W * 0.0026)}px`;
      g.fillText(label, W / 2, H * 0.76 + (state.current.exit ? (bottom - 1) * reach : 0));
      g.restore();
    }

    // bits of the fruit in the juice: a few, scattered, kept quiet; only where there is juice
    const f = state.current.fruit;
    const k = W * 0.0075;
    for (const sd of SEEDS) {
      // the bits drift in the juice like jelly: slow wobble driven by the pour's progress, a little lag against the flow
      const phase = (top + bottom) * 6.5 * sd.fx + sd.ph;
      const x = sd.x * W + Math.sin(phase) * k * 1.6;
      const y = sd.y * H + Math.cos(phase * 0.8) * k * 1.9 + (top > 0 ? 1 : -1) * k * 1.2 * Math.sin(phase * 0.5);
      if (top > 0 ? y < H - edge(x, 1 - top) + 22 : y > edge(x, bottom) - 22) continue;
      const u = k * sd.s;
      g.save();
      g.translate(x, y);
      g.rotate(sd.a + Math.sin(phase * 0.9) * 0.5);
      if (f === 'orange') {
        // half a segment: a half disc with pale veins
        g.fillStyle = '#f2b45e';
        g.beginPath();
        g.arc(0, 0, u * 2.6, 0, Math.PI);
        g.closePath();
        g.fill();
        g.strokeStyle = '#c8650e';
        g.lineWidth = Math.max(1, u * 0.28);
        g.beginPath();
        for (const t of [0.3, 0.5, 0.7]) {
          g.moveTo(0, 0);
          g.lineTo(Math.cos(Math.PI * t) * u * 2.2, Math.sin(Math.PI * t) * u * 2.2);
        }
        g.stroke();
      } else if (f === 'watermelon') {
        g.fillStyle = 'rgba(20,20,20,0.5)';
        g.beginPath();
        g.ellipse(0, 0, u * 0.5, u, 0, 0, Math.PI * 2);
        g.fill();
      } else {
        // kiwi: a tiny round slice, a pale heart ringed with seeds
        g.fillStyle = 'rgba(241,247,200,0.45)';
        g.beginPath();
        g.arc(0, 0, u * 1.9, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = 'rgba(20,20,20,0.5)';
        for (let i = 0; i < 9; i++) {
          const an = (i / 9) * Math.PI * 2;
          g.beginPath();
          g.ellipse(Math.cos(an) * u * 1.1, Math.sin(an) * u * 1.1, u * 0.14, u * 0.3, an + Math.PI / 2, 0, Math.PI * 2);
          g.fill();
        }
      }
      g.restore();
    }
    g.restore();
  };

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      c.width = Math.round(window.innerWidth * dpr);
      c.height = Math.round(window.innerHeight * dpr);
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
