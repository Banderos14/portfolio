// The moment the button is pressed the fruit starts to shrink and sink, while the juice film is still being built.
// The page moves its canvas with an animation the browser runs off the main thread, so building the film cannot hold it back;
// the film reads the same curve on the same clock and carries the movement on, so the hand-over cannot be seen.

const TAU = 300; // ms: how soon it gets going
const END_SCALE = 0.84; // only a little smaller: it is let go, it does not run away
const END_DROP = 0.05; // of the stage's height
const LENGTH = 3600; // by then the movement has all but settled
const SHADOW_MS = 300;

const state: { at: number | null } = { at: null };

function poseAt(ms: number) {
  const x = Math.max(0, ms) / TAU;
  const u = 1 - (1 + x) * Math.exp(-x); // sets off from rest at once, then settles with no visible stop
  return { scale: 1 - (1 - END_SCALE) * u, drop: END_DROP * u };
}

/** Where the fruit is now: how big against the page's own picture, and how far down it has gone (a share of the height). */
export const releasePose = () => (state.at === null ? { scale: 1, drop: 0 } : poseAt(performance.now() - state.at));

/** The button has been pressed and the fruit is on its way down. */
export const isReleased = () => state.at !== null;

/** How much of the shadow under the page's fruit is left: it fades as the fruit lets go of the floor. */
export const fadeShadow = () => (state.at === null ? 1 : Math.max(0, 1 - (performance.now() - state.at) / SHADOW_MS));
/** The shadow is gone and a frame without it has had time to be drawn: from here the film can take the fruit over unseen. */
export const letGo = () => state.at !== null && performance.now() - state.at > SHADOW_MS + 40;

/** Set the page's fruit moving. Returns a function that puts it back. */
export function startRelease(stage: HTMLElement): () => void {
  state.at = performance.now();
  const steps = 60;
  const frames = Array.from({ length: steps + 1 }, (_, i) => {
    const { scale, drop } = poseAt((i / steps) * LENGTH);
    return { transform: `translateY(${drop * 100}%) scale(${scale})` };
  });
  const run = stage.animate(frames, { duration: LENGTH, fill: 'forwards' });
  run.startTime = state.at;
  return () => {
    run.cancel();
    state.at = null;
  };
}
