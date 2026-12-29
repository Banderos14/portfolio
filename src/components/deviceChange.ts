import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { wantsCalm } from './calm';

export type Device = 'desktop' | 'tablet' | 'phone';

// One change of device, ms: the site goes, the block takes its new height over its ground, and the site comes, already laid out and drawn.
const GOES = 170;
export const GROWS = 420;

/** The device the site is laid out for, one step behind the chosen one, and whether it is out of sight just now. */
export function useDeviceChange(chosen: Device) {
  const [shown, setShown] = useState(chosen);
  const [away, setAway] = useState(false);
  // once it has stood on its ground, that stays under it: nothing else may shine through while the block changes
  const [changed, setChanged] = useState(false);
  const now = useRef(shown);
  useEffect(() => {
    if (now.current === chosen) return;
    const calm = wantsCalm();
    setChanged(true);
    setAway(true);
    const lay = window.setTimeout(() => {
      now.current = chosen;
      setShown(chosen);
    }, calm ? 0 : GOES);
    const come = window.setTimeout(() => setAway(false), calm ? 40 : GROWS - 50);
    return () => {
      window.clearTimeout(lay);
      window.clearTimeout(come);
      // back to the old one before anything was laid out
      setAway(false);
    };
  }, [chosen]);
  return { shown, away, changed };
}

/** Carries a block from one height to the next, whatever its styles make of them. */
export function useGrow(box: RefObject<HTMLElement>, device: Device, ms = GROWS) {
  const height = useRef(0);
  const first = useRef(true);
  useEffect(() => {
    const e = box.current;
    if (!e) return;
    const watch = new ResizeObserver(() => (height.current = e.offsetHeight));
    watch.observe(e);
    return () => watch.disconnect();
  }, [box]);
  useLayoutEffect(() => {
    const e = box.current;
    if (first.current || !e) return void (first.current = false);
    const from = height.current;
    const to = e.offsetHeight;
    if (!from || Math.abs(from - to) < 2 || wantsCalm()) return;
    const grow = e.animate([{ height: `${from}px`, maxHeight: 'none' }, { height: `${to}px`, maxHeight: 'none' }], { duration: ms, easing: 'cubic-bezier(0.4, 0, 0.1, 1)' });
    return () => grow.cancel();
    // the time belongs to the change it was given with
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [device, box]);
}
