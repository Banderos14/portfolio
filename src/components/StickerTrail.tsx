import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { stickers } from '@/wish/stickerData';
import { wantsCalm } from './calm';
import styles from './StickerTrail.module.scss';

const STEP = 96; // px of the pointer's way between two stickers
const POOL = 12; // pictures that wait in the page, two of each: a new one is never loaded or built under the pointer
const MOST = 6; // seen at once, however quick the pointer
const STAY = 720; // ms a sticker is seen before it goes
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

  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse' || wantsCalm()) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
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

  return (
    <section className={className} onPointerMove={onMove} {...rest}>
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
