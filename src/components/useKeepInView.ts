import { useEffect, useRef, type RefObject } from 'react';
import { wantsCalm } from './calm';
import { GROWS, type Device } from './deviceChange';

const MARGIN = 32;
const HEADER = 76;

const ease = (k: number) => 1 - Math.pow(1 - k, 3);

/**
 * A phone needs a taller block than a laptop. While the block grows the page goes along with its lower edge, so that all of it and the links
 * beside it stay in sight; back on the laptop the page returns to where it was. A turn of the wheel, and the page is the visitor's again.
 * In one column (`narrow`) the block just stays under the header.
 */
export function useKeepInView(block: RefObject<HTMLElement>, device: Device, narrow: boolean) {
  const from = useRef<number | null>(null);
  const was = useRef(device);
  useEffect(() => {
    if (was.current === device) return;
    const before = was.current;
    was.current = device;
    const start = window.scrollY;
    if (before === 'desktop') from.current = start;
    const home = device === 'desktop' ? from.current : null;
    if (device === 'desktop') {
      from.current = null;
      if (home === null) return;
    }
    const t0 = performance.now();
    let id = 0;
    const step = (now: number) => {
      const k = wantsCalm() ? 1 : Math.min((now - t0) / (GROWS + 30), 1);
      if (home !== null) window.scrollTo({ top: start + (home - start) * ease(k), behavior: 'instant' });
      else {
        const box = block.current?.getBoundingClientRect();
        if (!box) return;
        const over = Math.min(box.bottom + MARGIN - window.innerHeight, narrow ? box.top - HEADER : Infinity);
        if (over > 0) window.scrollBy({ top: over, behavior: 'instant' });
      }
      if (k < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    const stop = () => {
      cancelAnimationFrame(id);
      from.current = null;
    };
    const HANDS = ['wheel', 'touchmove'] as const;
    HANDS.forEach((name) => window.addEventListener(name, stop, { passive: true }));
    return () => {
      cancelAnimationFrame(id);
      HANDS.forEach((name) => window.removeEventListener(name, stop));
    };
  }, [device, block, narrow]);
}
