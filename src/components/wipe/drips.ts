import type { FruitId } from '@/theme/fruits';

// The shape of the juice between two pages, as it is painted by JuicePass (and JuiceWipe, for the opening): three sheets of it, one behind another, each with its own fat
// drips (as in the letters of LET'S TALK), and the bits of fruit and the bubbles that float in them.

const rnd = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// The edge of a sheet is a row of drips of different width and length: near-vertical sides and round ends. It is set out once over the
// width of the screen (0 = the sheet, 1 = the end of the longest drip) and only slid along as a whole, so it never wobbles as it moves.
const row = (seed: number, count: number) => {
  const raw = Array.from({ length: count }, (_, k) => {
    const i = k + seed;
    return { w: 0.035 + rnd(i, 3) * 0.045, gap: rnd(i, 4) * 0.012, len: k % 4 === 2 ? 0.14 + rnd(i, 2) * 0.16 : 0.3 + rnd(i, 2) * 0.7 };
  });
  const k = 1.04 / raw.reduce((t, f) => t + f.w * 2 + f.gap, 0);
  let at = -0.02;
  return raw.map((f) => {
    const x = at + f.w * k;
    at += (f.w * 2 + f.gap) * k;
    return { x, w: f.w * k, len: f.len };
  });
};
type Row = ReturnType<typeof row>;

/** The sheets from back to front: its drips, and how far it runs ahead of the front one, against the height of the screen. */
const LAYERS: Array<{ drips: Row; ahead: number }> = [
  { drips: row(40, 8), ahead: 0.2 },
  { drips: row(23, 10), ahead: 0.1 },
  { drips: row(0, 9), ahead: 0 },
];

/** How far down the drips hang at `u`, before anything is rounded off. */
const drop = (drips: Row, u: number) => {
  let h = 0;
  for (const d of drips) {
    const off = Math.abs(u - d.x) / d.w;
    if (off < 1) h = Math.max(h, d.len * Math.pow(1 - Math.pow(off, 2.6), 1 / 2.6));
  }
  return h;
};

const blur = (src: Float32Array, r: number) =>
  src.map((_, i) => {
    let t = 0;
    for (let j = -r; j <= r; j++) t += src[Math.min(src.length - 1, Math.max(0, i + j))];
    return t / (2 * r + 1);
  });

/** Rolls a ball of `r` samples along the edge from outside: wherever it does not fit, the juice fills in, so every gap ends in a round arch. */
const roundGaps = (src: Float32Array, r: number, step: number) => {
  const ball = Array.from({ length: r * 2 + 1 }, (_, j) => Math.sqrt(r * r - (j - r) * (j - r)) * step);
  const roll = (a: Float32Array, sign: 1 | -1) =>
    a.map((_, i) => {
      let best = -Infinity;
      for (let j = -r; j <= r; j++) best = Math.max(best, sign * a[Math.min(a.length - 1, Math.max(0, i + j))] + ball[j + r]);
      return sign * best;
    });
  return roll(roll(src, 1), -1);
};

export interface Layer {
  /** The sheet with its drips, its edge at rest just above the screen; and that edge alone, for the light along it. */
  body: Path2D;
  edge: Path2D;
  /** The same edge as numbers: how far down it hangs, evenly over the width. */
  heights: ArrayLike<number>;
}

export interface Juice {
  layers: Layer[];
  /** The length of the longest drip, and the way from nothing shown to everything covered. */
  lead: number;
  room: number;
  reach: number;
}

const layerOf = (heights: ArrayLike<number>, W: number, top: number): Layer => {
  const edge = new Path2D();
  const n = heights.length - 1;
  edge.moveTo(-4, heights[0]);
  for (let i = 0; i <= n; i++) edge.lineTo((i / n) * W, heights[i]);
  edge.lineTo(W + 4, heights[n]);
  const body = new Path2D(edge);
  body.lineTo(W + 4, top);
  body.lineTo(-4, top);
  body.closePath();
  return { body, edge, heights };
};

/** The juice for a screen of W by H. */
export function juiceFor(W: number, H: number): Juice {
  // a narrow screen takes a part of the row, so that the drips stay fat there and do not turn into needles
  const part = Math.min(1, Math.max(0.5, W / H));
  const from = (1 - part) * 0.4;
  const lead = Math.min(H * 0.5, W * 0.8);
  const N = 1024;
  const soft = Math.round(9 / part);
  const room = lead * 1.05; // the longest drip never shows before the pour starts
  const reach = H + room;
  const layers = LAYERS.map(({ drips }) => {
    let edge: Float32Array = Float32Array.from({ length: N + 1 }, (_, i) => drop(drips, from + (i / N) * part) * lead);
    edge = blur(blur(edge, soft), Math.round(soft * 0.75));
    edge = blur(blur(roundGaps(edge, Math.round(10 / part), W / N), 2), 2);
    return layerOf(edge, W, -reach * 1.3);
  });
  return { layers, lead, room, reach };
}

/** How far layer `i` is ahead of the front one when the juice is `q` of the way: they set off together and draw apart at once. */
export const aheadOf = (i: number, q: number, H: number) => LAYERS[i].ahead * H * Math.sin((Math.PI / 2) * Math.min(1, q * 3.2));

/** The opening: a glass filling. Soft surfaces that move on their own, one behind another, and settle flat as the glass fills, `q` of the way up. */
export function surfaceAt(j: Juice, i: number, q: number, W: number): Layer {
  const env = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, q))), 0.8) * 0.3;
  const back = LAYERS.length - 1 - i;
  const t = performance.now() / (420 + back * 130) + back * 2.1;
  const heights = Array.from({ length: 161 }, (_, k) => {
    const u = k / 160;
    return (0.5 + 0.28 * Math.sin(u * 8.2 + t) + 0.22 * Math.sin(u * 13.7 - t * 1.4 + 1)) * env * j.lead * 1.6;
  });
  return layerOf(heights, W, -j.reach * 1.3);
}

// Bits of the fruit, spread over the whole screen: a jittered grid, so none are bunched and none are missing from a corner.
const COLS = 6;
const ROWS = 4;
const BITS = Array.from({ length: COLS * ROWS }, (_, i) => ({
  x: ((i % COLS) + 0.1 + rnd(i, 11) * 0.8) / COLS,
  y: (Math.floor(i / COLS) + 0.1 + rnd(i, 12) * 0.8) / ROWS,
  a: rnd(i, 13) * Math.PI * 2,
  s: 0.75 + rnd(i, 14) * 0.7,
  ph: rnd(i, 15) * Math.PI * 2, // where in its sway it starts
  fx: 0.8 + rnd(i, 16) * 0.8, // and how fast it sways
}));

/** How large a bit is against its sway, and where bit `i` is when the pour has come `at` of its way; nothing for one that is left out on a phone. */
// (on a phone they are fewer, and not too small to be told)
const grain = (W: number, H: number) => (W < H ? H * 0.0066 : W * 0.0075);
export function bitPose(i: number, W: number, H: number, at: number) {
  const b = BITS[i];
  if (W < H && i % 2 === Math.floor(i / COLS) % 2) return null;
  const k = grain(W, H);
  // they hang in the juice as in jelly: a slow sway as it goes
  const phase = at * 6.5 * b.fx + b.ph;
  return { x: b.x * W + Math.sin(phase) * k * 1.6, y: b.y * H + Math.cos(phase * 0.8) * k * 1.9, turn: b.a + Math.sin(phase * 0.9) * 0.5, size: k * b.s * 6 };
}
export const BIT_COUNT = BITS.length;

/** Puts the bits on the juice that is already painted, and nowhere else. `at` is how far the pour has come, `shift` how far it carries them. */
export function strewBits(g: CanvasRenderingContext2D, bit: HTMLCanvasElement, W: number, H: number, at: number, shift: number) {
  g.save();
  g.globalCompositeOperation = 'source-atop';
  BITS.forEach((_, i) => {
    const pose = bitPose(i, W, H, at);
    if (!pose) return;
    const { x, y, turn, size } = pose;
    g.save();
    g.translate(x, y + shift);
    g.rotate(turn);
    g.drawImage(bit, -size / 2, -size / 2, size, size);
    g.restore();
  });
  g.restore();
}

// Bubbles on their way up through it: place, size, how fast.
const BUBBLES = Array.from({ length: 18 }, (_, i) => ({ x: (i + 0.15 + rnd(i, 31) * 0.7) / 18, y: rnd(i, 32), r: 0.0024 + rnd(i, 33) * 0.0042, v: 0.35 + rnd(i, 34) * 0.5 }));

/** Bubble `i`: `turns` is how many times it has left at the top and come in again at the bottom. */
export function bubblePose(i: number, W: number, H: number, at: number) {
  const b = BUBBLES[i];
  const side = Math.max(W, H * 0.9);
  const way = b.y - at * b.v * 0.5;
  return { x: b.x * W + Math.sin(at * 7 + i * 1.7) * side * 0.004, y: (((way % 1) + 1) % 1) * H, r: b.r * side, turns: Math.floor(way) };
}
export const BUBBLE_COUNT = BUBBLES.length;

export function blowBubbles(g: CanvasRenderingContext2D, W: number, H: number, at: number, shift: number, colour: string) {
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = 0.8;
  g.fillStyle = colour;
  g.beginPath();
  BUBBLES.forEach((_, i) => {
    const { x, y, r } = bubblePose(i, W, H, at);
    g.moveTo(x + r, y + shift);
    g.arc(x, y + shift, r, 0, Math.PI * 2);
  });
  g.fill();
  g.restore();
}

const TAU = Math.PI * 2;
type Paint = (g: CanvasRenderingContext2D) => void;

/** Each bit is painted once, large, in units where the picture is 6 across. */
const PAINT: Record<FruitId, Paint> = {
  // half a round of orange: peel, pith, and five segments with round corners
  orange: (g) => {
    const half = (r: number, y: number) => {
      g.beginPath();
      g.arc(0, y, r, 0, Math.PI);
      g.closePath();
      g.fill();
    };
    g.lineJoin = 'round';
    g.translate(0, -1.2);
    g.fillStyle = '#ffb347';
    half(2.6, 0);
    g.fillStyle = '#ffe6c2';
    half(2.3, 0);
    g.fillStyle = g.strokeStyle = '#ff9630';
    g.lineWidth = 0.22;
    const n = 5;
    for (let i = 0; i < n; i++) {
      const mid = ((i + 0.5) / n) * Math.PI;
      const wide = Math.PI / n / 2 - 0.1;
      g.beginPath();
      g.moveTo(Math.cos(mid) * 0.5, Math.sin(mid) * 0.5 + 0.06);
      g.arc(0, 0.06, 1.92, mid - wide, mid + wide);
      g.closePath();
      g.fill();
      g.stroke();
    }
  },
  // a seed: pointed at one end, round at the other
  watermelon: (g) => {
    g.fillStyle = '#5c0f1f';
    g.beginPath();
    g.moveTo(0, -1.15);
    g.bezierCurveTo(0.34, -0.75, 0.66, -0.1, 0.6, 0.42);
    g.bezierCurveTo(0.54, 1.12, -0.54, 1.12, -0.6, 0.42);
    g.bezierCurveTo(-0.66, -0.1, -0.34, -0.75, 0, -1.15);
    g.fill();
  },
  // a round of kiwi: a pale heart with a ring of seeds pointing to it
  kiwi: (g) => {
    const disc = (r: number, c: string) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.fill();
    };
    disc(2, '#d3eb93');
    disc(1.78, '#a5d64a');
    g.fillStyle = '#e9f6c4';
    g.beginPath();
    g.ellipse(0, 0, 0.62, 0.5, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#26330f';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      g.beginPath();
      g.ellipse(Math.cos(a) * 1.08, Math.sin(a) * 1.02, 0.24, 0.115, a, 0, TAU);
      g.fill();
    }
  },
};

const pictures = new Map<FruitId, HTMLCanvasElement>();
export function bitOf(fruit: FruitId): HTMLCanvasElement {
  let c = pictures.get(fruit);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = 240;
    const g = c.getContext('2d');
    if (g) {
      g.translate(120, 120);
      g.scale(40, 40);
      PAINT[fruit](g);
    }
    pictures.set(fruit, c);
  }
  return c;
}

/** The word on the opening's juice: it shows only where the juice has risen. */
export function writeWord(g: CanvasRenderingContext2D, label: string, W: number, y: number, ink: string, under = '', dpr = 1) {
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = ink;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `700 ${Math.round(Math.min(W * 0.07, 170))}px Archivo, 'Arial Black', sans-serif`;
  (g as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${-Math.round(W * 0.0026)}px`;
  g.fillText(label, W / 2, y);
  if (under) {
    const size = Math.max(W * 0.0081, 14 * dpr);
    g.font = `500 ${size}px 'Schibsted Grotesk', 'Golos Text', Arial, sans-serif`;
    (g as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${size * 0.01}px`;
    g.fillText(under, W / 2, y + Math.max(Math.min(W * 0.07, 170) * 0.78, size * 2.6));
  }
  g.restore();
}
