// How sharp a 3D picture is drawn. A big, dense screen has more points than a graphics card can fill 60 times a second, and a film that
// stutters looks far worse than one that is a touch softer. So a picture gets a budget of points, and if it still cannot keep up, a smaller one.

const MOST = 2; // points to a CSS pixel: more than this nobody sees
const STEP = 0.72;
const STEPS = 4;
let slow = 0; // how many times the budget has been cut on this machine

/** Points to a CSS pixel for a picture of w by h, `mega` million points at most. */
export const sharpness = (w: number, h: number, mega: number) => {
  const points = mega * 1e6 * Math.pow(STEP, slow);
  return Math.max(0.75, Math.min(window.devicePixelRatio || 1, MOST, Math.sqrt(points / Math.max(1, w * h))));
};

export const PAGE = 3.4;
export const FILM = 3.4;
/** The film is over and only the can turns: the words on it are there to be read. */
export const STILL = 5.5;

/**
 * Watches the pictures go by, `dt` seconds apart, and says whether to paint this one. When they have been late for a while the budget
 * of points is cut. On a screen of 120 pictures a second, one that comes now after 8 ms and now after 16 seems to tremble: there every
 * second one is left out, and the film runs at an even 60.
 */
export function createPace() {
  let sum = 0;
  let quick = 0;
  let n = 0;
  let every = 1;
  let turn = 0;
  return (dt: number) => {
    // a single long gap is a hidden tab or something else at work, not a slow card
    if (dt < 0.12) {
      sum += dt;
      if (dt < 0.0115) quick++;
      if (++n === 40) {
        if (sum / n > 1 / 54 && slow < STEPS) slow += 1;
        else if (quick > 3 && quick < 36) every = 2;
        sum = quick = n = 0;
      }
    }
    turn = (turn + 1) % every;
    return turn === 0;
  };
}
