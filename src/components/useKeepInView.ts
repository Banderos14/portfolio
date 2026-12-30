import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { wantsCalm } from './calm';
import { MOVES, type Device } from './deviceChange';

const HEADER = 76;
const HANDS = ['wheel', 'touchmove', 'keydown'] as const;

/**
 * On every change of device the page brings the block to the middle of the window, as much ground above it as below. It is one movement with the
 * block's own: the middle of the block glides there at the pace at which the block grows (MOVES), whatever its height is at that moment.
 * A turn of the wheel, and the page is the visitor's again. A block taller than the window stays under the header.
 * Returns the same for a press on the device that is already there.
 */
export function useKeepInView(block: RefObject<HTMLElement>, device: Device) {
  const stop = useRef<() => void>(() => undefined);
  const centre = useCallback(() => {
    stop.current();
    const e = block.current;
    if (!e) return;
    // how far the middle of the block is from where it should be
    const off = () => {
      const box = e.getBoundingClientRect();
      return box.height + 2 * HEADER > window.innerHeight + 8 ? box.top - HEADER : box.top + box.height / 2 - window.innerHeight / 2;
    };
    const start = off();
    // nothing is drawn by it: it only keeps the time, on the same clock as the block that grows
    const pace = wantsCalm() ? null : e.animate([], MOVES);
    let id = 0;
    const step = () => {
      const k = pace?.effect?.getComputedTiming().progress ?? 1;
      const by = off() - start * (1 - k);
      if (Math.abs(by) >= 0.5) window.scrollBy({ top: by, behavior: 'instant' });
      if (k < 1) id = requestAnimationFrame(step);
      else stop.current();
    };
    id = requestAnimationFrame(step);
    const hand = () => stop.current();
    HANDS.forEach((name) => window.addEventListener(name, hand, { passive: true }));
    stop.current = () => {
      cancelAnimationFrame(id);
      pace?.cancel();
      HANDS.forEach((name) => window.removeEventListener(name, hand));
      stop.current = () => undefined;
    };
  }, [block]);

  const was = useRef(device);
  useEffect(() => {
    if (was.current === device) return;
    was.current = device;
    centre();
  }, [device, centre]);
  useEffect(() => () => stop.current(), []);
  return centre;
}
