import * as CANNON from 'cannon-es';
import { Vector3, type Quaternion } from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import { leafFall } from './leafFall';
import { BAKE_POS, BAKE_TURN } from './wedgeFormat';

// The rigid-body simulations of the film: the burst of the fruit on the board, and its pieces and the ice falling into the jug.
// A development tool: they take seconds to run, so their results are recorded into public/models/juice/{wedges,jug}-<fruit>.bin
// and the site only plays those back (see JuiceScene, __bakeWedges).

const STEP = 1 / 120;
const KEEP = 2; // every second step is recorded: 60 a second
const SETTLE = 2.4; // seconds after the burst, by when every wedge lies still

const chance = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** A solid with flat faces from points on its surface: only those that stick out furthest, which keeps its shape and the sums short. */
function solid(pts: Float32Array, size: number) {
  const all: Vector3[] = [];
  for (let k = 0; k < pts.length; k += 3) all.push(new Vector3(pts[k] * size, pts[k + 1] * size, pts[k + 2] * size));
  const DIRECTIONS = 42;
  const v = new Set<Vector3>();
  const dir = new Vector3();
  for (let k = 0; k < DIRECTIONS; k++) {
    const y = 1 - (2 * (k + 0.5)) / DIRECTIONS;
    const r = Math.sqrt(1 - y * y);
    dir.set(Math.cos(k * 2.399963) * r, y, Math.sin(k * 2.399963) * r);
    v.add(all.reduce((best, q) => (q.dot(dir) > best.dot(dir) ? q : best), all[0]));
  }
  const pos = new ConvexGeometry([...v]).getAttribute('position');
  const vertices: CANNON.Vec3[] = [];
  const index = new Map<string, number>();
  const at = (n: number) => {
    const key = `${pos.getX(n).toFixed(4)},${pos.getY(n).toFixed(4)},${pos.getZ(n).toFixed(4)}`;
    let i = index.get(key);
    if (i === undefined) {
      i = vertices.length;
      index.set(key, i);
      vertices.push(new CANNON.Vec3(pos.getX(n), pos.getY(n), pos.getZ(n)));
    }
    return i;
  };
  const faces: number[][] = [];
  for (let n = 0; n < pos.count; n += 3) faces.push([at(n), at(n + 1), at(n + 2)]);
  return new CANNON.ConvexPolyhedron({ vertices, faces });
}

function newWorld(gravity: number) {
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -gravity, 0) });
  const solver = world.solver as CANNON.GSSolver;
  solver.iterations = 24;
  solver.tolerance = 1e-5;
  world.defaultContactMaterial.contactEquationRelaxation = 4;
  return world;
}

const contact = (world: CANNON.World, a: CANNON.Material, b: CANNON.Material, friction: number, restitution: number) =>
  world.addContactMaterial(new CANNON.ContactMaterial(a, b, { friction, restitution, contactEquationRelaxation: 4 }));

/** Plays a world and writes down where its bodies are, sixty times a second. */
function record(world: CANNON.World, bodies: CANNON.Body[], length: number, before: (time: number) => void = () => undefined) {
  const steps = Math.floor(length / STEP / KEEP);
  const out = new Int16Array(bodies.length * steps * 7);
  for (let k = 0; k < steps * KEEP; k++) {
    before(k * STEP);
    world.step(STEP);
    if (k % KEEP !== KEEP - 1) continue;
    bodies.forEach((b, i) => {
      const at = (i * steps + (k - KEEP + 1) / KEEP) * 7;
      [b.position.x, b.position.y, b.position.z].forEach((x, c) => (out[at + c] = Math.round(x * BAKE_POS)));
      [b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w].forEach((x, c) => (out[at + 3 + c] = Math.round(x * BAKE_TURN)));
    });
  }
  return out;
}

interface Burst {
  /** The wedges as they sit in the whole fruit: their outlines round their own middles, and where those middles are. */
  wedges: Array<{ corners: Float32Array; middle: Vector3 }>;
  /** A leaf, if the fruit has one: it sails down by itself (see leafFall). */
  leaf: { corners: Float32Array; middle: Vector3 } | null;
  size: number;
  /** How the fruit is turned as it lands, and where its middle is then. */
  turn: Quaternion;
  originY: number;
  /** The counter's height; the board lies on it. */
  floor: number;
}

/**
 * The fruit comes down whole and breaks along its wedges. They start exactly where they were in it; the blow drives them apart and
 * tips each one outwards over its own back, so they fall open like a flower, rock on their skins and come to rest.
 */
function burst({ wedges, size, turn, originY, floor }: Burst, seed: number): Int16Array {
  const rnd = (i: number, k: number) => chance(i + seed * 31, k);
  const world = newWorld(15);
  const wedge = new CANNON.Material('wedge');
  const wood = new CANNON.Material('board');
  contact(world, wedge, wood, 0.42, 0.2);
  contact(world, wedge, wedge, 0.12, 0.05);
  const half = new CANNON.Vec3(3.2, 0.17, 2.13);
  const board = new CANNON.Body({ type: CANNON.Body.STATIC, mass: 0, material: wood, shape: new CANNON.Box(half) });
  board.position.set(0, floor + half.y, 0);
  world.addBody(board);
  const ground = new CANNON.Body({ type: CANNON.Body.STATIC, mass: 0, material: wood, shape: new CANNON.Plane() });
  ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  ground.position.set(0, floor, 0);
  world.addBody(ground);

  const at = new Vector3();
  const bodies = wedges.map((w, i) => {
    // a hair smaller than it is drawn, so that neighbours do not start inside one another
    const b = new CANNON.Body({ mass: 0.6, material: wedge, linearDamping: 0.03, angularDamping: 0.12, shape: solid(w.corners, size * 0.975) });
    at.copy(w.middle).multiplyScalar(size).applyQuaternion(turn);
    b.position.set(at.x, originY + at.y, at.z);
    b.quaternion.set(turn.x, turn.y, turn.z, turn.w);
    const a = Math.atan2(at.z, at.x);
    const speed = 2.5 * (0.75 + 0.55 * rnd(i, 1));
    const top = at.y > size * 0.12 ? 1 : 0;
    b.velocity.set(Math.cos(a) * speed * 1.12, (0.7 + 1.5 * top) * (0.7 + 0.6 * rnd(i, 5)), Math.sin(a) * speed * 0.46);
    const roll = 2.6 + 2.6 * rnd(i, 6) + top * 1.2;
    b.angularVelocity.set(Math.sin(a) * roll, (rnd(i, 7) - 0.5) * 2.4, -Math.cos(a) * roll);
    world.addBody(b);
    return b;
  });
  // at the very end what is left of any movement is taken out, so nothing trembles while it waits to be picked up
  return record(world, bodies, SETTLE, (t) => {
    const calm = t < 1.1 ? 0 : (t - 1.1) * 1.3;
    bodies.forEach((b) => {
      const v = b.velocity.length();
      if (t < 0.4 && v > 4.6) b.velocity.scale(4.6 / v, b.velocity);
      b.linearDamping = 0.03 + Math.min(0.9, calm);
      b.angularDamping = 0.12 + Math.min(0.84, calm);
    });
  });
}

/** The first throw in which every piece stays on the board, and none is flung up again once they have all come down. */
export function bakeWedges(blow: Burst): Int16Array {
  let best: { frames: Int16Array; off: number } | null = null;
  for (let seed = 0; seed < 24; seed++) {
    const frames = burst(blow, seed);
    const count = blow.wedges.length;
    const steps = frames.length / 7 / count;
    let off = 0;
    for (let i = 0; i < count; i++) {
      const at = (i * steps + steps - 1) * 7;
      for (let s = 48; s < steps; s++) off = Math.max(off, ((frames[(i * steps + s) * 7 + 1] - frames[(i * steps + s - 3) * 7 + 1]) / BAKE_POS) * 20 - 1.2);
      // off the board is worse than any hop
      off = Math.max(off, (Math.abs(frames[at] / BAKE_POS) - 2.7) * 20, (Math.abs(frames[at + 2] / BAKE_POS) - 1.55) * 20);
    }
    if (!best || off < best.off) best = { frames, off };
    if (off <= 0) break;
  }
  const { frames } = best as { frames: Int16Array };
  return blow.leaf ? withLeaf(frames, blow, blow.leaf) : frames;
}

/** The leaf comes down on the emptiest part of the board, best of all in front of the wedges. */
function withLeaf(frames: Int16Array, { wedges, size, turn, originY, floor }: Burst, leaf: NonNullable<Burst['leaf']>): Int16Array {
  const steps = frames.length / 7 / wedges.length;
  const rest = wedges.map((_, i) => [frames[(i * steps + steps - 1) * 7] / BAKE_POS, frames[(i * steps + steps - 1) * 7 + 2] / BAKE_POS]);
  let to = { x: 0, z: 1.3 };
  let most = -Infinity;
  for (let x = -2.1; x <= 2.1; x += 0.15)
    for (let z = -1.2; z <= 1.5; z += 0.15) {
      const free = Math.min(...rest.map(([a, b]) => Math.hypot(a - x, b - z)));
      const good = Math.min(free, 1.15) - 0.13 * Math.abs(x) + 0.22 * z;
      if (good > most) {
        most = good;
        to = { x, z };
      }
    }
  const way = leafFall(leaf, { size, turn, originY, top: floor + 0.34, to, seconds: steps / 60 });
  const out = new Int16Array(frames.length + steps * 7);
  out.set(frames);
  way.forEach((f, k) => f.forEach((v, c) => (out[frames.length + k * 7 + c] = Math.round(v * (c < 3 ? BAKE_POS : BAKE_TURN)))));
  return out;
}

export interface Dropped {
  hull: Float32Array;
  size: number;
  /** When it is let go over the jug, and from where: the middle of the jug's floor is the origin. */
  from: number;
  at: number[];
  turn: number[];
  speed: number[];
  spin: number[];
}

/** The jug: its inside is round and widens from `low` to `high`. */
export function bakeJug(pieces: Dropped[], jug: { length: number; height: number; low: number; high: number }): Int16Array {
  const world = newWorld(15);
  const flesh = new CANNON.Material('flesh');
  const ice = new CANNON.Material('ice');
  const glass = new CANNON.Material('glass');
  contact(world, flesh, glass, 0.04, 0.15);
  contact(world, flesh, flesh, 0.08, 0.08);
  contact(world, ice, glass, 0.03, 0.42);
  contact(world, ice, flesh, 0.1, 0.12);
  contact(world, ice, ice, 0.03, 0.4);
  const floor = new CANNON.Body({ type: CANNON.Body.STATIC, mass: 0, material: glass, shape: new CANNON.Plane() });
  floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(floor);
  // the hub of the blades stands in the middle
  const hub = new CANNON.Body({ type: CANNON.Body.STATIC, mass: 0, material: glass, shape: new CANNON.Sphere(0.1) });
  hub.position.set(0, 0.06, 0);
  world.addBody(hub);
  // sixteen flat walls, leaning outwards, each a plane that faces the middle
  const lean = Math.atan2(jug.high - jug.low, jug.height);
  const N = 16;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const n = new Vector3(Math.cos(a), 0, Math.sin(a));
    const wall = new CANNON.Body({ type: CANNON.Body.STATIC, mass: 0, material: glass, shape: new CANNON.Plane() });
    const face = new CANNON.Vec3(-n.x * Math.cos(lean), Math.sin(lean), -n.z * Math.cos(lean));
    wall.quaternion.setFromVectors(new CANNON.Vec3(0, 0, 1), face);
    wall.position.set(Math.cos(a) * jug.low, 0, Math.sin(a) * jug.low);
    world.addBody(wall);
  }
  const waiting = new Set<number>();
  const bodies = pieces.map((p, i) => {
    const frozen = p.speed[1] === -1;
    const b = new CANNON.Body({ mass: frozen ? 0.25 : 0.5, material: frozen ? ice : flesh, linearDamping: 0.04, angularDamping: 0.25, shape: solid(p.hull, p.size) });
    b.position.set(p.at[0], p.at[1], p.at[2]);
    b.quaternion.set(p.turn[0], p.turn[1], p.turn[2], p.turn[3]);
    waiting.add(i);
    return b;
  });
  return record(world, bodies, jug.length, (t) => {
    waiting.forEach((i) => {
      const p = pieces[i];
      if (t < p.from) return;
      waiting.delete(i);
      bodies[i].velocity.set(p.speed[0], p.speed[1], p.speed[2]);
      bodies[i].angularVelocity.set(p.spin[0], p.spin[1], p.spin[2]);
      world.addBody(bodies[i]);
    });
  });
}
