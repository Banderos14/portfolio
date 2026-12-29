// The film's own measures: when things happen, where they stand, and how they move. Shared by everything in it.

import { MathUtils } from 'three';
import type { FruitId } from '@/theme/fruits';

export const T_HIT = 0.8; // the fruit, let go high above the board, hits it and bursts into wedges
export const FALL_H = 6.5; // how far above its resting place it is let go
export const T_PAN_B = 2.3; // camera moves to the blender
export const T_LID = 6.3;
export const T_BLEND0 = 6.65;
export const T_BLEND1 = 8.5;
export const T_LID_OFF = 8.65;
export const T_CAN_IN = 7.8;
export const T_DRESS = 9.05; // the bare can gets its coloured sleeve from above
export const T_LABEL = 9.8; // the paper label with the recipe goes on
export const T_POUR0 = 11.4;
export const T_POUR1 = 13.7;
export const T_SEAL = 14.8; // the lid goes back on
export const T_STRAW = 16.7; // after the tab has been pulled
export const T_CLOSE = 18.4; // the camera has come up to the can; here an ordinary one is finished
export const T_GOLD = 17.7; // a secret recipe shows itself: the can turns round once and turns to gold
export const T_RACK = 18.75; // and one of the dark cans in the rack with it
export const T_END = 19.7;
export const EDGE = 3.1; // the right edge of the board

export const X_A = 0; // the board
export const X_B = 9; // the blender
export const X_C = X_B + 2.7; // the can
export const FLOOR = -1.15; // the counter top
export const BOARD_TOP = FLOOR + 0.34;
const CAN_TOP = FLOOR + 2.4;
// Inside the can, in its own height: the juice climbs from low in the body to just under where the lid will sit.
const CAN_LOW = 1.6;
const CAN_FULL = 2.29;
export const CAN_BORE = 0.5; // the opening's radius
export const canLevel = (t: number) => MathUtils.lerp(CAN_LOW, CAN_FULL, Math.pow(seg(t, T_POUR0 + 1.6, T_POUR1 + 0.3), 0.6));

// The blender model is 23.6 units tall; it is shown at this scale.
export const S_B = 0.2;
export const JUG_FLOOR = FLOOR + 12.2 * S_B; // the inside floor of the jug, in world height
export const PIVOT_L = 17.4 * S_B; // the jug turns about a point this high above the counter
export const LIP_X = 0.8;
export const LIP_Y = (22.7 - 17.4) * S_B;
export const SEAT = 10.95 * S_B; // where the jug stands on its base
// The jug is round: how wide it is inside, at its floor and at its rim.
export const JUG_R0 = 0.69;
export const JUG_R1 = 0.758;
export const JUG_H = (22.7 - 12.2) * S_B;
export const jugRadius = (above: number) => JUG_R0 + ((JUG_R1 - JUG_R0) * above) / JUG_H;
const TILT = 2.05;
export const G = 9.5;

/** The fruit shrinks to this by the time it lands, and its wedges stay so. */
export const LAND = 0.64;
/** How heavily each fruit lands. */
export const WEIGHT: Record<FruitId, number> = { orange: 0.6, watermelon: 1, kiwi: 0.5 };

/** The colour of each fruit's own juice and flesh, for the splashes and the stains. */
export const JUICE: Record<FruitId, string> = { orange: '#f07d0a', watermelon: '#cf2433', kiwi: '#7c9a26' };

export const seg = (t: number, a: number, b: number) => MathUtils.clamp((t - a) / (b - a), 0, 1);
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const rnd = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** The film runs slower for a moment at the burst. */
export const speedAt = (t: number) => 1 - 0.4 * seg(t, T_HIT - 0.06, T_HIT) * (1 - seg(t, T_HIT + 0.12, T_HIT + 0.5));

const SLOW_END = T_HIT + 0.5;
const SLOW = Array.from({ length: Math.round(SLOW_END * 1000) + 1 }, () => 0);
for (let i = 1; i < SLOW.length; i++) SLOW[i] = SLOW[i - 1] + 0.001 / speedAt((i - 0.5) / 1000);
/** How many real seconds after its start the film comes to this moment: what its soundtrack goes by. */
export const wallAt = (t: number) => (t >= SLOW_END ? SLOW[SLOW.length - 1] + t - SLOW_END : SLOW[Math.max(0, Math.round(t * 1000))]);

/** Where the jug is: lifted off its base, brought over the can with its lip above the mouth, tipped slowly further as it empties, and set back. */
export const sstep = (x: number) => {
  const c = MathUtils.clamp(x, 0, 1);
  return c * c * (3 - 2 * c);
};

export function jugPose(t: number) {
  // one smooth movement out: it rises, drifts over to the can and tips as it goes; and one smooth movement back
  const s = easeInOut(seg(t, T_POUR0, T_POUR0 + 1.8));
  const sb = easeInOut(seg(t, T_POUR1, T_POUR1 + 1.7));
  const pour = easeInOut(seg(t, T_POUR0 + 1.6, T_POUR1));
  const lift = sstep(seg(s, 0, 0.4)) * (1 - sstep(seg(sb, 0.6, 1)));
  const w = sstep(seg(s, 0.15, 0.85)) * (1 - sstep(seg(sb, 0.15, 0.8)));
  const tip = sstep(seg(s, 0.4, 1));
  const angle = (1.2 * tip + (TILT - 1.2) * pour) * (1 - sstep(seg(sb, 0, 0.55)));
  const c = Math.cos(angle);
  const sn = Math.sin(angle);
  // where the lip is, relative to the pivot, at this angle
  const lx = LIP_X * c + LIP_Y * sn;
  const ly = -LIP_X * sn + LIP_Y * c;
  const tx = X_C - 0.3;
  const ty = CAN_TOP + 1.0;
  return { p: w, angle, x: MathUtils.lerp(X_B, tx - lx, w), y: MathUtils.lerp(FLOOR + PIVOT_L, ty - ly, w) + 0.9 * lift };
}


// The can's outline: height, radius.
const CAN_PROFILE: Array<[number, number]> = [
  [0, 0.48],
  [0.1, 0.618],
  [0.2, 0.642],
  [2.1, 0.642],
  [2.2, 0.601],
  [2.3, 0.56],
  [2.4, 0.56],
];
export const CAN_Y0 = 0.1;
export const CAN_Y1 = 2.2;
export function canRadius(y: number) {
  for (let i = 1; i < CAN_PROFILE.length; i++) {
    const [y1, r1] = CAN_PROFILE[i];
    const [y0, r0] = CAN_PROFILE[i - 1];
    if (y <= y1) return MathUtils.lerp(r0, r1, (y - y0) / (y1 - y0));
  }
  return CAN_PROFILE[CAN_PROFILE.length - 1][1];
}

/** How far the can is turned from facing us, until it is handed over to the visitor. */
export const canTurn = (t: number) => MathUtils.lerp(-0.16, 0, easeInOut(seg(t, T_SEAL + 1.5, T_CLOSE)));

// The stickers' own journey: they come off the skin while the wedges lie on the board, wait on the counter while the fruit is
// blended, and go onto the can before the juice does.
export const MAX_LABELS = 12;
const T_PEEL = 1.95;
const T_STICK = 10.25;
export const peelAt = (k: number, n: number) => T_PEEL + (k / Math.max(1, n)) * 0.45;
export const PEEL = 1.35; // how long it is in the air
export const stickAt = (k: number, n: number) => T_STICK + (k / Math.max(1, n)) * 0.75;
export const STICK = 0.42;
/** The last one is on: from here the stickers are part of the can. */
export const T_STUCK = T_STICK + 0.75 + STICK;
