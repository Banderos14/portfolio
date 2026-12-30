import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import styles from './TouchDesk.module.scss';

/** What lies on the desk: its middle in percent of the screen, how near it is, and the card itself. */
export interface Afloat {
  key: string;
  x: number;
  y: number;
  depth: number;
  card: ReactNode;
}

// how far the desk can be pulled, in shares of the window: the cards go on past every edge of the screen
const REACH = { x: 0.46, y: 0.32 };
const ELASTIC = 0.18; // how much of the pull is left past the end of the reach
const HOLD_MS = 140;
const GLIDE = 420; // ms in which a desk that was let go loses most of its speed
const HOME = 130; // ms in which it comes back from past its end

// The guide: a fingertip that shows once how the desk is moved.
const GUIDE_WAITS = 1700;
const GUIDE = { comes: 420, goes: 2100, leaves: 420, wide: 58, high: 40 };

/** How soon a card comes up with the finger, in ms: the near ones at once, the far ones a little later. So they float, and none is dragged. */
const lagOf = (depth: number) => 34 + Math.max(0, 1.2 - depth) * 120;
const ease = (u: number) => u * u * (3 - 2 * u);
const part = (t: number, from: number, long: number) => Math.min(1, Math.max(0, (t - from) / long));

/**
 * The desk of the first screen under a finger. It goes wherever the finger goes, glides on when it is let go, and every card floats after it at its
 * own pace. Only one gesture is left to the page: a quick push straight up, which scrolls on. A finger that has rested on the desk for a moment, or
 * has begun in any other direction, has the desk until it is lifted.
 *
 * One clock moves everything, and only while something moves: in each frame the cards are given their places by hand, as plain flat layers.
 */
export function TouchDesk({ things, section, ring, ready, away, still }: { things: Afloat[]; section: RefObject<HTMLElement>; ring: RefObject<HTMLDivElement>; ready: boolean; /** the first screen is not looked at: everything lies in its place again */ away: boolean; still: boolean }) {
  const finger = useRef<HTMLSpanElement>(null);
  const home = useRef<() => void>(() => undefined);

  useEffect(() => {
    const area = section.current;
    const desk = ring.current;
    if (!area || !desk || still) return;
    const cards = [...desk.querySelectorAll<HTMLElement>('[data-depth]')].map((e) => {
      const depth = Number(e.dataset.depth);
      return { e, depth, lag: lagOf(depth), x: 0, y: 0 };
    });
    const at = { x: 0, y: 0 };
    const v = { x: 0, y: 0 }; // px in a ms
    let from: { x: number; y: number; atX: number; atY: number; time: number } | null = null;
    let held = false;
    let trail: Array<{ x: number; y: number; time: number }> = [];
    let guide = 0; // when the guide set out
    let raf = 0;
    let last = 0;
    let end = { x: 0, y: 0 };
    const measure = () => (end = { x: window.innerWidth * REACH.x, y: window.innerHeight * REACH.y });
    measure();
    const pull = (d: number, most: number) => (Math.abs(d) <= most ? d : Math.sign(d) * (most + (Math.abs(d) - most) * ELASTIC));

    const showGuide = (now: number) => {
      const f = finger.current;
      const t = now - guide;
      const u = ease(part(t, GUIDE.comes, GUIDE.goes)) * Math.PI * 2;
      // once round: to the side, up, back over the middle and home, so that it is seen to go every way
      at.x = Math.sin(u) * GUIDE.wide;
      at.y = Math.sin(u * 2) * GUIDE.high * 0.5;
      const come = ease(part(t, 0, GUIDE.comes));
      const leave = ease(part(t, GUIDE.comes + GUIDE.goes, GUIDE.leaves));
      if (f) {
        f.style.opacity = String(come * (1 - leave));
        f.style.transform = `translate3d(${at.x}px, ${at.y}px, 0) scale(${1.5 - 0.5 * come + 0.4 * leave})`;
      }
      if (leave >= 1) guide = 0;
    };

    const frame = (now: number) => {
      const dt = Math.min(Math.max(now - last, 1), 34);
      last = now;
      if (guide) showGuide(now);
      else if (!held) {
        (['x', 'y'] as const).forEach((a) => {
          at[a] += v[a] * dt;
          v[a] *= Math.exp(-dt / GLIDE);
          const over = Math.abs(at[a]) - end[a];
          if (over <= 0) return;
          v[a] *= Math.exp(-dt / 50);
          at[a] -= Math.sign(at[a]) * over * (1 - Math.exp(-dt / HOME));
        });
      }
      let rests = !held && !guide && Math.abs(v.x) + Math.abs(v.y) < 0.004 && Math.abs(at.x) <= end.x + 0.3 && Math.abs(at.y) <= end.y + 0.3;
      cards.forEach((c) => {
        const k = 1 - Math.exp(-dt / c.lag);
        const [dx, dy] = [at.x * c.depth - c.x, at.y * c.depth - c.y];
        c.x += dx * k;
        c.y += dy * k;
        if (Math.abs(dx) + Math.abs(dy) > 0.12) rests = false;
        // it leans a little into its way, as paper does
        const lean = Math.max(-3, Math.min(3, dx * 0.05));
        c.e.style.transform = `translate3d(${c.x.toFixed(2)}px, ${c.y.toFixed(2)}px, 0) rotate(${lean.toFixed(3)}deg)`;
      });
      raf = rests ? 0 : requestAnimationFrame(frame);
    };
    const wake = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const noGuide = () => {
      window.clearTimeout(wait);
      if (!guide) return;
      guide = 0;
      finger.current?.animate([{ opacity: getComputedStyle(finger.current).opacity }, { opacity: 0 }], { duration: 160 });
      if (finger.current) finger.current.style.opacity = '0';
    };

    const down = (t: TouchEvent) => {
      noGuide();
      if (t.touches.length > 1) return void (from = null);
      const { clientX: x, clientY: y } = t.touches[0];
      v.x = v.y = 0;
      from = { x, y, atX: at.x, atY: at.y, time: t.timeStamp };
      trail = [];
      held = false;
    };
    const move = (t: TouchEvent) => {
      if (!from) return;
      const { clientX: x, clientY: y } = t.touches[0];
      const [dx, dy] = [x - from.x, y - from.y];
      if (!held) {
        if (Math.hypot(dx, dy) < 3) return;
        const steep = Math.abs(dy) > Math.abs(dx);
        // under a page that is already on its way the desk only answers a pull to the side
        const scrolls = steep && (window.scrollY > 4 || (dy < 0 && t.timeStamp - from.time < HOLD_MS));
        if (scrolls || !t.cancelable) return void (from = null);
        held = true;
        desk.toggleAttribute('data-held', true);
      }
      t.preventDefault();
      at.x = pull(from.atX + dx, end.x);
      at.y = pull(from.atY + dy, end.y);
      trail.push({ x: at.x, y: at.y, time: t.timeStamp });
      while (trail.length > 2 && t.timeStamp - trail[0].time > 90) trail.shift();
      wake();
    };
    const up = (t: TouchEvent) => {
      if (held && trail.length > 1) {
        const [a, b] = [trail[0], trail[trail.length - 1]];
        // a finger that had come to rest before it was lifted lets go of a desk that lies still
        const fresh = t.timeStamp - b.time < 60;
        const ms = Math.max(8, b.time - a.time);
        if (fresh) [v.x, v.y] = [(b.x - a.x) / ms, (b.y - a.y) / ms];
      }
      held = false;
      from = null;
      desk.removeAttribute('data-held');
      wake();
    };
    home.current = () => {
      noGuide();
      at.x = at.y = v.x = v.y = 0;
      held = false;
      cards.forEach((c) => {
        c.x = c.y = 0;
        c.e.style.transform = '';
      });
    };

    let wait = 0;
    if (ready) {
      wait = window.setTimeout(() => {
        if (window.scrollY > 8 || held) return;
        guide = performance.now();
        wake();
      }, GUIDE_WAITS);
    }
    area.addEventListener('touchstart', down, { passive: true });
    area.addEventListener('touchmove', move, { passive: false });
    area.addEventListener('touchend', up);
    area.addEventListener('touchcancel', up);
    window.addEventListener('scroll', noGuide, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      home.current();
      cancelAnimationFrame(raf);
      desk.removeAttribute('data-held');
      area.removeEventListener('touchstart', down);
      area.removeEventListener('touchmove', move);
      area.removeEventListener('touchend', up);
      area.removeEventListener('touchcancel', up);
      window.removeEventListener('scroll', noGuide);
      window.removeEventListener('resize', measure);
    };
  }, [section, ring, ready, still, things]);

  // a desk that was pulled aside lies in the middle again for whoever comes back up, or back from another page
  useEffect(() => {
    if (away) home.current();
  }, [away]);

  return (
    <div ref={ring} className={styles.desk}>
      {things.map(({ key, x, y, depth, card }) => (
        <div key={key} data-depth={depth} className={styles.thing} style={{ left: `${x}%`, top: `${y}%` }}>
          {card}
        </div>
      ))}
      <span ref={finger} className={styles.finger} aria-hidden="true" />
    </div>
  );
}
