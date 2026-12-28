import { BufferAttribute, BufferGeometry, Mesh, Vector3, type Object3D } from 'three';

// Cuts the visitor's own fruit into wedges: the real skin of the model, parted by planes through its axis, and flat faces of flesh
// where the planes went. The wedges, put back together, are exactly the fruit that fell.

/** One wedge, round the fruit's axis from one angle to another; `half` keeps only the upper or the lower half of it. */
interface Sector {
  from: number;
  to: number;
  half?: 1 | -1;
}

const deg = Math.PI / 180;
/** Six uneven wedges, two of them broken across: eight pieces. */
export const SECTORS: Sector[] = [
  { from: 8, to: 66 },
  { from: 66, to: 131, half: 1 },
  { from: 66, to: 131, half: -1 },
  { from: 131, to: 188 },
  { from: 188, to: 252 },
  { from: 252, to: 310, half: 1 },
  { from: 252, to: 310, half: -1 },
  { from: 310, to: 368 },
].map((s) => ({ ...s, from: s.from * deg, to: s.to * deg }) as Sector);

export interface Wedge {
  /** The skin and the cut faces, both round the wedge's own middle of mass. */
  skin: BufferGeometry;
  flesh: BufferGeometry;
  /** Where its middle of mass was in the whole fruit. */
  middle: Vector3;
  /** The points that stick out furthest: enough to know its outline. */
  corners: Float32Array;
}

const EPS = 1e-5;

/** Keeps the part of a polygon in front of a plane through the origin with the normal (nx, ny, nz). */
function clip(poly: number[][], nx: number, ny: number, nz: number): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = a[0] * nx + a[1] * ny + a[2] * nz;
    const db = b[0] * nx + b[1] * ny + b[2] * nz;
    if (da >= 0) out.push(a);
    if ((da > 0 && db < 0) || (da < 0 && db > 0)) {
      const f = da / (da - db);
      out.push(a.map((v, k) => v + (b[k] - v) * f));
    }
  }
  return out;
}

function geometry(position: number[], normal: number[], uv: number[], uv1?: number[]) {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  if (uv1) g.setAttribute('uv1', new BufferAttribute(new Float32Array(uv1), 2));
  return g;
}

/** The points of a shape that stick out furthest, looking all round it. */
export function cornersOf(list: ArrayLike<number>[], directions = 42): Float32Array {
  const out: number[] = [];
  const seen = new Set<string>();
  for (let k = 0; k < directions; k++) {
    const y = 1 - (2 * (k + 0.5)) / directions;
    const r = Math.sqrt(1 - y * y);
    const x = Math.cos(k * 2.399963) * r;
    const z = Math.sin(k * 2.399963) * r;
    let best = -Infinity;
    let at: [number, number, number] = [0, 0, 0];
    list.forEach((p) => {
      for (let i = 0; i < p.length; i += 3) {
        const d = p[i] * x + p[i + 1] * y + p[i + 2] * z;
        if (d > best) {
          best = d;
          at = [p[i], p[i + 1], p[i + 2]];
        }
      }
    });
    const key = at.map((v) => v.toFixed(3)).join();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(...at);
    }
  }
  return new Float32Array(out);
}

/** The largest mesh of a fruit is its body; a leaf or a stalk is left whole. */
export function bodyOf(fruit: Object3D): { body: Mesh; rest: Mesh[] } {
  const all: Mesh[] = [];
  fruit.updateMatrixWorld(true);
  fruit.traverse((o) => {
    if (o instanceof Mesh) all.push(o);
  });
  all.sort((a, b) => b.geometry.getAttribute('position').count - a.geometry.getAttribute('position').count);
  return { body: all[0], rest: all.slice(1) };
}

/** `fruit` as prepareFruit() gives it, not turned; `yaw` is how far it has been turned round its axis before the knife falls. */
export function cutFruit(fruit: Object3D, yaw: number): Wedge[] {
  const { body } = bodyOf(fruit);
  const src = body.geometry.clone().applyMatrix4(body.matrixWorld).rotateY(yaw);
  const pos = src.getAttribute('position');
  const nor = src.getAttribute('normal');
  const uv = src.getAttribute('uv');
  const uv1 = src.getAttribute('uv1');
  const index = src.getIndex();
  const count = index ? index.count : pos.count;
  const vertex = (i: number) => [pos.getX(i), pos.getY(i), pos.getZ(i), nor.getX(i), nor.getY(i), nor.getZ(i), uv.getX(i), uv.getY(i), ...(uv1 ? [uv1.getX(i), uv1.getY(i)] : [])];

  return SECTORS.map((s) => {
    // the planes that bound it, each with its normal pointing into the wedge
    const planes: Array<[number, number, number]> = [
      [-Math.sin(s.from), 0, Math.cos(s.from)],
      [Math.sin(s.to), 0, -Math.cos(s.to)],
    ];
    if (s.half) planes.push([0, s.half, 0]);
    const skin: number[][] = [[], [], [], []];
    const flesh: number[][] = [[], [], []];
    for (let t = 0; t < count; t += 3) {
      const ids = [0, 1, 2].map((k) => (index ? index.getX(t + k) : t + k));
      const out = planes.some(([x, y, z]) => ids.every((i) => pos.getX(i) * x + pos.getY(i) * y + pos.getZ(i) * z < 0));
      if (out) continue;
      let poly = ids.map(vertex);
      let cut = false;
      for (const [x, y, z] of planes) {
        if (ids.every((i) => pos.getX(i) * x + pos.getY(i) * y + pos.getZ(i) * z >= 0)) continue;
        poly = clip(poly, x, y, z);
        cut = true;
      }
      if (poly.length < 3) continue;
      for (let k = 1; k < poly.length - 1; k++)
        for (const v of [poly[0], poly[k], poly[k + 1]]) {
          skin[0].push(v[0], v[1], v[2]);
          skin[1].push(v[3], v[4], v[5]);
          skin[2].push(v[6], v[7]);
          if (uv1) skin[3].push(v[8], v[9]);
        }
      if (!cut) continue;
      // an edge that lies in a plane is the rim of the cut face there: a sliver of flesh from it to the middle of the fruit
      for (const [x, y, z] of planes)
        for (let k = 0; k < poly.length; k++) {
          const a = poly[k];
          const b = poly[(k + 1) % poly.length];
          if (Math.abs(a[0] * x + a[1] * y + a[2] * z) > EPS || Math.abs(b[0] * x + b[1] * y + b[2] * z) > EPS) continue;
          for (const v of [[0, 0, 0], b, a]) {
            flesh[0].push(v[0], v[1], v[2]);
            flesh[1].push(-x, -y, -z);
            // the photograph of the slice is laid out from its middle to its rim, however far off the rim is
            const mid = (s.from + s.to) / 2;
            const [p, q] = y ? [v[0] * Math.cos(mid) + v[2] * Math.sin(mid), v[2] * Math.cos(mid) - v[0] * Math.sin(mid)] : [Math.hypot(v[0], v[2]), v[1]];
            const d = Math.hypot(p, q) || 1;
            const rim = v === a || v === b ? 0.497 : 0;
            flesh[2].push(0.5 + (p / d) * rim, 0.5 + (q / d) * rim);
          }
        }
    }
    // the middle of mass of the closed solid, from the tetrahedra its faces make with the origin
    const middle = new Vector3();
    let volume = 0;
    for (const p of [skin[0], flesh[0]])
      for (let i = 0; i < p.length; i += 9) {
        const [ax, ay, az, bx, by, bz, cx, cy, cz] = p.slice(i, i + 9);
        const v = ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
        volume += v;
        middle.x += (v * (ax + bx + cx)) / 4;
        middle.y += (v * (ay + by + cy)) / 4;
        middle.z += (v * (az + bz + cz)) / 4;
      }
    middle.divideScalar(volume || 1);
    const s0 = geometry(skin[0], skin[1], skin[2], uv1 && skin[3]).translate(-middle.x, -middle.y, -middle.z);
    const f0 = geometry(flesh[0], flesh[1], flesh[2]).translate(-middle.x, -middle.y, -middle.z);
    return {
      skin: s0,
      flesh: f0,
      middle,
      corners: cornersOf([s0.getAttribute('position').array, f0.getAttribute('position').array]),
    };
  });
}

