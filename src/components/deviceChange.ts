import { useEffect, useLayoutEffect, useRef, useState, type MutableRefObject, type RefObject } from 'react';
import { wantsCalm } from './calm';

export type Device = 'desktop' | 'tablet' | 'phone';

// One change of device, ms: the site dissolves into its own colour; that sheet of colour goes over, in one movement, from the outline of the one
// device into the outline of the next, while the block takes its new height; the site, laid out anew behind it, comes out of the sheet as it lands.
const GOES = 90;
const GROWS = 460;
// (into a smaller device it comes out sooner: the sheet still covers all of it)
const LANDS = { smaller: 190, larger: 280 };
const BY_SIZE: Device[] = ['phone', 'tablet', 'desktop'];
const COMES = 260;
const DRAWN_BY = 900;
export const MOVES: KeyframeAnimationOptions = { duration: GROWS, easing: 'cubic-bezier(0.32, 0, 0.12, 1)' };

export interface Change {
  /** The device the block has the shape of: one step behind the chosen one. */
  shown: Device;
  /** The one the site is laid out for: two frames ahead of the block, so that this work is done while nothing moves yet. */
  laid: Device;
  /** Behind the sheet of colour: going into it, or already laid out anew and waiting to come out. */
  away: false | 'out' | 'in';
  /** From the press until everything stands still again. */
  moving: boolean;
  /** Once it has stood on its ground, that stays under it: nothing else may shine through while the block changes. */
  changed: boolean;
  /** Whether the first screen of the site is there (LiveFrame knows). */
  drawn: MutableRefObject<() => boolean>;
}

export function useDeviceChange(chosen: Device): Change {
  const drawn = useRef(() => true);
  const [change, setChange] = useState<Change>({ drawn, shown: chosen, laid: chosen, away: false, moving: false, changed: false });
  const now = useRef(chosen);
  useEffect(() => {
    if (now.current === chosen) return;
    const calm = wantsCalm();
    const lands = BY_SIZE.indexOf(chosen) < BY_SIZE.indexOf(now.current) ? LANDS.smaller : LANDS.larger;
    const set = (part: Partial<Change>) => setChange((c) => ({ ...c, ...part }));
    set({ away: 'out', moving: true, changed: true });
    let frame = 0;
    let still = 0;
    const lay = window.setTimeout(
      () => {
        now.current = chosen;
        set({ laid: chosen, away: 'in' });
        const come = () => {
          set({ away: false });
          still = window.setTimeout(() => set({ moving: false }), calm ? 0 : COMES + 60);
        };
        let from = performance.now();
        let frames = 0;
        const wait = () => {
          if (++frames === 3) {
            from = performance.now();
            set({ shown: chosen });
          }
          const past = performance.now() - from;
          if (frames > 4 && (calm || (past > lands && (drawn.current() || past > DRAWN_BY)))) return come();
          frame = requestAnimationFrame(wait);
        };
        frame = requestAnimationFrame(wait);
      },
      calm ? 0 : GOES,
    );
    return () => {
      window.clearTimeout(lay);
      window.clearTimeout(still);
      cancelAnimationFrame(frame);
      // another one was chosen on the way, or the old one again
      set({ away: false, moving: false });
    };
  }, [chosen]);
  return change;
}

/** How far the block that is changing its height has got, 0 to 1; whatever follows it (useKeepInView) goes at its pace. */
let growing: Animation | null = null;
export const growth = () => growing?.effect?.getComputedTiming().progress ?? 1;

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
    const grow = e.animate([{ height: `${from}px`, maxHeight: 'none' }, { height: `${to}px`, maxHeight: 'none' }], { ...MOVES, duration: ms });
    growing = grow;
    return () => grow.cancel();
    // the time belongs to the change it was given with
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [device, box]);
}
