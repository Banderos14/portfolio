import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three';

// How the orange's leaf comes down. A leaf is almost all air: thrown up by the blow it loses its speed at once, turns flat, and then
// sails down from side to side, sinking slowly while it glides and quickly where it turns back, until its edge touches the board,
// it slaps flat, and slides a little. Rigid bodies cannot do this, so it is worked out here, for the recording made by wedgeSim.

const STEP = 1 / 60;
const LOOSE = 0.42; // seconds until it has stopped being thrown and starts to sail
const SWINGS = 1.5; // half turns there and back on the way down

interface Leaf {
  corners: Float32Array;
  middle: Vector3;
}
interface Way {
  size: number;
  /** How the fruit is turned as it lands, and the height of its middle. */
  turn: Quaternion;
  originY: number;
  /** The board's top. */
  top: number;
  /** Where the leaf comes to rest. */
  to: { x: number; z: number };
  seconds: number;
}

/** The leaf's own directions: along its length, across it, and out of its face. */
function axes(corners: Float32Array) {
  const n = corners.length / 3;
  const p = new Vector3();
  const farthest = (from: Vector3) => {
    const best = new Vector3();
    let most = -1;
    for (let i = 0; i < n; i++) {
      const d = p.fromArray(corners, i * 3).distanceToSquared(from);
      if (d > most) {
        most = d;
        best.copy(p);
      }
    }
    return best;
  };
  const tip = farthest(new Vector3());
  const stalk = farthest(tip);
  const along = tip.clone().sub(stalk).normalize();
  // of all directions square to its length, the one in which it is thinnest
  const side = new Vector3(Math.abs(along.y) < 0.9 ? 0 : 1, Math.abs(along.y) < 0.9 ? 1 : 0, 0).cross(along).normalize();
  const up = along.clone().cross(side);
  const dir = new Vector3();
  let thin = Infinity;
  const face = new Vector3();
  for (let k = 0; k < 90; k++) {
    const a = (k / 90) * Math.PI;
    dir.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < n; i++) {
      const d = p.fromArray(corners, i * 3).dot(dir);
      lo = Math.min(lo, d);
      hi = Math.max(hi, d);
    }
    if (hi - lo < thin) {
      thin = hi - lo;
      face.copy(dir);
    }
  }
  return { along, face };
}

/** Its place and turn, sixty times a second: x, y, z and the four of a quaternion. */
export function leafFall(leaf: Leaf, { size, turn, originY, top, to, seconds }: Way): number[][] {
  const { along, face } = axes(leaf.corners);
  const start = leaf.middle.clone().multiplyScalar(size).applyQuaternion(turn);
  start.y += originY;
  // it lies with its better side up, pointing a little towards us
  if (face.clone().applyQuaternion(turn).y < 0) face.negate();
  const own = new Matrix4().makeBasis(along, face, along.clone().cross(face)).transpose();
  const steps = Math.round(seconds / STEP);
  // how low its lowest point hangs, however it is turned
  const p = new Vector3();
  const hang = (q: Quaternion) => {
    let low = 0;
    for (let i = 0; i < leaf.corners.length; i += 3) low = Math.min(low, p.fromArray(leaf.corners, i).multiplyScalar(size).applyQuaternion(q).y);
    return -low;
  };
  const down = seconds - 0.5; // on the board by then
  const way = new Vector3(to.x - start.x, 0, to.z - start.z);
  const heading = Math.atan2(way.z, way.x);
  // it sails across the line to its place, more to the side than towards us, so that the swing is seen
  const sideways = new Vector3(Math.cos(0.25), 0, Math.sin(0.25));
  const out: number[][] = [];
  const at = new Vector3();
  const q = new Quaternion();
  const flat = new Quaternion();
  const tip = new Quaternion();
  let touched = -1;
  let y = start.y;
  let vy = 4.1;
  for (let k = 0; k < steps; k++) {
    const t = k * STEP;
    const u = MathUtils.clamp((t - LOOSE * 0.55) / (down - LOOSE * 0.55), 0, 1);
    const swing = Math.PI * 2 * SWINGS * u;
    const calm = 1 - MathUtils.smoothstep(u, 0.72, 1);
    const fresh = MathUtils.smoothstep(u, 0, 0.16);
    const wide = 0.46 * fresh * calm;
    // the way there, eased at both ends, with the swing laid over it
    const go = MathUtils.smootherstep(t, 0, down + 0.12);
    at.set(start.x + way.x * go, 0, start.z + way.z * go).addScaledVector(sideways, wide * Math.sin(swing));
    // thrown up, held by the air, then sinking: slowly through the middle of a glide, faster where it turns back
    const sink = -(0.95 + 0.75 * Math.abs(Math.sin(swing)) * fresh);
    vy += ((t < LOOSE * 0.4 ? -9 : 0) + (sink - vy) * (t < LOOSE * 0.4 ? 2.4 : 7)) * STEP;
    if (k) y += vy * STEP;
    // it banks into each glide, nose down in the direction it is going
    const bank = 0.62 * Math.cos(swing) * fresh * calm;
    const nod = 0.24 * Math.sin(swing * 0.9 + 0.7) * fresh * calm;
    flat.setFromAxisAngle(p.set(0, 1, 0), -heading * 0.35 - 0.5 + 0.9 * (1 - u));
    tip.setFromAxisAngle(p.set(-sideways.z, 0, sideways.x), -bank).multiply(flat);
    q.setFromAxisAngle(sideways, nod).multiply(tip);
    q.multiply(tip.setFromRotationMatrix(own));
    // out of the crown: from the way it grew to the way it sails
    const free = MathUtils.smootherstep(t, 0.04, LOOSE + 0.12);
    tip.copy(turn).slerp(q, free);
    const floor = top + hang(tip) + 0.006;
    if (touched < 0 && t > LOOSE && y <= floor) touched = t;
    if (touched >= 0 || y < floor) y = floor;
    at.y = y;
    out.push([at.x, at.y, at.z, tip.x, tip.y, tip.z, tip.w]);
  }
  return out;
}
