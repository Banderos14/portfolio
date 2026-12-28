// When the visitor last did something. Work that can wait (getting the film ready, warming the other fruits) goes on only
// while the page is left alone, so it never takes a frame from a drag, a turn or a change of fruit.

let last = 0;
const touch = () => {
  last = performance.now();
};
(['pointerdown', 'pointermove', 'keydown', 'click'] as const).forEach((e) => window.addEventListener(e, touch, { passive: true, capture: true }));

/** Nothing has been touched for this long. */
export const quietFor = (ms: number) => performance.now() - last > ms;
