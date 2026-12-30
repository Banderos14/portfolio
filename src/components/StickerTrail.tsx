import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { stickers } from '@/wish/stickerData';
import { wantsCalm } from './calm';
import { useTouch } from './screens';
import styles from './StickerTrail.module.scss';

const STEP = 96; // px of the pointer's way between two stickers
const POOL = 12; // pictures that wait in the page, two of each: a new one is never loaded or built under the pointer
const MOST = 6; // seen at once, however quick the pointer
const STAY = 720; // ms a sticker is seen before it goes
// A finger has no pointer to lead them. There an unseen one crosses the block by itself, in wide loops that never repeat, as quickly as a hand would.
const TURNS = { x: 3.7, y: 2.4 }; // radians a second: with a phone's block, some six hundred points of the screen
const WIDE = { x: 0.42, y: 0.4 }; // of the block, to each side of its middle
const IN = { duration: 230, easing: 'cubic-bezier(0.2, 1.3, 0.4, 1)' };

/**
 * Small stickers come up under the pointer as it crosses the block, one after another, and go again behind it, so there are never more than a few.
 * They lie under the words. Only transforms and opacity of pictures that are already there are animated.
 */
export function StickerTrail({ className, children, ...rest }: { className: string; children: ReactNode; 'aria-labelledby': string }) {
  const pool = useRef<(HTMLImageElement | null)[]>([]);
  const last = useRef<{ x: number; y: number } | null>(null);
  const count = useRef(0);
  const leaving = useRef<(Animation | undefined)[]>([]);

  // ready to be shown at once, before the pointer gets here
  useEffect(() => {
    pool.current.forEach((e) => void e?.decode().catch(() => undefined));
  }, []);

  /** The pointer has come to this point of the block. */
  const lead = (x: number, y: number) => {
    if (last.current && Math.hypot(x - last.current.x, y - last.current.y) < STEP) return;
    last.current = { x, y };
    const n = count.current++;
    const picture = pool.current[n % POOL];
    if (!picture) return;
    const turn = ((n * 37) % 24) - 12;
    const at = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    picture.style.zIndex = String(n);
    picture.getAnimations().forEach((a) => a.cancel());
    picture.animate([{ opacity: 1, transform: `${at} rotate(${turn - 14}deg) scale(0.3)` }, { opacity: 1, transform: `${at} rotate(${turn}deg) scale(1)` }], { ...IN, fill: 'forwards' });
    // it goes by itself after a while, or at once when too many have come after it
    const leaves = picture.animate([{ opacity: 1, transform: `${at} rotate(${turn}deg) scale(1)` }, { opacity: 0, transform: `${at} rotate(${turn}deg) scale(0.7)` }], { duration: 220, delay: STAY, easing: 'ease-in', fill: 'forwards' });
    leaving.current[n % POOL] = leaves;
    const early = leaving.current[(n - MOST + POOL) % POOL];
    if (n >= MOST && early && Number(early.currentTime) < STAY) early.currentTime = STAY;
  };
  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse' || wantsCalm()) return;
    const box = e.currentTarget.getBoundingClientRect();
    lead(e.clientX - box.left, e.clientY - box.top);
  };

  const touch = useTouch();
  const block = useRef<HTMLElement>(null);
  const leader = useRef(lead);
  leader.current = lead;
  useEffect(() => {
    const el = block.current;
    if (!el || !touch || wantsCalm()) return;
    let raf = 0;
    let before = 0;
    let t = 0;
    let size = { w: 0, h: 0 };
    const go = (now: number) => {
      t += Math.min(now - before, 50) / 1000;
      before = now;
      leader.current(size.w * (0.5 + WIDE.x * Math.sin(TURNS.x * t)), size.h * (0.5 + WIDE.y * Math.sin(TURNS.y * t + 0.9)));
      raf = requestAnimationFrame(go);
    };
    // only while a good part of it is in the window
    const io = new IntersectionObserver(
      ([e]) => {
        cancelAnimationFrame(raf);
        if (!e.isIntersecting) return;
        size = { w: el.clientWidth, h: el.clientHeight };
        before = performance.now();
        raf = requestAnimationFrame(go);
      },
      { rootMargin: '-30% 0px -30% 0px' },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [touch]);

  return (
    <section ref={block} className={className} onPointerMove={onMove} {...rest}>
      <div className={styles.trail} aria-hidden="true">
        {Array.from({ length: POOL }, (_, i) => {
          const s = stickers[i % stickers.length];
          return <img key={i} ref={(e) => void (pool.current[i] = e)} className={styles.sticker} src={s.src} alt="" style={{ width: `calc(var(--sticker) * ${s.scale})` }} />;
        })}
      </div>
      {children}
    </section>
  );
}
