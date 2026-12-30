// When the visitor last did something. Work that can wait (getting the film ready, warming the other fruits) goes on only
// while the page is left alone, so it never takes a frame from a drag, a turn or a change of fruit.

let last = 0;
const touch = () => {
  last = performance.now();
};
(['pointerdown', 'pointermove', 'keydown', 'click'] as const).forEach((e) => window.addEventListener(e, touch, { passive: true, capture: true }));

// Behind the loading bar nobody can touch anything that would stutter: there the work is done as fast as it goes.
let rushing = false;
const listeners = new Set<() => void>();
export const rush = (on: boolean) => {
  rushing = on;
  listeners.forEach((l) => l());
};
export const rushed = () => rushing;
export const onRush = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** Nothing has been touched for this long (or nothing can be). */
export const quietFor = (ms: number) => rushing || performance.now() - last > ms;

// The code of the page came in at once: whatever else is wanted will too.
let quick = false;
export const setQuickLine = (on: boolean) => {
  quick = on;
};
export const quickLine = () => quick;
