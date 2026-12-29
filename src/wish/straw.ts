import { BufferAttribute, Curve, TubeGeometry, Vector3, type Texture } from 'three';
import { canvas, tex } from './canvas';

// A paper drinking straw: round, wound with a stripe, with a folded joint where it bends. Its foot is the origin, its size that of the can.

const RADIUS = 0.066;
const UPRIGHT = 1.36; // up to the joint
const BEND = 0.2; // the joint's own radius
const TURN = 1.02; // how far it bends, in radians
const TOP = 0.6; // from the joint to the mouth
const JOINT = BEND * TURN;
const LENGTH = UPRIGHT + JOINT + TOP;

class Path extends Curve<Vector3> {
  constructor() {
    super();
  }

  getPoint(t: number, to = new Vector3()) {
    const s = t * LENGTH;
    if (s <= UPRIGHT) return to.set(0, s, 0);
    const a = Math.min(TURN, (s - UPRIGHT) / BEND);
    to.set(BEND * (1 - Math.cos(a)), UPRIGHT + BEND * Math.sin(a), 0);
    const rest = s - UPRIGHT - JOINT;
    if (rest > 0) to.add(new Vector3(Math.sin(TURN) * rest, Math.cos(TURN) * rest, 0));
    return to;
  }
}

export function strawShape() {
  const ALONG = 260;
  const ROUND = 28;
  const path = new Path();
  const g = new TubeGeometry(path, ALONG, RADIUS, ROUND, false);
  const pos = g.getAttribute('position') as BufferAttribute;
  const nor = g.getAttribute('normal') as BufferAttribute;
  // the folds of the joint stand out and sink in like a small bellows
  for (let i = 0, k = 0; i <= ALONG; i++) {
    const s = (i / ALONG) * LENGTH - UPRIGHT;
    const from = -0.1;
    const to = JOINT + 0.08;
    const inside = s > from && s < to ? Math.min(1, (s - from) / 0.03, (to - s) / 0.03) : 0;
    const out = inside * (Math.sin(((s - from) / 0.044) * Math.PI * 2) * 0.012 + 0.004);
    for (let j = 0; j <= ROUND; j++, k++) pos.setXYZ(k, pos.getX(k) + nor.getX(k) * out, pos.getY(k) + nor.getY(k) * out, pos.getZ(k) + nor.getZ(k) * out);
  }
  g.computeVertexNormals();
  return g;
}

/** Two colours wound round it. */
export function strawPrint(stripe: string, ground: string): Texture {
  const W = 1024;
  const H = 64;
  const [c, ctx] = canvas(W, H);
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = stripe;
  const step = W / 13;
  for (let x = -step; x < W + step; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + step * 0.46, 0);
    ctx.lineTo(x + step * 1.46, H);
    ctx.lineTo(x + step, H);
    ctx.fill();
  }
  return tex(c, true);
}
