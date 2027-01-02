import { useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  BufferGeometry,
  Euler,
  FileLoader,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Quaternion,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector3,
  type Material,
  type Object3D,
} from 'three';
import { asset } from '@/data/projects';
import type { FruitId } from '@/theme/fruits';
import type { FruitExport } from './FruitScene';
import { bodyOf, cornersOf, cutFruit, SECTORS, type Wedge } from './cut';
import { BOARD_TOP, EDGE, FALL_H, FLOOR, JUG_FLOOR, JUG_H, JUG_R0, JUG_R1, jugRadius, LAND, S_B, T_BLEND0, T_BLEND1, T_HIT, T_PAN_B, X_B, easeInOut, easeOut, rnd, seg, sstep } from './film';
import { modelUrl, prepareFruit } from './fruits/build';
import { makeShadowTexture } from './shadow';
import { BAKE_POS, BAKE_TURN } from './wedgeFormat';

// The visitor's own fruit falls, breaks into wedges on the board, and the wedges go into the blender. The wedges are cut from the
// fruit that fell, so they wear its skin and its stickers. How they fall was worked out once by a real physics engine (wedgeSim.ts)
// and is only played back here: where each one is and how it is turned, sixty times a second, as 16-bit numbers.

const wedgesUrl = (fruit: FruitId) => asset(`models/juice/wedges-${fruit}.bin`);
const jugUrl = (fruit: FruitId) => asset(`models/juice/jug-${fruit}.bin`);
const fleshUrl = (fruit: FruitId) => asset(`models/juice/cut-${fruit}.webp`);
const asBytes = (l: FileLoader) => void l.setResponseType('arraybuffer');

export function preloadWedges(fruit: FruitId) {
  useLoader.preload(FileLoader, wedgesUrl(fruit), asBytes);
  useLoader.preload(FileLoader, jugUrl(fruit), asBytes);
  useLoader.preload(TextureLoader, fleshUrl(fruit));
}
export function forgetWedges(fruit: FruitId) {
  useLoader.clear(FileLoader, wedgesUrl(fruit));
  useLoader.clear(FileLoader, jugUrl(fruit));
  useLoader.clear(TextureLoader, fleshUrl(fruit));
}

// ───────────────────────────── the cut fruit ─────────────────────────────
/** How the fruit is turned as it lands: nearly upright. */
const LAND_TURN = new Quaternion().setFromEuler(new Euler(0.1, 0, -0.08));
/** It may land turned round its axis in steps of this. The kiwi is not round, so it has only two ways. */
const YAW_STEP: Record<FruitId, number> = { orange: Math.PI / 6, watermelon: Math.PI / 6, kiwi: Math.PI };
const UP = new Vector3(0, 1, 0);

export interface CutFruit {
  wedges: Wedge[];
  /** A leaf that comes off whole: its own middle, its geometry round it. */
  leaf: { geometry: BufferGeometry; material: Material; middle: Vector3; corners: Float32Array } | null;
  skin: Material;
  /** How the whole fruit is turned round its axis, and all in all, when it lands. */
  yaw: number;
  turn: Quaternion;
  /** The lowest point of the fruit under its middle as it lands. */
  low: number;
}

const cuts = new WeakMap<object, Map<number, CutFruit>>();

function cut(scene: Group, fruit: FruitId, yaw: number): CutFruit {
  const known = cuts.get(scene) ?? new Map<number, CutFruit>();
  cuts.set(scene, known);
  const had = known.get(yaw);
  if (had) return had;
  const model = prepareFruit(scene);
  const { body, rest } = bodyOf(model);
  const wedges = cutFruit(model, yaw);
  let leaf: CutFruit['leaf'] = null;
  // only the orange comes with one
  if (fruit === 'orange' && rest[0]) {
    const geometry = rest[0].geometry.clone().applyMatrix4(rest[0].matrixWorld).rotateY(yaw);
    geometry.computeBoundingBox();
    const middle = geometry.boundingBox?.getCenter(new Vector3()) ?? new Vector3();
    geometry.translate(-middle.x, -middle.y, -middle.z);
    leaf = { geometry, material: rest[0].material as Material, middle, corners: cornersOf([geometry.getAttribute('position').array], 20) };
  }
  let low = 0;
  const p = new Vector3();
  wedges.forEach((w) => {
    for (let k = 0; k < w.corners.length; k += 3) low = Math.min(low, p.fromArray(w.corners, k).add(w.middle).applyQuaternion(LAND_TURN).y);
  });
  const made = { wedges, leaf, skin: body.material as Material, yaw, turn: new Quaternion().setFromAxisAngle(UP, yaw).premultiply(LAND_TURN), low };
  known.set(yaw, made);
  return made;
}

// Nothing that is let go falls quite straight. It begins to turn, ever so slightly, goes on turning at the same pace, as things in the air do, and lands
// a little aslant, each time another way. The wedges were worked out for an upright landing: they fall open from the slant and lose it as they do.
const SLANT = 0.3; // radians by the time it lands
const RIGHTS = 0.24; // seconds in which the slant is gone
const slants = new WeakMap<FruitExport, Quaternion>();
function slantOf(data: FruitExport): Quaternion {
  let q = slants.get(data);
  if (!q) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const axis = new Vector3((Math.random() - 0.5) * 1.1, (Math.random() - 0.5) * 0.9, side).normalize();
    q = new Quaternion().setFromAxisAngle(axis, SLANT * (0.75 + 0.5 * Math.random()));
    slants.set(data, q);
  }
  return q;
}
/** How much of the slant there is when the fall has come `k` of its way: it starts to turn unseen, and then turns evenly. */
const TURNS_BY = 0.35;
const slantAt = (k: number) => (k < TURNS_BY ? (k * k) / (2 * TURNS_BY) : k - TURNS_BY / 2) / (1 - TURNS_BY / 2);

const slantLeft = new Quaternion();
const NONE = new Quaternion();
/** Puts a piece that has just broken off where it is, given that the fruit landed aslant (see onBoard for the rest). */
export function landAslant(data: FruitExport, c: CutFruit, t: number, at: Vector3, turn: Quaternion) {
  const left = 1 - easeOut(seg(t, T_HIT, T_HIT + RIGHTS));
  if (left <= 0) return;
  slantLeft.copy(NONE).slerp(slantOf(data), left);
  // round the middle of the fruit as it lands
  const y = BOARD_TOP - c.low * LAND;
  at.y -= y;
  at.applyQuaternion(slantLeft);
  at.y += y;
  turn.premultiply(slantLeft);
}

/** The fruit, cut the way it will land: turned as little as may be from how the visitor left it. */
export function useCut(fruit: FruitId, data: FruitExport): CutFruit {
  const gltf = useLoader(GLTFLoader, modelUrl(fruit));
  return useMemo(() => {
    const q = LAND_TURN.clone().invert().multiply(data.quaternion);
    const step = YAW_STEP[fruit];
    const yaw = Math.round((2 * Math.atan2(q.y, q.w)) / step) * step;
    return cut(gltf.scene, fruit, Math.atan2(Math.sin(yaw), Math.cos(yaw)));
  }, [data, fruit, gltf]);
}

// ───────────────────────────── when each piece goes, and how ─────────────────────────────
interface Piece {
  ice: boolean;
  /** when it leaves the board and flies, or is dropped in */
  t0: number;
  /** its recorded life on the board: x y z qx qy qz qw for every step */
  frames: Float32Array | null;
  exitPos: Vector3;
  exitQ: Quaternion;
  /** where over the jug it is let go, from the middle */
  ox: number;
  oz: number;
  spin: [number, number, number];
  ang: number;
}

const WEDGES = SECTORS.length;
const FLY = 0.85;
const ARC = 0.6; // how high over the straight line it is thrown
const IN_JUG = 0.74; // what is thrown in is a little smaller than it was on the board, so that it all has room in the jug
const MOUTH_Y = FLOOR + 22.7 * S_B + 0.62;
const STEP = 1 / 60; // of the recorded fall
const ICE = 6;
const ICE_FROM = MOUTH_Y + 1.5;
const ICE_SIZE = 0.24;
const FLY_GAP = 0.24; // the wedges go over to the blender one at a time, this far apart

const qa = new Quaternion();
const qb = new Quaternion();
const eu = new Euler();
const vp = new Vector3();

function readBoard(buffer: ArrayBuffer): Float32Array[] {
  const raw = new Int16Array(buffer);
  const steps = Math.round((2.4 / STEP));
  const pieces = raw.length / 7 / steps;
  return Array.from({ length: pieces }, (_, i) => {
    const frames = new Float32Array(steps * 7);
    for (let k = 0; k < frames.length; k++) frames[k] = raw[i * steps * 7 + k] / (k % 7 < 3 ? BAKE_POS : BAKE_TURN);
    return frames;
  });
}

/** Where a piece on the board is at a moment of the film. */
const leafOff = new Vector3();
export function onBoard(frames: Float32Array, t: number, at: Vector3, turn: Quaternion) {
  const n = frames.length / 7;
  const k = MathUtils.clamp((t - T_HIT) / STEP, 0, n - 1);
  const a = Math.floor(k) * 7;
  const b = Math.min(n - 1, Math.floor(k) + 1) * 7;
  const f = k - Math.floor(k);
  at.set(MathUtils.lerp(frames[a], frames[b], f), MathUtils.lerp(frames[a + 1], frames[b + 1], f), MathUtils.lerp(frames[a + 2], frames[b + 2], f));
  qb.set(frames[b + 3], frames[b + 4], frames[b + 5], frames[b + 6]).normalize();
  turn.set(frames[a + 3], frames[a + 4], frames[a + 5], frames[a + 6]).normalize().slerp(qb, f);
}

/** Who goes when: the wedges as they lay on the board, the one nearest the blender first, and the ice among them. */
function planPieces(boards: Float32Array[]): Piece[] {
  const wedges = boards.slice(0, WEDGES).map((frames, i) => {
    const end = frames.length - 7;
    return {
      ice: false,
      t0: 0,
      frames,
      exitPos: new Vector3().fromArray(frames, end),
      exitQ: new Quaternion().fromArray(frames, end + 3).normalize(),
      ox: (rnd(i, 11) - 0.5) * 0.3,
      oz: (rnd(i, 12) - 0.5) * 0.3,
      spin: [(rnd(i, 3) - 0.5) * 5, (rnd(i, 4) - 0.5) * 5, -2 - rnd(i, 5) * 2.5] as Piece['spin'],
      ang: i * 2.399963,
    };
  });
  [...wedges].sort((a, b) => b.exitPos.x - a.exitPos.x).forEach((w, k) => {
    w.t0 = T_PAN_B + 0.35 + k * FLY_GAP;
    onBoard(w.frames, w.t0, w.exitPos, w.exitQ);
  });
  const ice = Array.from({ length: ICE }, (_, k) => ({
    ice: true,
    t0: T_PAN_B + 0.8 + k * 0.31,
    frames: null,
    exitPos: new Vector3(EDGE, BOARD_TOP, 0),
    exitQ: new Quaternion().setFromEuler(new Euler(k * 0.9, k * 1.7, k * 0.4)),
    ox: (rnd(k, 13) - 0.5) * 0.44,
    oz: (rnd(k, 14) - 0.5) * 0.4,
    spin: [(rnd(k, 15) - 0.5) * 8, (rnd(k, 16) - 0.5) * 8, (rnd(k, 17) - 0.5) * 8] as Piece['spin'],
    ang: (WEDGES + k) * 2.399963,
  }));
  return [...wedges, ...ice];
}

/** When a piece is over the open jug: from then on it is the jug's. It falls, knocks against the glass and the others, and settles. */
const overJug = (it: Piece) => it.t0 + (it.ice ? 0 : FLY);
/** How a piece is turned a while after leaving the board: it goes on turning the way it was. */
const turnedAfter = (it: Piece, after: number, to: Quaternion) => to.setFromEuler(eu.set(after * it.spin[0], after * it.spin[1], after * it.spin[2])).multiply(it.exitQ);

function readJug(buffer: ArrayBuffer, pieces: number) {
  const raw = new Int16Array(buffer);
  const steps = raw.length / 7 / pieces;
  return (i: number, t: number, at: Vector3, turn: Quaternion) => {
    const k = MathUtils.clamp((t - T_PAN_B) / STEP, 0, steps - 1);
    const a = (i * steps + Math.floor(k)) * 7;
    const b = (i * steps + Math.min(steps - 1, Math.floor(k) + 1)) * 7;
    const f = k - Math.floor(k);
    at.set(MathUtils.lerp(raw[a], raw[b], f), MathUtils.lerp(raw[a + 1], raw[b + 1], f), MathUtils.lerp(raw[a + 2], raw[b + 2], f)).divideScalar(BAKE_POS);
    qb.set(raw[b + 3], raw[b + 4], raw[b + 5], raw[b + 6]).normalize();
    turn.set(raw[a + 3], raw[a + 4], raw[a + 5], raw[a + 6]).normalize().slerp(qb, f);
  };
}

export function useBoards(fruit: FruitId): Float32Array[] {
  const fall = useLoader(FileLoader, wedgesUrl(fruit), asBytes);
  return useMemo(() => readBoard(fall as ArrayBuffer), [fall]);
}

// ───────────────────────────── the fruit in one piece ─────────────────────────────
/** Which wedge a sticker is on: the one its middle lies in. */
export function wedgeUnder(p: Vector3): number {
  const a = (Math.atan2(p.z, p.x) + Math.PI * 2) % (Math.PI * 2);
  const k = SECTORS.findIndex((s) => ((a >= s.from && a < s.to) || (a + Math.PI * 2 >= s.from && a + Math.PI * 2 < s.to)) && (!s.half || s.half * p.y >= 0));
  return Math.max(0, k);
}

/** From the page to the board: it falls freely, turning a little as it goes and growing a little smaller, and is gone the moment it breaks. */
export function FallingFruit({ fruit, data, cut: c, tRef, decalMat, originRef }: { fruit: FruitId; data: FruitExport; cut: CutFruit; tRef: MutableRefObject<number>; decalMat: (d: FruitExport['decals'][number]) => Material; originRef: { originY: number } }) {
  const gltf = useLoader(GLTFLoader, modelUrl(fruit));
  const holder = useRef<Group>(null);
  const { turn, low } = useMemo(() => {
    const g = new Group();
    g.add(prepareFruit(gltf.scene));
    data.decals.forEach((d) => {
      const m = new Mesh(d.geometry, decalMat(d));
      m.renderOrder = d.order;
      g.add(m);
    });
    g.quaternion.copy(data.quaternion);
    // the lowest point as the visitor left it
    let y = 0;
    const p = new Vector3();
    const back = new Quaternion().setFromAxisAngle(UP, -c.yaw).premultiply(data.quaternion);
    c.wedges.forEach((w) => {
      for (let k = 0; k < w.corners.length; k += 3) y = Math.min(y, p.fromArray(w.corners, k).add(w.middle).applyQuaternion(back).y);
    });
    originRef.originY = BOARD_TOP - y;
    return { turn: g, low: y };
  }, [c, data, decalMat, gltf, originRef]);
  useFrame(() => {
    const t = tRef.current;
    const g = holder.current;
    if (!g) return;
    g.visible = t < T_HIT;
    if (!g.visible) return;
    const k = t / T_HIT;
    // exactly the page's picture to begin with: no turn, no change of size, and no visible start of either
    const u = seg(k, 0.06, 1);
    const eased = u * u * u * (u * (u * 6 - 15) + 10);
    const sc = MathUtils.lerp(1, LAND, eased);
    g.scale.setScalar(sc);
    g.position.y = BOARD_TOP + FALL_H * (1 - k * k) - MathUtils.lerp(low, c.low, eased) * sc;
    turn.quaternion.copy(data.quaternion).slerp(c.turn, eased).premultiply(slantLeft.copy(NONE).slerp(slantOf(data), slantAt(k)));
  });
  return (
    <group ref={holder}>
      <primitive object={turn} />
    </group>
  );
}

// ───────────────────────────── the pieces ─────────────────────────────
interface Outline {
  /** the corners, three numbers each */
  corners: Float32Array;
}

/** Nothing goes through the glass: whatever part of a piece would, the whole piece is moved in by as much. */
function keepInJug(g: Group, { corners }: Outline, size: number) {
  for (let round = 0; round < 3; round++) {
    let px = 0;
    let pz = 0;
    let most = 0;
    let low = Infinity;
    for (let k = 0; k < corners.length; k += 3) {
      vp.fromArray(corners, k).multiplyScalar(size).applyQuaternion(g.quaternion).add(g.position);
      const x = vp.x - X_B;
      const above = vp.y - JUG_FLOOR;
      low = Math.min(low, above);
      if (above > JUG_H) continue;
      const r = Math.hypot(x, vp.z);
      const over = r - (jugRadius(Math.max(0, above)) - 0.02);
      if (over > most) {
        most = over;
        px = x / r;
        pz = vp.z / r;
      }
    }
    if (low < 0) g.position.y -= low;
    if (most <= 0) return;
    g.position.x -= px * most;
    g.position.z -= pz * most;
  }
}

export function Pieces({ fruit, data, cut: c, tRef, iceMaterial, children }: { fruit: FruitId; data: FruitExport; cut: CutFruit; tRef: MutableRefObject<number>; iceMaterial: (from: MeshStandardMaterial) => Material; children?: (wedge: number) => React.ReactNode }) {
  const iceGltf = useLoader(GLTFLoader, asset('models/juice/ice.glb'));
  const jug = useLoader(FileLoader, jugUrl(fruit), asBytes);
  const flesh = useLoader(TextureLoader, fleshUrl(fruit)) as Texture;
  const boards = useBoards(fruit);
  const refs = useRef<Array<Group | null>>([]);
  const leaf = useRef<Mesh>(null);
  const items = useMemo(() => planPieces(boards), [boards]);
  const inJug = useMemo(() => readJug(jug as ArrayBuffer, items.length), [jug, items.length]);

  // wet flesh: its own picture is its relief too, under a thin film of juice
  const fleshMat = useMemo(() => {
    flesh.colorSpace = SRGBColorSpace;
    flesh.anisotropy = 8;
    return new MeshPhysicalMaterial({ map: flesh, bumpMap: flesh, bumpScale: 2.2, roughness: 0.52, specularIntensity: 0.55, envMapIntensity: 0.75, emissiveMap: flesh, emissive: '#ffffff', emissiveIntensity: 0.06 });
  }, [flesh]);
  const ice = useMemo(() => {
    let found: Mesh | null = null;
    iceGltf.scene.traverse((o) => {
      if (o instanceof Mesh && !found) found = o;
    });
    const m = (found as unknown as Mesh).clone();
    m.updateMatrix();
    m.material = iceMaterial(m.material as MeshStandardMaterial);
    return { mesh: m, corners: cornersOf([m.geometry.clone().applyMatrix4(m.matrix).getAttribute('position').array], 16) };
  }, [iceGltf, iceMaterial]);
  const outline = (i: number): Outline => (i < WEDGES ? c.wedges[i] : ice);

  // Every wedge, and the leaf after them, has a shadow of its own on the board: an oval that follows its outline as it tumbles, wide and faint while it is
  // in the air, tight and dark once it lies down.
  const shadows = useRef<Array<Mesh | null>>([]);
  const shadowMats = useMemo(() => {
    const map = makeShadowTexture();
    return Array.from({ length: WEDGES + 1 }, () => new MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  }, []);
  const castShadow = (i: number, g: Object3D, size: number, pts: Float32Array) => {
    const m = shadows.current[i];
    if (!m) return;
    let low = Infinity;
    let mx = 0;
    let mz = 0;
    let xx = 0;
    let zz = 0;
    let xz = 0;
    for (let k = 0; k < pts.length; k += 3) {
      vp.fromArray(pts, k).multiplyScalar(size).applyQuaternion(g.quaternion);
      low = Math.min(low, vp.y);
      mx += vp.x;
      mz += vp.z;
      xx += vp.x * vp.x;
      zz += vp.z * vp.z;
      xz += vp.x * vp.z;
    }
    const n = pts.length / 3;
    mx /= n;
    mz /= n;
    xx = xx / n - mx * mx;
    zz = zz / n - mz * mz;
    xz = xz / n - mx * mz;
    const mean = (xx + zz) / 2;
    const off = Math.hypot((xx - zz) / 2, xz);
    const x = g.position.x + mx;
    const z = g.position.z + mz;
    const ground = Math.abs(x) < EDGE + 0.05 && Math.abs(z) < 2.1 ? BOARD_TOP : FLOOR;
    const high = Math.max(0, g.position.y + low - ground);
    const soft = 1 + high * 0.7;
    m.visible = true;
    // the lamp hangs a little in front, so the shadow slips back as the wedge rises
    m.position.set(x - high * 0.08, ground + 0.006 + i * 0.0004, z - high * 0.2 + 0.02);
    m.rotation.set(-Math.PI / 2, 0, -0.5 * Math.atan2(2 * xz, xx - zz));
    m.scale.set(Math.sqrt(mean + off) * 4.4 * soft, Math.sqrt(Math.max(0.002, mean - off)) * 4.4 * soft, 1);
    shadowMats[i].opacity = 0.95 / (1 + high * high * 5 + high * 1.6);
  };

  useFrame(() => {
    const t = tRef.current;
    const shake = seg(t, T_BLEND0, T_BLEND0 + 0.3) * (1 - seg(t, T_BLEND1 - 0.3, T_BLEND1));
    if (leaf.current && c.leaf) {
      // the leaf comes off, drifts down and stays on the board
      leaf.current.visible = t >= T_HIT;
      onBoard(boards[WEDGES], t, leaf.current.position, leaf.current.quaternion);
      // it was recorded for a fruit seen from the front: this one may have been turned, which the leaf makes good on its way
      const sail = easeInOut(seg(t, T_HIT, T_HIT + 0.5));
      leaf.current.quaternion.multiply(qb.setFromAxisAngle(UP, -c.yaw * sail));
      leaf.current.position.add(leafOff.copy(c.leaf.middle).applyAxisAngle(UP, -c.yaw).sub(c.leaf.middle).multiplyScalar(-LAND * (1 - sail)).applyQuaternion(LAND_TURN));
      landAslant(data, c, t, leaf.current.position, leaf.current.quaternion);
      if (t >= T_HIT) castShadow(WEDGES, leaf.current, LAND, c.leaf.corners);
    }
    items.forEach((it, i) => {
      const g = refs.current[i];
      if (!g) return;
      const sh = shadows.current[i];
      if (sh) sh.visible = false;
      // blended: it is drawn round the blades, grinding smaller, until the juice has it
      const u = seg(t, T_BLEND0 + (it.ice ? 0.55 : 0.1) + (i % 7) * 0.09, T_BLEND1 - 0.2);
      if (t < (it.ice ? it.t0 : T_HIT) || u >= 1) {
        g.visible = false;
        return;
      }
      g.visible = true;
      if (it.frames && t < it.t0) {
        onBoard(it.frames, t, g.position, g.quaternion);
        landAslant(data, c, t, g.position, g.quaternion);
        g.scale.setScalar(LAND);
        castShadow(i, g, LAND, c.wedges[i].corners);
        return;
      }
      const since = t - overJug(it);
      const fly = it.ice ? 1 : seg(t, it.t0, it.t0 + FLY);
      if (since < 0) {
        // picked up and thrown over to the blender in an arc, from wherever and however it lay
        const w = easeInOut(fly);
        g.position.set(MathUtils.lerp(it.exitPos.x, X_B + it.ox, w), MathUtils.lerp(it.exitPos.y, MOUTH_Y, fly) + ARC * 4 * fly * (1 - fly), MathUtils.lerp(it.exitPos.z, it.oz, w));
        turnedAfter(it, t - it.t0, g.quaternion);
      } else {
        inJug(i, t, g.position, g.quaternion);
        g.position.x += X_B;
        g.position.y += JUG_FLOOR;
      }
      if (u > 0) {
        // caught by the blades: from where it lay it is swept round the jug, thrown up along the glass and drawn down in the middle
        const from = Math.hypot(g.position.x - X_B, g.position.z);
        const begin = Math.atan2(g.position.z, g.position.x - X_B);
        const pull = sstep(u * 3);
        const ang = begin + (u * u * 17 + u * 4) * (0.85 + 0.3 * rnd(i, 21));
        const rad = MathUtils.lerp(from, 0.16 + 0.26 * Math.abs(Math.sin(u * 5 + it.ang)), pull);
        const lift = JUG_FLOOR + 0.2 + (0.35 + 0.45 * rnd(i, 22)) * (0.5 + 0.5 * Math.sin(u * 9 + it.ang * 3)) * (1 - 0.4 * u);
        g.position.set(X_B + Math.cos(ang) * rad, MathUtils.lerp(g.position.y, lift, pull), Math.sin(ang) * rad);
        if (it.ice) {
          // ice stays under the surface of the juice: it never pokes out
          const level = JUG_FLOOR + 0.1 + MathUtils.lerp(0.06, 1.35, easeOut(seg(t, T_BLEND0 + 0.1, T_BLEND1 - 0.1))) * 0.8;
          g.position.y = Math.min(g.position.y, level);
        }
        qa.setFromEuler(eu.set(u * 8, u * 11 + ang - begin, u * 5));
        g.quaternion.premultiply(qa);
      }
      g.position.x += Math.sin(t * 33 + i * 2) * 0.012 * shake;
      g.position.y += Math.sin(t * 40 + i) * 0.016 * shake;
      const size = Math.max(0.001, 1 - u * u) * (it.ice ? ICE_SIZE : LAND * MathUtils.lerp(1, IN_JUG, sstep(fly)));
      g.scale.setScalar(size);
      if (since >= 0) keepInJug(g, outline(i), size);
      if (!it.ice && fly < 0.75) castShadow(i, g, size, c.wedges[i].corners);
    });
  });

  return (
    <>
      {items.map((it, i) => (
        <group
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          visible={false}
          renderOrder={it.ice ? 5 : 2}
        >
          {it.ice ? (
            <primitive object={ice.mesh.clone()} />
          ) : (
            <>
              <mesh geometry={c.wedges[i].skin} material={c.skin} />
              <mesh geometry={c.wedges[i].flesh} material={fleshMat} />
              {children?.(i)}
            </>
          )}
        </group>
      ))}
      {c.leaf && <mesh ref={leaf} geometry={c.leaf.geometry} material={c.leaf.material} scale={LAND} visible={false} />}
      {shadowMats.map((m, i) => (
        <mesh
          key={`shadow-${i}`}
          ref={(el) => {
            shadows.current[i] = el;
          }}
          material={m}
          renderOrder={1}
          visible={false}
        >
          <planeGeometry args={[1, 1]} />
        </mesh>
      ))}
    </>
  );
}

// ───────────────────────────── a tool for development: the physics, run again ─────────────────────────────
/** `await window.__bakeWedges('kiwi')` returns the files for public/models/juice. */
export async function bake(fruit: FruitId) {
  const { bakeWedges, bakeJug } = await import('./wedgeSim');
  const load = async (url: string) => (await new GLTFLoader().loadAsync(url)).scene;
  const c = cut(await load(modelUrl(fruit)), fruit, 0);
  const board = bakeWedges({ wedges: c.wedges, leaf: c.leaf, size: LAND, turn: LAND_TURN, originY: BOARD_TOP - c.low * LAND, floor: FLOOR });
  let ice = new Float32Array();
  ((await load(asset('models/juice/ice.glb'))) as Object3D).traverse((o) => {
    if (o instanceof Mesh && !ice.length) {
      o.updateMatrix();
      ice = cornersOf([o.geometry.clone().applyMatrix4(o.matrix).getAttribute('position').array]) as Float32Array<ArrayBuffer>;
    }
  });
  const jug = bakeJug(
    planPieces(readBoard(board.buffer as ArrayBuffer)).map((it, i) => {
      const turn = turnedAfter(it, it.ice ? 0 : FLY, new Quaternion());
      return {
        hull: it.ice ? ice : c.wedges[i].corners,
        size: it.ice ? ICE_SIZE : LAND * IN_JUG,
        from: overJug(it) - T_PAN_B,
        at: [it.ox, (it.ice ? ICE_FROM : MOUTH_Y) - JUG_FLOOR, it.oz],
        turn: turn.toArray(),
        speed: [0, it.ice ? -1 : (MOUTH_Y - it.exitPos.y - 4 * ARC) / FLY, 0],
        spin: it.spin,
      };
    }),
    { length: T_BLEND1 - T_PAN_B, height: JUG_H, low: JUG_R0 - 0.015, high: JUG_R1 - 0.015 },
  );
  return { wedges: Array.from(board), jug: Array.from(jug) };
}
