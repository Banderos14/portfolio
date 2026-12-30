import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import type { FruitId } from '@/theme/fruits';
import { aheadOf, BIT_COUNT, bitOf, bitPose, BUBBLE_COUNT, bubblePose, juiceFor, type Juice } from './wipe/drips';

/**
 * The juice between two pages. It runs down the screen, ends in uneven, fat-bellied drips, with a few bits of the fruit and bubbles in it
 * (wipe/drips), and runs on, off the other side, in one movement. It comes in three sheets, one behind another, each a shade lighter
 * than the one before it, like the juice in the letters of LET'S TALK.
 *
 * Nothing is painted while it runs. The sheets, the bits and the bubbles are painted once, beforehand, and only moved, by the graphics
 * card and not by the page (transform and opacity, Web Animations): the page can be busy building the next one, and the juice does not wait for it.
 */
export type Flow = 'down' | 'up';
export interface PassHandle {
  /** Which way the juice runs: 'down' from the top, 'up' from the bottom. `midway` is called once everything is covered, and the page is to be
   *  changed in it; the juice runs on as soon as it is done. */
  pass: (dir: Flow, midway: () => Promise<void>) => Promise<void>;
  /** Takes away whatever is still there. */
  clear: () => void;
}

// The way between two pages, in lengths of the juice: 0 to 1 it comes, for SOLID it covers everything, and then it is gone in another 1.
const SOLID = 0.4;
const WAY = 2 + SOLID;
const SPEED = 4.6; // lengths in a second
const soft = (t: number) => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};
/** It sets off quickly, runs evenly through the middle, and only at the very end is it a little slower. */
const speedAt = (way: number) => SPEED * (0.4 + 0.6 * soft(way / 0.3)) * (0.55 + 0.45 * soft((WAY - way) / 0.4));

/** Where it is every STEP ms on its way from `from` to `to`; the last step is a shorter one. */
const STEP = 8;
function run(from: number, to: number) {
  const at = [{ t: 0, way: from }];
  let way = from;
  for (let t = 1; way < to; t++) {
    const next = way + speedAt(way) / 1000;
    if (next >= to) at.push({ t: t - 1 + (to - way) / (next - way), way: to });
    else if (t % STEP === 0) at.push({ t, way: next });
    way = next;
  }
  return at;
}
type Run = ReturnType<typeof run>;
const COMES = run(0, 1);
const GOES = run(1 + SOLID, WAY);
const COMES_MS = COMES[COMES.length - 1].t;
const GOES_MS = GOES[GOES.length - 1].t;
const COVERS_MS = (SOLID / SPEED) * 1000;
// What floats in it goes on while everything is covered, so that it is seen to run; if the page is late, it slowly comes to rest.
const CALMS = 0.75; // of the time it covers
const LATE = [15, 40, 80, 130, 200, 300, 450, 700];
const FLOATS: Run = [
  ...COMES,
  ...LATE.map((ms) => ({ t: COMES_MS + ms, way: 1 + SOLID * CALMS * (1 - Math.exp((-ms / 1000) * (SPEED / (SOLID * CALMS)))) })),
];
const wayAfter = (ms: number) => {
  const i = FLOATS.findIndex((s) => s.t >= ms);
  if (i < 1) return FLOATS[i < 0 ? FLOATS.length - 1 : 0].way;
  const [a, b] = [FLOATS[i - 1], FLOATS[i]];
  return a.way + ((b.way - a.way) * (ms - a.t)) / (b.t - a.t);
};

const PAD = 8; // room for the light along the edge, above the strip and below it
const AT_ONCE = { easing: 'linear', fill: 'both' } as const;

interface Cast {
  key: string;
  W: number;
  H: number;
  juice: Juice;
}

/** Paints everything that will be moved: the drips of each sheet, a bit of the fruit on each of its places, the colour of the bubbles. */
function dress(box: HTMLElement, fruit: FruitId, before: Cast | null): Cast | null {
  const [W, H] = [box.clientWidth, box.clientHeight];
  if (!W || !H) return null;
  // no more points than it takes to look sharp in passing: a 4K screen has four times too many
  const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(4e6 / (W * H))));
  const css = getComputedStyle(document.documentElement);
  const colour = (name: string, or: string) => css.getPropertyValue(name).trim() || or;
  const [front, back, light] = [colour('--accent', '#fb9526'), colour('--accent-bright', '#ffb257'), colour('--accent-soft', '#ffe4c2')];
  const key = [W, H, dpr, fruit, front, back, light].join();
  if (before?.key === key) return before;
  const juice = before && before.W === W && before.H === H ? before.juice : juiceFor(W, H);
  box.querySelectorAll<HTMLElement>('[data-sheet]').forEach((sheet, i) => {
    const [solid, strip] = sheet.children as unknown as [HTMLElement, HTMLCanvasElement];
    const colours = [back, `color-mix(in srgb, ${front}, ${back})`, front];
    solid.style.background = colours[i];
    solid.style.height = `${H + 2 * PAD}px`;
    solid.style.top = `${-H - 3 * PAD + 1}px`;
    const tall = juice.lead + 2 * PAD;
    strip.width = Math.round(W * dpr);
    strip.height = Math.round(tall * dpr);
    strip.style.height = `${tall}px`;
    strip.style.top = `${-PAD}px`;
    const g = strip.getContext('2d');
    if (!g) return;
    g.scale(strip.width / W, strip.height / tall);
    g.translate(0, PAD);
    g.fillStyle = colours[i];
    g.fill(juice.layers[i].body);
    // the light along its edge
    g.lineWidth = Math.max(2 / dpr, H * 0.0024);
    g.strokeStyle = light;
    g.globalAlpha = i === 2 ? 0.75 : 0.35;
    g.stroke(juice.layers[i].edge);
  });
  box.querySelectorAll<HTMLCanvasElement>('[data-bit]').forEach((bit, i) => {
    const pose = bitPose(i, W, H, 0);
    bit.style.display = pose ? '' : 'none';
    if (!pose) return;
    bit.width = bit.height = Math.ceil(pose.size * dpr);
    bit.style.width = bit.style.height = `${pose.size}px`;
    bit.style.margin = `${-pose.size / 2}px`;
    bit.getContext('2d')?.drawImage(bitOf(fruit), 0, 0, bit.width, bit.height);
  });
  box.querySelectorAll<HTMLElement>('[data-bubble]').forEach((bubble, i) => {
    const { r } = bubblePose(i, W, H, 0);
    bubble.style.width = bubble.style.height = `${2 * r}px`;
    bubble.style.margin = `${-r}px`;
    bubble.style.background = light;
  });
  return { key, W, H, juice };
}

/** How far down the edge of sheet `i` is when the pour has come `q` of its way. */
const edgeAt = ({ juice, H }: Cast, i: number, q: number) => q * juice.reach - juice.room + aheadOf(i, q, H);

/** Whether the juice, `q` of its way, is over all of a thing `r` large that floats at x, y. */
function isOver(cast: Cast, x: number, y: number, r: number, turned: boolean, q: number) {
  const { W, H, juice } = cast;
  const low = (turned ? H - y : y) + r;
  return [-1, -0.5, 0, 0.5, 1].every((side) => {
    const u = Math.min(1, Math.max(0, (x + side * r) / W));
    return juice.layers.some(({ heights }, i) => edgeAt(cast, i, q) + heights[Math.round(u * (heights.length - 1))] >= low);
  });
}

/** What floats in the juice is seen only where the juice is. Its keyframes over `steps`, coming or leaving. */
function float(cast: Cast, steps: Run, leaving: boolean, turned: boolean, ms: number, r: number, full: number, poseAt: (way: number) => { x: number; y: number; turn?: number; turns?: number }) {
  const poses = steps.map(({ way }) => poseAt(way));
  const frames: Keyframe[] = [];
  steps.forEach(({ t }, s) => {
    const { x, y, turn = 0, turns } = poses[s];
    const place = (py: number): Keyframe => ({ offset: Math.min(1, t / ms), transform: `translate(${x.toFixed(2)}px, ${py.toFixed(2)}px) rotate(${turn.toFixed(3)}rad)` });
    // a bubble that has left at the top is at the bottom at once
    if (s && turns !== poses[s - 1].turns) frames.push(place(y - cast.H));
    frames.push(place(y));
  });
  // it appears and goes at once, and a bubble that comes in again at the bottom may do so more than once
  const seen: Keyframe[] = [];
  let shown = 0;
  steps.forEach(({ t, way }, s) => {
    const next = isOver(cast, poses[s].x, poses[s].y, r, turned, leaving ? WAY - GOES[s].way : Math.min(1, way)) ? full : 0;
    const offset = Math.min(1, t / ms);
    if (s && next !== shown) seen.push({ offset, opacity: shown });
    if (!s || next !== shown) seen.push({ offset, opacity: next });
    shown = next;
  });
  seen.push({ offset: 1, opacity: shown });
  return [...frames, ...seen].sort((a, b) => (a.offset as number) - (b.offset as number));
}

export const JuicePass = forwardRef<PassHandle, { fruit: FruitId }>(function JuicePass({ fruit }, ref) {
  const box = useRef<HTMLDivElement>(null);
  const flow = useRef<HTMLDivElement>(null);
  const cast = useRef<Cast | null>(null);
  const running = useRef<Animation[]>([]);
  const kind = useRef(fruit);
  kind.current = fruit;

  const make = () => {
    if (box.current) cast.current = dress(box.current, kind.current, cast.current);
    return cast.current;
  };

  // painted while nothing else goes on, long before it is asked for, and again after another fruit or another size
  useEffect(() => {
    let late = 0;
    const soon = () => {
      window.clearTimeout(late);
      late = window.setTimeout(() => !running.current.length && make(), 400);
    };
    soon();
    window.addEventListener('resize', soon);
    return () => {
      window.clearTimeout(late);
      window.removeEventListener('resize', soon);
    };
  }, [fruit]);

  useImperativeHandle(ref, () => {
    const clear = () => {
      running.current.forEach((a) => a.cancel());
      running.current = [];
      if (box.current) box.current.style.visibility = 'hidden';
    };
    /** Sets everything going at once, and only then lets go of what moved it before. */
    const play = (c: Cast, dir: Flow, leaving: boolean, floats: Run) => {
      const b = box.current as HTMLDivElement;
      const before = running.current;
      // coming, the juice hangs from the side it comes from; leaving, it is the same pour turned over and run backwards on the other side
      const turned = (dir === 'up') !== leaving;
      (flow.current as HTMLDivElement).style.transform = turned ? 'scaleY(-1)' : '';
      const [steps, ms] = leaving ? [GOES, GOES_MS] : [COMES, COMES_MS];
      const sheets = [...b.querySelectorAll('[data-sheet]')].map((sheet, i) =>
        sheet.animate(
          steps.map(({ t, way }) => ({ offset: t / ms, transform: `translate(0px, ${edgeAt(c, i, leaving ? WAY - way : way).toFixed(2)}px)` })),
          { ...AT_ONCE, duration: ms },
        ),
      );
      const long = floats[floats.length - 1].t;
      const drawn = (way: number) => (way - WAY / 2) * c.H * 0.3 * (dir === 'up' ? -1 : 1);
      const at = (way: number) => (way * 2) / WAY;
      const bits = [...b.querySelectorAll('[data-bit]')].flatMap((bit, i) => {
        const pose = bitPose(i, c.W, c.H, 0);
        if (!pose) return [];
        const poseAt = (way: number) => {
          const p = bitPose(i, c.W, c.H, at(way)) ?? pose;
          return { ...p, y: p.y + drawn(way) };
        };
        return [bit.animate(float(c, floats, leaving, turned, long, pose.size * 0.42, 1, poseAt), { ...AT_ONCE, duration: long })];
      });
      const bubbles = [...b.querySelectorAll('[data-bubble]')].map((bubble, i) => {
        const poseAt = (way: number) => {
          const p = bubblePose(i, c.W, c.H, at(way));
          return { ...p, y: p.y + drawn(way) };
        };
        return bubble.animate(float(c, floats, leaving, turned, long, bubblePose(i, c.W, c.H, 0).r, 0.8, poseAt), { ...AT_ONCE, duration: long });
      });
      running.current = [...sheets, ...bits, ...bubbles];
      before.forEach((a) => a.cancel());
      b.style.visibility = 'visible';
      return { covered: sheets[0], bits: bits[0] };
    };
    const over = (a: Animation) => a.finished.then(() => undefined);
    return {
      clear,
      pass: async (dir, midway) => {
        const c = make();
        if (!c) return midway();
        const { covered, bits } = play(c, dir, false, FLOATS);
        await over(covered);
        const least = new Promise((r) => window.setTimeout(r, COVERS_MS));
        await midway();
        await least;
        // what floats goes on from where it is, and has caught up by the end
        const behind = 1 + SOLID - wayAfter(Number(bits?.currentTime ?? 0));
        await over(play(c, dir, true, GOES.map(({ t, way }) => ({ t, way: way - behind * (1 - t / GOES_MS) }))).covered);
        clear();
      },
    };
  }, []);

  return (
    <div ref={box} aria-hidden="true" style={{ position: 'fixed', inset: 0, width: '100vw', height: '100vh', zIndex: 1000, overflow: 'hidden', contain: 'strict', pointerEvents: 'none', visibility: 'hidden' }}>
      <div ref={flow} style={{ position: 'absolute', inset: 0 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} data-sheet style={{ position: 'absolute', inset: '0 0 auto', willChange: 'transform' }}>
            <div style={{ position: 'absolute', left: 0, width: '100%' }} />
            <canvas style={{ position: 'absolute', left: 0, width: '100%' }} />
          </div>
        ))}
      </div>
      {Array.from({ length: BIT_COUNT }, (_, i) => (
        <canvas key={i} data-bit style={{ position: 'absolute', left: 0, top: 0, willChange: 'transform' }} />
      ))}
      {Array.from({ length: BUBBLE_COUNT }, (_, i) => (
        <span key={i} data-bubble style={{ position: 'absolute', left: 0, top: 0, borderRadius: '50%', willChange: 'transform' }} />
      ))}
    </div>
  );
});
