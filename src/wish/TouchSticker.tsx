import { useEffect, useRef, type CSSProperties, type PointerEvent } from 'react';
import type { Sticker } from './stickerData';

const LIFT = 34; // px over the finger, so that it can be seen what is being carried
const GROWS = 1.2;
const SLACK = 7; // px: less than that is a tap
const FOLLOWS = 26; // ms in which it comes up with the finger
const RISES = 90; // ms in which it is lifted, grown and straightened

interface Props {
  sticker: Sticker;
  className: string;
  style: CSSProperties;
  label: string;
  /** Lay it on at this point of the screen. False: there is no fruit there. */
  onDrop: (x: number, y: number) => boolean;
  onTap: () => void;
}

/**
 * A sticker under a finger. It is carried by one transform, written once a frame, and nothing on the page is asked or told on the way. Dropped on the
 * fruit it is simply there, and a new one comes up in its place; dropped beside it, it glides home. A tap lays it on by itself.
 */
export function TouchSticker({ sticker, className, style, label, onDrop, onTap }: Props) {
  const box = useRef<HTMLButtonElement>(null);
  const carry = useRef<{ id: number; fromX: number; fromY: number; toX: number; toY: number; x: number; y: number; up: number; moved: boolean } | null>(null);
  const raf = useRef(0);
  // what is left to do once the sticker on the fruit has been painted
  const swap = useRef<(() => void) | null>(null);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const still = `rotate(${sticker.rotate}deg)`;
  const pose = (x: number, y: number, up: number) => `translate3d(${x.toFixed(1)}px, ${(y - LIFT * up).toFixed(1)}px, 0) rotate(${(sticker.rotate * (1 - up)).toFixed(2)}deg) scale(${(1 + (GROWS - 1) * up).toFixed(3)})`;

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (!e.isPrimary || carry.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    swap.current?.();
    e.currentTarget.getAnimations().forEach((a) => a.id === 'home' && a.cancel());
    carry.current = { id: e.pointerId, fromX: e.clientX, fromY: e.clientY, toX: 0, toY: 0, x: 0, y: 0, up: 0, moved: false };
  };
  const move = (e: PointerEvent) => {
    const c = carry.current;
    if (!c || e.pointerId !== c.id) return;
    [c.toX, c.toY] = [e.clientX - c.fromX, e.clientY - c.fromY];
    if (c.moved || Math.hypot(c.toX, c.toY) < SLACK) return;
    c.moved = true;
    if (box.current) box.current.style.zIndex = '20';
    let last = performance.now();
    const frame = (now: number) => {
      if (carry.current !== c || !box.current) return;
      const dt = Math.min(now - last, 34);
      last = now;
      const k = 1 - Math.exp(-dt / FOLLOWS);
      c.x += (c.toX - c.x) * k;
      c.y += (c.toY - c.y) * k;
      c.up += (1 - c.up) * (1 - Math.exp(-dt / RISES));
      box.current.style.transform = pose(c.x, c.y, c.up);
      raf.current = requestAnimationFrame(frame);
    };
    raf.current = requestAnimationFrame(frame);
  };
  const drop = (e: PointerEvent) => {
    const c = carry.current;
    const b = box.current;
    if (!c || !b || e.pointerId !== c.id) return;
    carry.current = null;
    cancelAnimationFrame(raf.current);
    if (!c.moved) return void (e.type === 'pointerup' && onTap());
    const at = b.getBoundingClientRect();
    const stuck = onDrop(at.left + at.width / 2, at.top + at.height / 2);
    const home = () => {
      b.style.zIndex = '';
      b.style.transform = still;
    };
    if (stuck) {
      // the one that was carried stays where it was let go until the one on the fruit is seen: there is never a moment without either
      swap.current = () => {
        swap.current = null;
        cancelAnimationFrame(raf.current);
        home();
        b.animate([{ opacity: 0, transform: `${still} scale(0.6)` }, { opacity: 1, transform: `${still} scale(1)` }], { id: 'home', duration: 420, delay: 140, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards' });
      };
      raf.current = requestAnimationFrame(() => (raf.current = requestAnimationFrame(() => swap.current?.())));
    } else {
      home();
      b.animate([{ transform: pose(c.x, c.y, c.up) }, { transform: `translate3d(0, 0, 0) ${still} scale(1)` }], { id: 'home', duration: 460, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
    }
  };

  return (
    <button
      ref={box}
      type="button"
      className={className}
      style={{ ...style, transform: still }}
      aria-label={label}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={drop}
      onPointerCancel={drop}
      // the keyboard and a screen reader; a finger has been answered already
      onClick={(e) => e.detail === 0 && onTap()}
    >
      <img src={sticker.src} alt="" draggable={false} />
    </button>
  );
}
