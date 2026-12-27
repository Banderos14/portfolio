import { Suspense, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  AlwaysStencilFunc,
  BackSide,
  CatmullRomCurve3,
  Box3,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DecrementWrapStencilOp,
  DoubleSide,
  Euler,
  FrontSide,
  ExtrudeGeometry,
  DirectionalLight,
  Group,
  PointsMaterial,
  HemisphereLight,
  IncrementWrapStencilOp,
  InstancedMesh,
  AdditiveBlending,
  LatheGeometry,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NotEqualStencilFunc,
  Object3D,
  Path,
  PerspectiveCamera,
  Plane,
  PMREMGenerator,
  Quaternion,
  ReplaceStencilOp,
  RepeatWrapping,
  RingGeometry,
  Shape,
  TubeGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
  type Material,
  type Texture,
} from 'three';
import * as CANNON from 'cannon-es';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { wantsCalm } from '@/components/calm';
import { asset } from '@/data/projects';
import type { FruitId } from '@/theme/fruits';
import type { FruitExport } from './FruitScene';
import { modelUrl, prepareFruit } from './fruits/build';
import { letGo, releasePose } from './release';
import { trustShaders } from './renderer';
import { makeShadowTexture } from './shadow';
import { can, chalk, shelfNames } from './sceneText';

export interface JuiceApi {
  snapshot: () => string | null;
  skip: () => void;
}

interface Props {
  fruit: FruitId;
  data: FruitExport;
  /** Sticker image sources, in the order they were stuck on. */
  stickerSrcs: string[];
  wish: string;
  fruitName: string;
  accent: string;
  accentSoft: string;
  apiRef: MutableRefObject<JuiceApi | null>;
  /** false while the film is only being got ready behind the page: nothing is shown and nothing moves until it turns true. */
  go: boolean;
  onReady: () => void;
  /** Called once the first frame is drawn, so the page can let go of its own fruit. */
  onStart?: () => void;
}

interface Drag {
  active: boolean;
  x: number;
  /** Turn waiting to be applied by the can, in radians. */
  pending: number;
  v: number;
  idle: number;
}

// ───────────────────────────── the film, in seconds of film time ─────────────────────────────
const T_HIT = 0.8; // the fruit, let go high above the board, hits it and bursts into wedges
const FALL_H = 6.5; // how far above its resting place it is let go
const T_PAN_B = 2.3; // camera moves to the blender
const T_LID = 6.3;
const T_BLEND0 = 6.65;
const T_BLEND1 = 8.5;
const T_LID_OFF = 8.65;
const T_CAN_IN = 7.8;
const T_POUR0 = 9.9;
const T_POUR1 = 12.2;
const T_SEAL = 13.3; // the lid goes back on
const T_STRAW = 15.2; // after the tab has been pulled
const T_END = 17.0;
const EDGE = 3.1; // the right edge of the board
const boardTilt = (_t: number) => 0; // the board stays level: the wedges lie on it, and are lifted into the blender one by one

const X_A = 0; // the board
const X_B = 9; // the blender
const X_C = X_B + 2.7; // the can
const FLOOR = -1.15; // the counter top
const BOARD_TOP = FLOOR + 0.34;
const CAN_TOP = FLOOR + 2.4;
// Inside the can, in its own height: the juice climbs from low in the body to just under where the lid will sit.
const CAN_LOW = 1.6;
const CAN_FULL = 2.29;
const CAN_BORE = 0.5; // the opening's radius
const canLevel = (t: number) => MathUtils.lerp(CAN_LOW, CAN_FULL, Math.pow(seg(t, T_POUR0 + 1.6, T_POUR1 + 0.3), 0.6));

// The blender model is 23.6 units tall; it is shown at this scale.
const S_B = 0.2;
const JUG_FLOOR = FLOOR + 12.2 * S_B; // the inside floor of the jug, in world height
const PIVOT_L = 17.4 * S_B; // the jug turns about a point this high above the counter
const LIP_X = 0.8;
const LIP_Y = (22.7 - 17.4) * S_B;
const TILT = 2.05;
const G = 9.5;

/** How each fruit lands: restitution (how much of the speed survives a bounce), where it starts, how long it rolls, its weight. */
const PHYS: Record<FruitId, { e: number; x0: number; roll: number; weight: number; pieces: number; file: string; size: number }> = {
  orange: { e: 0.42, x0: -2.5, roll: 1.35, weight: 0.6, pieces: 9, file: 'orange', size: 0.66 },
  watermelon: { e: 0.13, x0: -1.5, roll: 0.9, weight: 1, pieces: 8, file: 'melon', size: 0.9 },
  kiwi: { e: 0.27, x0: -1.9, roll: 1.1, weight: 0.5, pieces: 8, file: 'kiwi', size: 0.82 },
};

/** The colour of each fruit's own juice and flesh, for the splashes and the stains. */
const JUICE: Record<FruitId, string> = { orange: '#ee8118', watermelon: '#d92f40', kiwi: '#6fa832' };

const seg = (t: number, a: number, b: number) => MathUtils.clamp((t - a) / (b - a), 0, 1);
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const easeIn = (x: number) => x * x * x;
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const rnd = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** The film runs slower for a moment at the burst. */
const speedAt = (t: number) => 1 - 0.4 * seg(t, T_HIT - 0.06, T_HIT) * (1 - seg(t, T_HIT + 0.12, T_HIT + 0.5));

/** Where the jug is: lifted off its base, brought over the can with its lip above the mouth, tipped slowly further as it empties, and set back. */
const sstep = (x: number) => {
  const c = MathUtils.clamp(x, 0, 1);
  return c * c * (3 - 2 * c);
};

function jugPose(t: number) {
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

// ───────────────────────────── helpers ─────────────────────────────
function useFlatShadow() {
  return useMemo(() => new MeshBasicMaterial({ map: makeShadowTexture(), transparent: true, depthWrite: false }), []);
}

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d') as CanvasRenderingContext2D];
}

function tex(c: HTMLCanvasElement, repeat = false): CanvasTexture {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** The kitchen: a tiled wall and a stone counter in the fruit's own colour, so there is a place for everything to stand. */
// Behind everything is a small juice bar, built in 3D: a brick wall, shelves of jars and bottles, crates of fruit, a chalkboard,
// pendant lamps and a string of lights. Real objects at real depth, lit by the same lights as the rest of the film.
function brickTexture(): CanvasTexture {
  const [c, ctx] = canvas(1024, 512);
  ctx.fillStyle = '#2b2420';
  ctx.fillRect(0, 0, 1024, 512);
  const bw = 128;
  const bh = 51;
  for (let r = 0; r < 10; r++) {
    for (let k = -1; k < 9; k++) {
      const x = k * bw + (r % 2 ? bw / 2 : 0);
      const y = r * bh;
      const v = rnd(r * 31 + k, 1);
      ctx.fillStyle = `hsl(${8 + v * 14},${34 + v * 14}%,${19 + v * 11}%)`;
      ctx.fillRect(x + 3, y + 3, bw - 6, bh - 6);
      for (let n = 0; n < 14; n++) {
        ctx.fillStyle = `rgba(${rnd(r * 99 + k * 7 + n, 2) > 0.5 ? '255,200,170' : '20,8,4'},${0.04 + rnd(r + k + n, 3) * 0.06})`;
        ctx.fillRect(x + 3 + rnd(r * 13 + k + n, 4) * (bw - 14), y + 3 + rnd(r + k * 17 + n, 5) * (bh - 12), 4 + rnd(n, 6) * 14, 2 + rnd(n, 7) * 5);
      }
    }
  }
  return tex(c, true);
}

function chalkTexture(accent: string, fruit: FruitId): CanvasTexture {
  const W = 1024;
  const H = 640;
  const [c, ctx] = canvas(W, H);
  // the slate: dark green-grey, with wiped smears where it was rubbed clean
  ctx.fillStyle = '#1d2321';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(235,240,230,${0.01 + rnd(i, 1) * 0.022})`;
    ctx.beginPath();
    ctx.ellipse(rnd(i, 2) * W, rnd(i, 3) * H, 50 + rnd(i, 4) * 200, 12 + rnd(i, 5) * 34, -0.5 + rnd(i, 6) * 1.0, 0, Math.PI * 2);
    ctx.fill();
  }
  // a chalk line: drawn several times with a small wobble, so it looks dragged by hand
  const chalkLine = (pts: Array<[number, number]>, w: number, col: string) => {
    for (let pass = 0; pass < 3; pass++) {
      ctx.strokeStyle = col;
      ctx.globalAlpha = pass === 0 ? 0.85 : 0.35;
      ctx.lineWidth = w * (pass === 0 ? 1 : 0.6);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach(([x, y], n) => {
        const jx = x + (rnd(n + pass * 13, 61) - 0.5) * 2.4;
        const jy = y + (rnd(n + pass * 13, 62) - 0.5) * 2.4;
        if (n === 0) ctx.moveTo(jx, jy);
        else ctx.lineTo(jx, jy);
      });
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };
  const chalkText = (text: string, x: number, y: number, size: number, col: string, weight = 900, align: CanvasTextAlign = 'center', rotate = 0) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotate);
    ctx.textAlign = align;
    ctx.font = `${weight} ${size}px 'Archivo', 'Arial Black', sans-serif`;
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.92;
    ctx.fillText(text, 0, 0);
    ctx.globalAlpha = 0.4;
    ctx.fillText(text, 1.2, 1);
    ctx.restore();
  };
  // header
  chalkText(chalk.title(), W / 2, 118, 92, '#f4f1e8', 900, 'center', -0.012);
  chalkLine(
    Array.from({ length: 24 }, (_, n): [number, number] => [190 + n * 27.5, 152 + Math.sin(n * 0.8) * 5 + (rnd(n, 63) - 0.5) * 2]),
    7,
    accent,
  );
  chalkText(chalk.sub(), W / 2, 206, 34, 'rgba(244,241,232,0.78)', 700);
  // the menu: three juices, each with what it tastes like and a price, like a real juice bar
  const words = chalk.rows();
  const rows: Array<[string, string, string, string]> = [
    ['orange', words.orange[0], words.orange[1], '4.50'],
    ['watermelon', words.watermelon[0], words.watermelon[1], '5.00'],
    ['kiwi', words.kiwi[0], words.kiwi[1], '5.50'],
  ];
  rows.forEach(([id, name, note, price], n) => {
    const y = 288 + n * 96;
    const on = id === fruit;
    const col = on ? accent : 'rgba(244,241,232,0.88)';
    chalkText(name, 110, y, 46, col, 900, 'left');
    chalkText(note, 112, y + 36, 25, 'rgba(244,241,232,0.7)', 600, 'left');
    chalkText(price, 914, y, 46, col, 900, 'right');
    ctx.font = "900 46px 'Archivo', 'Arial Black', sans-serif";
    const x0 = 110 + ctx.measureText(name).width + 18;
    const x1 = 914 - ctx.measureText(price).width - 18;
    for (let d = x0; d < x1; d += 11) chalkLine([[d, y - 6], [d + 3, y - 6]], 3.5, 'rgba(244,241,232,0.4)');
    if (on) {
      // today's juice is underlined twice, in the colour of the fruit, and starred
      for (let u = 0; u < 2; u++)
        chalkLine(
          Array.from({ length: 36 }, (_, k): [number, number] => [104 + k * 23, y + 54 + u * 7 + Math.sin(k * 0.7 + u) * 2.2 + (rnd(k + u * 9, 64) - 0.5) * 2]),
          4,
          accent,
        );
    }
  });
  // the little chalk drawings in the corners: a lemon slice and a leaf
  chalkLine(Array.from({ length: 25 }, (_, k): [number, number] => [84 + Math.cos((k / 24) * 6.4) * 26, 606 + Math.sin((k / 24) * 6.4) * 26]), 4, 'rgba(244,241,232,0.8)');
  for (let k = 0; k < 6; k++) chalkLine([[84, 606], [84 + Math.cos(k * 1.047) * 20, 606 + Math.sin(k * 1.047) * 20]], 3, 'rgba(244,241,232,0.6)');
  chalkLine([[920, 618], [940, 596], [966, 588], [974, 604], [952, 618], [920, 618]], 4, 'rgba(244,241,232,0.8)');
  // the chalk breaks up: knock tiny holes in everything drawn so far, so the strokes look grainy
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  for (let k = 0; k < 5200; k++) {
    ctx.fillRect(rnd(k, 71) * W, rnd(k, 72) * H, 1 + rnd(k, 73) * 1.6, 1 + rnd(k, 74) * 1.6);
  }
  ctx.globalCompositeOperation = 'destination-over';
  ctx.fillStyle = '#1d2321';
  ctx.fillRect(0, 0, W, H);
  // chalk dust at the bottom edge, where it settles
  ctx.globalCompositeOperation = 'source-over';
  const dust = ctx.createLinearGradient(0, H - 60, 0, H);
  dust.addColorStop(0, 'rgba(244,241,232,0)');
  dust.addColorStop(1, 'rgba(244,241,232,0.08)');
  ctx.fillStyle = dust;
  ctx.fillRect(0, H - 60, W, 60);
  return tex(c);
}

function glowTexture(): CanvasTexture {
  const [c, ctx] = canvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,214,150,1)');
  g.addColorStop(0.25, 'rgba(255,190,110,0.45)');
  g.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return tex(c);
}

/** The counter: a honey-oak butcher block, long planks running left to right, warm and a little worn. */
function counterTexture(): CanvasTexture {
  const [c, ctx] = canvas(1024, 512);
  ctx.fillStyle = '#6a4630';
  ctx.fillRect(0, 0, 1024, 512);
  const planks = 5;
  const ph = 512 / planks;
  for (let p = 0; p < planks; p++) {
    const y0 = p * ph;
    const v = rnd(p, 11);
    const g = ctx.createLinearGradient(0, y0, 0, y0 + ph);
    g.addColorStop(0, `hsl(${24 + v * 5},${46 + v * 8}%,${30 + v * 6}%)`);
    g.addColorStop(1, `hsl(${22 + v * 5},${44 + v * 8}%,${24 + v * 5}%)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, 1024, ph);
    // long, slightly wavy grain
    for (let k = 0; k < 34; k++) {
      const dark = rnd(p * 80 + k, 1) > 0.45;
      ctx.strokeStyle = `rgba(${dark ? '70,38,16' : '236,190,130'},${0.05 + rnd(p * 80 + k, 2) * 0.12})`;
      ctx.lineWidth = 0.5 + rnd(p * 80 + k, 3) * 1.4;
      const y = y0 + 3 + rnd(p * 80 + k, 4) * (ph - 6);
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 1024; x += 64) ctx.lineTo(x, y + Math.sin(x * 0.012 + k) * 1.6 + (rnd(p * 80 + k + x, 5) - 0.5) * 2.5);
      ctx.stroke();
    }
    // a knot or two
    if (rnd(p, 17) > 0.45) {
      const kx = 120 + rnd(p, 18) * 780;
      const ky = y0 + ph * 0.5;
      const kg = ctx.createRadialGradient(kx, ky, 1, kx, ky, 15);
      kg.addColorStop(0, 'rgba(70,36,14,0.55)');
      kg.addColorStop(1, 'rgba(70,36,14,0)');
      ctx.fillStyle = kg;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 26, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // end seams where two boards meet
    const sx = 90 + rnd(p, 19) * 840;
    ctx.fillStyle = 'rgba(40,20,8,0.3)';
    ctx.fillRect(sx, y0, 1.5, ph);
    ctx.fillStyle = 'rgba(40,20,8,0.45)';
    ctx.fillRect(0, y0, 1024, 1.5);
    ctx.fillStyle = 'rgba(255,225,170,0.12)';
    ctx.fillRect(0, y0 + 1.5, 1024, 1);
  }
  return tex(c, true);
}

/** A soft round speck of dust, lit from one side. */
function dustTexture(): CanvasTexture {
  const [c, ctx] = canvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,236,205,1)');
  g.addColorStop(0.35, 'rgba(255,226,185,0.55)');
  g.addColorStop(1, 'rgba(255,220,170,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return tex(c);
}

/** Dust in the air, like in a cellar: hundreds of tiny specks drifting slowly in the warm light, a few bigger and closer. */
function Dust({ fadeRef }: { fadeRef: MutableRefObject<number> }) {
  const N = 280;
  const map = useMemo(() => dustTexture(), []);
  const { geo, base } = useMemo(() => {
    const g = new BufferGeometry();
    const b = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      b[i * 3] = -9 + rnd(i, 21) * 38;
      b[i * 3 + 1] = -0.4 + rnd(i, 22) * 8.2;
      b[i * 3 + 2] = -8 + rnd(i, 23) * 9;
    }
    g.setAttribute('position', new BufferAttribute(new Float32Array(b), 3));
    return { geo: g, base: b };
  }, []);
  const mat = useRef<PointsMaterial>(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const a = geo.getAttribute('position') as BufferAttribute;
    for (let i = 0; i < N; i++) {
      const sp = 0.15 + rnd(i, 24) * 0.35;
      a.setXYZ(i, base[i * 3] + Math.sin(t * sp * 0.6 + i) * 0.35 + t * 0.012 * ((i % 5) - 2), base[i * 3 + 1] + Math.sin(t * sp + i * 1.7) * 0.22 - ((t * 0.035 * (1 + rnd(i, 25))) % 8.2), base[i * 3 + 2] + Math.cos(t * sp * 0.5 + i) * 0.3);
      if (a.getY(i) < -0.4) a.setY(i, a.getY(i) + 8.2);
    }
    a.needsUpdate = true;
    if (mat.current) mat.current.opacity = 0.7 * fadeRef.current;
  });
  return (
    <points geometry={geo} frustumCulled={false} renderOrder={3}>
      <pointsMaterial ref={mat} map={map} size={0.11} sizeAttenuation transparent opacity={0} depthWrite={false} fog={false} color="#ffe2b4" />
    </points>
  );
}

/** The foam on the juice: a spiral of lighter streaks that turns with the blades. */
function swirlTexture(accent: string): CanvasTexture {
  const [c, ctx] = canvas(512, 512);
  const col = new Color(accent);
  const deep = col.clone().multiplyScalar(0.82);
  const g = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
  g.addColorStop(0, `#${deep.getHexString()}`);
  g.addColorStop(1, `#${col.getHexString()}`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  for (let arm = 0; arm < 4; arm++) {
    for (let k = 0; k < 3; k++) {
      ctx.strokeStyle = `rgba(255,255,255,${0.1 + k * 0.07})`;
      ctx.lineWidth = 10 - k * 3;
      ctx.beginPath();
      for (let s = 0; s <= 1; s += 0.02) {
        const a = arm * (Math.PI / 2) + s * 5.2 + k * 0.18;
        const r = 20 + s * 236;
        const x = 256 + Math.cos(a) * r;
        const y = 256 + Math.sin(a) * r;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  for (let i = 0; i < 160; i++) {
    const a = rnd(i, 1) * 6.283;
    const r = rnd(i, 2) * 240;
    ctx.fillStyle = `rgba(255,255,255,${0.1 + rnd(i, 3) * 0.28})`;
    ctx.beginPath();
    ctx.arc(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 2 + rnd(i, 4) * 6, 0, 6.283);
    ctx.fill();
  }
  return tex(c);
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/** The can's radius at a height, so the printed skin follows the shoulders and the foot instead of floating as a sleeve. */
const CAN_PROFILE: Array<[number, number]> = [
  [0, 0.48],
  [0.1, 0.618],
  [0.2, 0.642],
  [2.1, 0.642],
  [2.2, 0.601],
  [2.3, 0.56],
  [2.4, 0.56],
];
const CAN_Y0 = 0.1;
const CAN_Y1 = 2.2;
function canRadius(y: number) {
  for (let i = 1; i < CAN_PROFILE.length; i++) {
    const [y1, r1] = CAN_PROFILE[i];
    const [y0, r0] = CAN_PROFILE[i - 1];
    if (y <= y1) return MathUtils.lerp(r0, r1, (y - y0) / (y1 - y0));
  }
  return CAN_PROFILE[CAN_PROFILE.length - 1][1];
}

/**
 * Where the stickers go on the can. The wish label owns the middle of the front; the rest is a grid round the
 * sides and the back, two rows high, with every cell wider than a sticker, so no two ever touch.
 */

/** The can's whole printed skin: the fruit's colour, the stickers that were stuck on, and the wish on a label facing the front. */
async function makeCanLabel(accent: string, accentSoft: string, wish: string, fruit: FruitId, srcs: string[]): Promise<CanvasTexture> {
  const W = 2048;
  const H = 1060;
  const ink = '#141414';
  const imgs = (await Promise.all(srcs.map(loadImage))).filter((i): i is HTMLImageElement => !!i);
  const [c, ctx] = canvas(W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, accent);
  g.addColorStop(1, accentSoft);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(20,20,20,0.1)';
  for (let i = 0; i < 70; i++) ctx.fillRect(i * 30, 0, 8, H);
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, W, 40);
  ctx.fillRect(0, H - 40, W, 40);
  // the stickers go on the top half, scattered at random, and wrap round the can
  const size = 300;
  const n = Math.min(imgs.length, 12);
  imgs.slice(0, n).forEach((img, i) => {
    const k = Math.min(size / img.width, size / img.height);
    const w = img.width * k;
    const h = img.height * k;
    // grouped round the front of the can, where the label faces you: one sticker sits in the middle, more fan out evenly from it
    const gap = Math.min(520, W / Math.max(n, 1));
    const jitter = n > 1 ? gap * 0.16 : 0;
    const x = W / 2 + (i - (n - 1) / 2) * gap + (rnd(i, 41) - 0.5) * jitter * 2;
    const y = n > 1 ? 210 + rnd(i, 42) * 150 : 275;
    const rot = ((rnd(i, 43) - 0.5) * (n > 1 ? 40 : 14) * Math.PI) / 180;
    [0, -W, W].forEach((dx) => {
      ctx.save();
      ctx.translate(x + dx, y);
      ctx.rotate(rot);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
    });
  });
  // the wish, on a kraft-paper label across the bottom half. The whole skin is the full turn of the can, and only the part
  // well inside its front half can be read at once: the words keep to 116 degrees of it, so the wish is read without turning.
  const lw = 830;
  const lh = 480;
  const words = 660;
  const lx = W / 2 - lw / 2;
  const ly = 512;
  const brown = '#3a2a1c';
  // the paper: warm kraft, with a little grain and soft edges
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.3)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#dcc7a2';
  ctx.beginPath();
  ctx.roundRect(lx, ly, lw, lh, 34);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(lx, ly, lw, lh, 34);
  ctx.clip();
  for (let k = 0; k < 2600; k++) {
    ctx.fillStyle = `rgba(${rnd(k, 51) > 0.5 ? '110,80,40' : '255,244,220'},${0.04 + rnd(k, 52) * 0.1})`;
    ctx.fillRect(lx + rnd(k, 53) * lw, ly + rnd(k, 54) * lh, 1 + rnd(k, 55) * 3, 1 + rnd(k, 56) * 2);
  }
  ctx.restore();
  // a thin double frame in the colour of the fruit
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(lx + 20, ly + 20, lw - 40, lh - 40, 22);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(lx + 32, ly + 32, lw - 64, lh - 64, 14);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = brown;
  ctx.font = "italic 400 74px 'Snell Roundhand', 'Segoe Script', 'Brush Script MT', 'Apple Chancery', cursive";
  ctx.fillText(can.title(), W / 2, ly + 98);
  ctx.strokeStyle = 'rgba(58,42,28,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 200, ly + 122);
  ctx.quadraticCurveTo(W / 2, ly + 138, W / 2 + 200, ly + 122);
  ctx.stroke();
  let fs = 80;
  let lines: string[] = [];
  do {
    ctx.font = `800 ${fs}px 'Archivo', 'Arial Black', sans-serif`;
    lines = wrapText(ctx, wish, words);
    fs -= 2;
  } while (lines.length * (fs + 2) * 1.16 > lh - 226 && fs > 30);
  const lineH = (fs + 2) * 1.16;
  const top = ly + 148 + (lh - 226 - lines.length * lineH) / 2 + fs * 0.86;
  lines.forEach((l, i) => ctx.fillText(l, W / 2, top + i * lineH));
  // the small print: batch number, fruit and date
  const now = new Date();
  const dayOfYear = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000);
  ctx.fillStyle = 'rgba(58,42,28,0.8)';
  ctx.font = "700 28px 'Schibsted Grotesk', Arial, sans-serif";
  ctx.fillText(can.print(fruit, dayOfYear, now), W / 2, ly + lh - 48, words);
  // a round stamp in the corner, seen as the can is turned
  ctx.save();
  ctx.translate(lx + lw - 92, ly + 88);
  ctx.rotate(-0.22);
  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 48, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = "900 15px 'Archivo', Arial, sans-serif";
  const [stampTop, stampBottom] = can.stamp();
  ctx.fillText(stampTop, 0, -4);
  ctx.fillText(stampBottom, 0, 18);
  ctx.restore();
  return tex(c);
}

/**
 * Paint zones onto a material by where each pixel is on the model, with a clean edge: the shader mixes colour, metal and opacity
 * from the position, so the line between the blue body and the grey feet is straight whatever the mesh underneath looks like.
 */
/** How far the glass of the jug is shaken right now, in the model's own units. Only the glass moves; the collar is part of the base. */
const jugShake = { value: new Vector2() };

function zoned(mat: MeshPhysicalMaterial, zones: string, keep?: 'in' | 'out', shake = false) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uShake = jugShake;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLocal;\nuniform vec2 uShake;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvLocal = position;${shake ? '\nfloat sk = smoothstep(13.2, 14.4, position.y);\ntransformed.x += uShake.x * sk;\ntransformed.z += uShake.y * sk;' : ''}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLocal;')
      .replace('#include <color_fragment>', `#include <color_fragment>\n${zones}${keep === 'in' ? '\nif (zoneMask < 0.5) discard;' : keep === 'out' ? '\nif (zoneMask > 0.5) discard;' : ''}`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, zoneMetal, zoneMask);');
  };
  mat.customProgramCacheKey = () => zones + (keep ?? '') + (shake ? 'S' : '');
  return mat;
}

/** Clone a loaded model and give every mesh a material of its own, so that two copies can be tuned apart. */
function cloneModel(scene: Object3D): Object3D {
  const copy = scene.clone(true);
  copy.traverse((o) => {
    if (o instanceof Mesh) o.material = Array.isArray(o.material) ? o.material.map((m: Material) => m.clone()) : (o.material as Material).clone();
  });
  return copy;
}

// ───────────────────────────── driver and camera ─────────────────────────────
function Driver({ tRef, goRef, apiRef, onReady }: { tRef: MutableRefObject<number>; goRef: MutableRefObject<boolean>; apiRef: MutableRefObject<JuiceApi | null>; onReady: () => void }) {
  const { gl, scene, camera } = useThree();
  const fired = useRef(false);
  useEffect(() => {
    gl.localClippingEnabled = true;
    apiRef.current = {
      snapshot: () => {
        gl.render(scene, camera);
        return gl.domElement.toDataURL('image/png');
      },
      skip: () => {
        tRef.current = T_END;
      },
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, camera, gl, scene, tRef]);
  useFrame((_, dt) => {
    if (!goRef.current) return;
    // while developing, `window.__juice = { t: 4.2 }` freezes the film at that second
    const dev = import.meta.env.DEV ? (window as unknown as { __juice?: { t?: number } }).__juice : undefined;
    if (dev?.t !== undefined) {
      tRef.current = dev.t;
      return;
    }
    tRef.current = Math.min(T_END, tRef.current + Math.min(dt, 0.05) * speedAt(tRef.current));
    if (tRef.current >= T_END && !fired.current) {
      fired.current = true;
      onReady();
    }
  });
  return null;
}

/** Sits beside the models, inside their Suspense: it is mounted only once every one of them has loaded. */
function Loaded({ flag }: { flag: MutableRefObject<boolean> }) {
  useEffect(() => {
    flag.current = true;
    return () => {
      flag.current = false;
    };
  }, [flag]);
  return null;
}

/**
 * Draws the film (it has taken the drawing over from the canvas, see its frame priority). Before the first picture it gets
 * everything ready while the page's own fruit is still on screen, so nothing is prepared in the middle of the fall: the
 * graphics card builds all the shaders side by side without stopping the page, then every object is drawn once into a single
 * pixel, a few per frame, which sends its shape and textures to the card. All of this happens while the visitor is still
 * putting stickers on, so the button has nothing left to wait for.
 */
function Painter({ go, goRef, loadedRef, skip, onPrimed, onStart }: { go: boolean; goRef: MutableRefObject<boolean>; loadedRef: MutableRefObject<boolean>; skip: () => void; onPrimed: () => void; onStart?: () => void }) {
  const phase = useRef<'wait' | 'shaders' | 'objects' | 'primed' | 'run'>('wait');
  const at = useRef(0);
  const list = useRef<{ all: Object3D[]; drawn: Object3D[] }>({ all: [], drawn: [] });
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);

  useFrame(({ gl, scene, camera }) => {
    if (phase.current === 'run') return gl.render(scene, camera);
    if (phase.current === 'primed') {
      // ready and waiting for the button; then for the page's fruit to lose its shadow
      if (!go || !letGo()) return;
      phase.current = 'run';
      goRef.current = true;
      // less motion asked for: straight to the finished can
      if (wantsCalm()) skip();
      gl.render(scene, camera);
      onStart?.();
      return;
    }
    if (phase.current === 'wait') {
      if (!loadedRef.current) return;
      phase.current = 'shaders';
      const next = () => {
        if (!live.current) return;
        scene.traverse((o) => {
          list.current.all.push(o);
          if ((o as Mesh).isMesh || (o as unknown as { isPoints?: boolean }).isPoints) list.current.drawn.push(o);
        });
        phase.current = 'objects';
      };
      gl.compileAsync(scene, camera).then(next, next);
      return;
    }
    if (phase.current !== 'objects') return;

    const PER_FRAME = 24;
    const { all, drawn } = list.current;
    const from = at.current;
    const was = all.map((o) => [o.visible, o.frustumCulled] as const);
    all.forEach((o) => {
      o.visible = true;
      o.frustumCulled = false;
    });
    drawn.forEach((o, k) => {
      // hidden by layer, not by visibility, so that whatever hangs from it can still be drawn
      if (k < from || k >= from + PER_FRAME) o.layers.disable(0);
    });
    gl.setScissorTest(true);
    gl.setScissor(0, 0, 1, 1);
    gl.render(scene, camera);
    gl.setScissorTest(false);
    drawn.forEach((o) => o.layers.enable(0));
    all.forEach((o, k) => {
      [o.visible, o.frustumCulled] = was[k];
    });
    at.current += PER_FRAME;
    if (at.current < drawn.length) return;

    list.current = { all: [], drawn: [] };
    phase.current = 'primed';
    onPrimed();
  }, 1);
  return null;
}

/** Filled by the board scene: how tall the fruit is, so the camera can start exactly where the page's camera was. */
const START = { originY: 1.2 };

function CameraRig({ tRef, narrow, pageScale }: { tRef: MutableRefObject<number>; narrow: boolean; pageScale: number }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const look = useMemo(() => new Vector3(), []);
  useFrame(() => {
    const t = tRef.current;
    const toB = easeInOut(seg(t, T_PAN_B, T_PAN_B + 1.1));
    const toCan = easeInOut(seg(t, T_CAN_IN, T_CAN_IN + 0.9));
    const toFinal = easeInOut(seg(t, T_POUR1 + 0.2, T_POUR1 + 1.3));
    const x = X_B * toB + 1.4 * toCan + (X_C - X_B - 1.4) * toFinal;
    // pulled back and raised while the jug is tipped, so the lip, the stream and the can are all in frame
    const pour = easeInOut(seg(t, T_POUR0 - 0.4, T_POUR0 + 0.6)) * (1 - easeInOut(seg(t, T_POUR1, T_POUR1 + 0.9)));
    // the wish is what all this was for: at the end the camera comes up to the can
    const close = easeInOut(seg(t, T_STRAW + 0.3, T_END));
    const baseDist = ((narrow ? 11 : 8.2) * (1 + 0.24 * toB + 0.26 * pour)) / (1 + 0.14 * toFinal) * (1 - 0.26 * close);
    // it looks down into the can while it is filled and shut, then comes back level to read the wish
    const above = 2.6 * easeInOut(seg(t, T_POUR0 + 0.3, T_POUR0 + 1.7)) * (1 - 0.25 * toFinal) * (1 - 0.72 * close);
    const baseY = 1.25 + 0.35 * toB + above;
    const baseLook = 0.1 + 0.9 * toB + 0.6 * pour - 0.5 * toFinal - 0.36 * close;
    // at the start the camera is on the fruit and falls with it, as if the page went on scrolling down; then it settles on the board
    const fall = t < T_HIT ? FALL_H * (1 - (t / T_HIT) * (t / T_HIT)) : 0;
    // the same picture as the page: its camera sat 5.2 away and 1.3 up, looking at the fruit, which stood at the page's scale
    const cy = START.originY + fall;
    const settle = easeInOut(seg(t, T_HIT - 0.4, T_HIT + 0.6));
    const dist = MathUtils.lerp(5.2 / pageScale, baseDist, settle);
    const y = MathUtils.lerp(cy + 1.3 / pageScale, baseY, settle);
    const ly = MathUtils.lerp(cy, baseLook, settle);
    // a small knock as it lands
    const knock = t > T_HIT ? Math.exp(-(t - T_HIT) * 9) * 0.06 * Math.sin((t - T_HIT) * 70) : 0;
    camera.position.set(x + 0.3 * settle, y + knock, dist);
    look.set(x, ly, 0);
    camera.lookAt(look);
    // the page's fruit was already shrinking and sinking when the film took over: go on along the same curve, and let it
    // melt into the film's own framing as the fruit lands
    const pose = settle < 1 ? releasePose() : { scale: 1, drop: 0 };
    camera.zoom = MathUtils.lerp(pose.scale, 1, settle);
    const drop = pose.drop * size.height * (1 - settle);
    if (drop > 0.5) camera.setViewOffset(size.width, size.height, 0, -drop, size.width, size.height);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  });
  return null;
}

// ───────────────────────────── the kitchen ─────────────────────────────
const WOOD = '#6b4a33';

let sharedSoftShadow: MeshBasicMaterial | null = null;
/** One soft shadow material for everything standing on a shelf. */
function softShadow() {
  if (!sharedSoftShadow) sharedSoftShadow = new MeshBasicMaterial({ map: makeShadowTexture(), transparent: true, depthWrite: false, opacity: 0.8 });
  return sharedSoftShadow;
}

function Shelf({ x, y, w }: { x: number; y: number; w: number }) {
  return (
    <group position={[x, y, -8.55]}>
      <mesh castShadow>
        <boxGeometry args={[w, 0.16, 0.9]} />
        <meshStandardMaterial color={WOOD} roughness={0.7} />
      </mesh>
      {[-w / 2 + 0.5, w / 2 - 0.5].map((bx) => (
        <mesh key={bx} position={[bx, -0.32, -0.3]} rotation={[0, 0, 0]}>
          <boxGeometry args={[0.1, 0.5, 0.26]} />
          <meshStandardMaterial color="#2a2623" roughness={0.5} metalness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

const jarGlass = new MeshPhysicalMaterial({ color: '#f2fbfa', transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0, envMapIntensity: 1.8, depthWrite: false, side: DoubleSide });
const corkMats = new Map<string, MeshPhysicalMaterial>();
const bottleGlass = (colour: string) => {
  let m = corkMats.get(colour);
  if (!m) {
    m = new MeshPhysicalMaterial({ color: colour, transparent: true, opacity: 0.82, roughness: 0.06, envMapIntensity: 1.8, side: DoubleSide });
    corkMats.set(colour, m);
  }
  return m;
};

const jar3dGlass = new MeshPhysicalMaterial({ color: '#f4fbfa', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0, clearcoat: 1, envMapIntensity: 1.9, depthWrite: false, side: DoubleSide });
const jar3dLid = new MeshStandardMaterial({ color: '#b98a54', roughness: 0.75, metalness: 0.05 });
const jar3dLabelMats = new Map<string, MeshStandardMaterial>();
/** A paper label with a short, faint handwritten name on it; one material per name. */
function jar3dLabel(name: string, paper: string) {
  const key = `${name}|${paper}`;
  let m = jar3dLabelMats.get(key);
  if (!m) {
    const [c, ctx] = canvas(1024, 256);
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, 1024, 256);
    // a little paper grain
    for (let k = 0; k < 500; k++) {
      ctx.fillStyle = `rgba(90,70,40,${0.02 + rnd(k, 91) * 0.04})`;
      ctx.fillRect(rnd(k, 92) * 1024, rnd(k, 93) * 256, 2, 2);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(84,66,46,0.5)';
    ctx.font = "italic 400 78px 'Snell Roundhand', 'Segoe Script', 'Brush Script MT', 'Apple Chancery', cursive";
    ctx.fillText(name, 512, 118);
    ctx.strokeStyle = 'rgba(84,66,46,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(402, 178);
    ctx.quadraticCurveTo(512, 192, 622, 178);
    ctx.stroke();
    m = new MeshStandardMaterial({ map: tex(c, true), roughness: 0.9 });
    jar3dLabelMats.set(key, m);
  }
  return m;
}
const JAR_PAPER = ['#efe6d2', '#e9dcc0', '#f2eee4'];
const jar3dFills = new Map<string, MeshPhysicalMaterial>();
const jar3dFill = (colour: string) => {
  let m = jar3dFills.get(colour);
  if (!m) {
    m = new MeshPhysicalMaterial({ color: colour, roughness: 0.28, clearcoat: 0.6, emissive: colour, emissiveIntensity: 0.1 });
    jar3dFills.set(colour, m);
  }
  return m;
};

/** A glass jar with a paper label and a cork lid (the model from the jar file), filled to different heights with juice or syrup. */
function Jar({ x, y, h, fill, lvl, variant, name }: { x: number; y: number; h: number; r: number; fill: string; lid: string; lvl: number; variant: number; name: string }) {
  const gltf = useLoader(GLTFLoader, asset('models/juice/jar3d.glb'));
  const parts = useMemo(() => {
    const out: Record<string, BufferGeometry> = {};
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => {
      if (o instanceof Mesh) out[o.name] = o.geometry.clone().applyMatrix4(o.matrixWorld);
    });
    // the label wraps round the jar: its texture is laid on by angle and height
    const lab = out.label;
    if (lab) {
      lab.computeBoundingBox();
      const b = lab.boundingBox as Box3;
      const pos = lab.getAttribute('position');
      const uv = new Float32Array(pos.count * 2);
      for (let k = 0; k < pos.count; k++) {
        uv[k * 2] = Math.atan2(pos.getX(k), pos.getZ(k)) / (Math.PI * 2) + 0.5;
        uv[k * 2 + 1] = (pos.getY(k) - b.min.y) / Math.max(1e-4, b.max.y - b.min.y);
      }
      lab.setAttribute('uv', new BufferAttribute(uv, 2));
    }
    return out;
  }, [gltf]);
  const r = h * 0.28;
  // the filling is a column with a rounded bottom edge, so it sits in the curve of the glass instead of in square corners
  const fillGeo = useMemo(() => {
    const R = r * 0.86;
    const H = h * lvl;
    const c = Math.min(R * 0.42, H * 0.5);
    const pts: Vector2[] = [new Vector2(0, 0)];
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * (Math.PI / 2);
      pts.push(new Vector2(R - c + Math.sin(a) * c, c - Math.cos(a) * c));
    }
    pts.push(new Vector2(R, H), new Vector2(0, H));
    return new LatheGeometry(pts, 32);
  }, [r, h, lvl]);
  return (
    <group position={[x, y, -8.55]}>
      <mesh position={[0.05, 0.012, 0.06]} rotation={[-Math.PI / 2, 0, 0]} material={softShadow()} scale={[r * 3.4, r * 3.0, 1]}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      <mesh position={[0, h * 0.04, 0]} geometry={fillGeo} material={jar3dFill(fill)} />
      {parts.glass && <mesh geometry={parts.glass} scale={h} material={jar3dGlass} renderOrder={2} />}
      {parts.label && <mesh geometry={parts.label} scale={h} material={jar3dLabel(name, JAR_PAPER[variant % JAR_PAPER.length])} />}
      {parts.lid && <mesh geometry={parts.lid} position={[0, -0.03 * h, 0]} scale={h} material={jar3dLid} />}
    </group>
  );
}

const jamMats = new Map<string, MeshStandardMaterial>();
const jamMat = (colour: string) => {
  let m = jamMats.get(colour);
  if (!m) {
    m = new MeshStandardMaterial({ color: colour, roughness: 0.3, metalness: 0, emissive: colour, emissiveIntensity: 0.08 });
    jamMats.set(colour, m);
  }
  return m;
};
const jamLid = new MeshStandardMaterial({ color: '#c9a24a', metalness: 0.85, roughness: 0.35 });
const jamRope = new MeshStandardMaterial({ color: '#b08a5a', roughness: 0.9 });
const jamCloths = ['#d9d4c3', '#c94a4a', '#4a6fb5'].map((c) => new MeshStandardMaterial({ color: c, roughness: 0.95 }));

/** A jar of jam: real glass, a cloth cap tied with string, and the jam itself in the colour of the shelf. */
function JamJar({ x, y, h, fill, variant }: { x: number; y: number; h: number; fill: string; variant: number }) {
  const gltf = useLoader(GLTFLoader, asset('models/juice/jamjar.glb'));
  const parts = useMemo(() => {
    const out: Record<string, BufferGeometry> = {};
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => {
      if (o instanceof Mesh) out[o.name] = o.geometry.clone().applyMatrix4(o.matrixWorld);
    });
    return out;
  }, [gltf]);
  const sc = h / 2.6;
  const r = 0.9 * sc;
  const jam = useMemo(() => new Color(fill).multiplyScalar(0.7).getStyle(), [fill]);
  return (
    <group position={[x, y, -8.55]}>
      <mesh position={[0.05, 0.012, 0.06]} rotation={[-Math.PI / 2, 0, 0]} material={softShadow()} scale={[r * 3.4, r * 3.0, 1]}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      {parts.jam && <mesh geometry={parts.jam} scale={sc} material={jamMat(new Color(jam).getStyle())} />}
      {parts.jar && <mesh geometry={parts.jar} scale={sc} material={jarGlass} renderOrder={2} />}
      {parts.lid && <mesh geometry={parts.lid} scale={sc} material={jamLid} />}
      {parts.rope && <mesh geometry={parts.rope} scale={sc} material={jamRope} />}
      {parts.cloth && <mesh geometry={parts.cloth} scale={sc} material={jamCloths[variant % jamCloths.length]} />}
    </group>
  );
}

/** A real corked bottle: the glass takes the colour of what is in it, the cork stays cork. */
function Bottle({ x, y, h, glass }: { x: number; y: number; h: number; r: number; glass: string; fill: string }) {
  const gltf = useLoader(GLTFLoader, asset('models/juice/bottle.glb'));
  const parts = useMemo(() => {
    const out: { glass?: BufferGeometry; cork?: Mesh; corkGeo?: BufferGeometry } = {};
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
      if (o.name === 'cork') {
        out.cork = o;
        out.corkGeo = g;
      } else out.glass = g;
    });
    return out;
  }, [gltf]);
  const r = h * 0.14;
  return (
    <group position={[x, y, -8.55]}>
      <mesh position={[0.05, 0.012, 0.06]} rotation={[-Math.PI / 2, 0, 0]} material={softShadow()} scale={[r * 3.4, r * 3.0, 1]}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      {parts.glass && <mesh geometry={parts.glass} scale={h} material={bottleGlass(glass)} renderOrder={2} />}
      {parts.cork && parts.corkGeo && <mesh geometry={parts.corkGeo} material={parts.cork.material} scale={h} />}
    </group>
  );
}

/** A wooden crate of fruit. */
/** The skin of a citrus fruit: a field of tiny dimples, used as colour and as bump. */
function skinTexture(): CanvasTexture {
  const [c, ctx] = canvas(256, 256);
  ctx.fillStyle = '#c8c8c8';
  ctx.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 1400; k++) {
    ctx.fillStyle = `rgba(${rnd(k, 1) > 0.5 ? '255,255,255' : '60,60,60'},${0.08 + rnd(k, 2) * 0.14})`;
    ctx.beginPath();
    ctx.arc(rnd(k, 3) * 256, rnd(k, 4) * 256, 1 + rnd(k, 5) * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  return tex(c, true);
}

/** The kinds of fruit in the crates: colour, shape, and whether the skin is dimpled. */
const CRATE_FRUIT: Array<{ colour: string; squash: [number, number, number]; dimpled: boolean }> = [
  { colour: '#f08a1c', squash: [1, 0.95, 1], dimpled: true },
  { colour: '#f5cf3a', squash: [0.9, 0.82, 1.1], dimpled: true },
  { colour: '#7fb53a', squash: [1, 0.95, 1], dimpled: true },
  { colour: '#cf3a2c', squash: [1, 0.92, 1], dimpled: false },
  { colour: '#ee7a86', squash: [1, 0.95, 1], dimpled: true },
  { colour: '#e7a02a', squash: [1, 0.95, 1], dimpled: true },
];

/** A strawberry: a rounded cone with seeds, a green calyx on top. */
function strawberryTexture(): CanvasTexture {
  const [c, ctx] = canvas(128, 128);
  ctx.fillStyle = '#d4202c';
  ctx.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 90; k++) {
    ctx.fillStyle = 'rgba(255,224,120,0.95)';
    ctx.beginPath();
    ctx.ellipse(((k * 37) % 128) + rnd(k, 3) * 6, ((k * 23) % 128) + rnd(k, 4) * 6, 1.1, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return tex(c, true);
}

/** A wooden crate, heaped with fruit in staggered layers, with a soft shadow under it. */
function Crate({ x, w = 2.2, layers = 2, seed = 0, skin, shadow, content = 'fruit' }: { x: number; w?: number; layers?: number; seed?: number; skin: Texture; shadow: Material; content?: 'fruit' | 'strawberry' | 'none' }) {
  const crateGltf = useLoader(GLTFLoader, asset('models/juice/crate.glb'));
  const crateParts = useMemo(() => {
    const out: Array<{ geo: BufferGeometry; mat: Material }> = [];
    crateGltf.scene.updateMatrixWorld(true);
    crateGltf.scene.traverse((o) => {
      if (o instanceof Mesh) out.push({ geo: o.geometry.clone().applyMatrix4(o.matrixWorld), mat: o.material as Material });
    });
    return out;
  }, [crateGltf]);
  const berryMap = useMemo(() => strawberryTexture(), []);
  const berryGeo = useMemo(() => {
    const prof = [new Vector2(0.001, -1), new Vector2(0.28, -0.88), new Vector2(0.62, -0.5), new Vector2(0.88, 0.05), new Vector2(0.9, 0.45), new Vector2(0.7, 0.8), new Vector2(0.3, 0.95), new Vector2(0.001, 0.9)];
    return new LatheGeometry(prof, 16);
  }, []);
  const berryMat = useMemo(() => new MeshStandardMaterial({ map: berryMap, roughness: 0.4, envMapIntensity: 0.9 }), [berryMap]);
  const leafMat = useMemo(() => new MeshStandardMaterial({ color: '#3f8f3a', roughness: 0.6 }), []);
  const berries = useMemo(() => {
    // lying on their sides in rows, two layers: every berry stays inside the walls and below the rim
    const out: Array<{ p: [number, number, number]; r: number; rot: [number, number, number] }> = [];
    const cols = Math.max(3, Math.floor((w - 0.62) / 0.36) + 1);
    for (let l = 0; l < 2; l++)
      for (let row = 0; row < 3; row++) {
        const n = l ? cols - 1 : cols;
        for (let i = 0; i < n; i++) {
          const k = i + row * 11 + l * 29;
          const x = -((cols - 1) * 0.36) / 2 + i * 0.36 + (l ? 0.18 : 0);
          out.push({
            p: [x, 0.88 + l * 0.09, -0.26 + row * 0.26],
            r: 0.15,
            rot: [0, rnd(k, 36) * 0.5 - 0.25, Math.PI / 2 + (rnd(k, 37) - 0.5) * 0.18],
          });
        }
      }
    return out;
  }, [w]);
  const fruit = useMemo(() => {
    const out: Array<{ p: [number, number, number]; k: number; r: number; turn: number }> = [];
    if (content !== 'fruit') return out;
    const cols = Math.round(w / 0.52);
    for (let l = 0; l < layers; l++) {
      const stag = l % 2 ? 0.26 : 0;
      const n = l % 2 ? cols - 1 : cols;
      for (let row = 0; row < 2; row++)
        for (let i = 0; i < n; i++) {
          const r = 0.25 + rnd(i + row * 7 + l * 13 + seed, 6) * 0.03;
          out.push({
            p: [-w / 2 + 0.32 + i * 0.52 + stag + (rnd(i + l + seed, 8) - 0.5) * 0.04, 0.84 + l * 0.34, -0.26 + row * 0.52 + stag * (row ? -0.6 : 0.6) + (rnd(i + row + seed, 9) - 0.5) * 0.04],
            k: Math.floor(rnd(i + row * 5 + l * 11 + seed, 5) * CRATE_FRUIT.length),
            r,
            turn: rnd(i + row + l + seed, 12) * 6,
          });
        }
    }
    return out;
  }, [content, layers, seed, w]);
  const mats = useMemo(
    () =>
      CRATE_FRUIT.map((f) => {
        const m = new MeshStandardMaterial({ color: f.colour, roughness: f.dimpled ? 0.55 : 0.3, bumpMap: f.dimpled ? skin : null, bumpScale: 1.2, envMapIntensity: 0.8 });
        return m;
      }),
    [skin],
  );
  return (
    <group position={[x, FLOOR, -7.6]}>
      <mesh position={[0, 0.02, 0.05]} rotation={[-Math.PI / 2, 0, 0]} material={shadow} scale={[w * 1.5, 2.4, 1]}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      {crateParts.map((m, n) => (
        <mesh key={n} geometry={m.geo} material={m.mat} rotation={[0, Math.PI / 2, 0]} scale={[1.25, 2.5, w]} />
      ))}
      {content === 'strawberry' && (
        <mesh position={[0, 0.4, 0]}>
          <boxGeometry args={[w - 0.3, 0.66, 0.8]} />
          <meshStandardMaterial color="#3d1812" roughness={0.8} />
        </mesh>
      )}
      {content === 'strawberry' &&
        berries.map((b, n) => (
          <group key={n} position={b.p} rotation={b.rot} scale={b.r}>
            <mesh geometry={berryGeo} material={berryMat} />
            <mesh position={[0, 0.92, 0]} scale={[0.5, 0.14, 0.5]} material={leafMat}>
              <sphereGeometry args={[1, 8, 6]} />
            </mesh>
          </group>
        ))}
      {fruit.map((f, n) => (
        <mesh key={n} position={f.p} rotation={[f.turn, f.turn * 0.7, 0]} scale={[f.r * CRATE_FRUIT[f.k].squash[0], f.r * CRATE_FRUIT[f.k].squash[1], f.r * CRATE_FRUIT[f.k].squash[2]]} material={mats[f.k]}>
          <sphereGeometry args={[1, 24, 18]} />
        </mesh>
      ))}
    </group>
  );
}

function Pendant({ x, y }: { x: number; y: number }) {
  const shade = useMemo(() => [new Vector2(0.06, 0.62), new Vector2(0.28, 0.6), new Vector2(0.62, 0.2), new Vector2(0.78, 0), new Vector2(0.74, -0.02)], []);
  return (
    <group position={[x, y, -6.6]}>
      <mesh position={[0, 4, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 8, 6]} />
        <meshStandardMaterial color="#141210" />
      </mesh>
      <mesh>
        <latheGeometry args={[shade, 32]} />
        <meshStandardMaterial color="#1c1917" roughness={0.35} metalness={0.7} side={DoubleSide} />
      </mesh>
      <mesh position={[0, -0.06, 0]}>
        <sphereGeometry args={[0.22, 20, 16]} />
        <meshBasicMaterial color="#ffe0a8" />
      </mesh>
    </group>
  );
}

function woodTexture(): CanvasTexture {
  const [c, ctx] = canvas(512, 256);
  ctx.fillStyle = '#2a1d16';
  ctx.fillRect(0, 0, 512, 256);
  for (let k = 0; k < 8; k++) {
    const v = rnd(k, 21);
    ctx.fillStyle = `hsl(${20 + v * 6},${34 + v * 8}%,${14 + v * 7}%)`;
    ctx.fillRect(k * 64 + 2, 0, 60, 256);
    for (let n = 0; n < 12; n++) {
      ctx.strokeStyle = `rgba(0,0,0,${0.06 + rnd(k * 30 + n, 2) * 0.1})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      const x = k * 64 + 4 + rnd(k * 30 + n, 3) * 56;
      ctx.moveTo(x, 0);
      ctx.lineTo(x + (rnd(k * 30 + n, 4) - 0.5) * 6, 256);
      ctx.stroke();
    }
  }
  return tex(c, true);
}

function vignetteTexture(): CanvasTexture {
  const [c, ctx] = canvas(8, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(10,6,4,0.78)');
  g.addColorStop(0.45, 'rgba(10,6,4,0.18)');
  g.addColorStop(1, 'rgba(10,6,4,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 8, 256);
  return tex(c);
}

// Jars, bottles and glasses, sorted along a shelf by colour like a real back bar: lemon, orange, tomato, berry, lime.
const SHELF_COLOURS = ['#f2d36b', '#f2a33a', '#e4513f', '#d65a7a', '#9bb27a', '#6aa84f'];
const LIDS = ['#b9bcc0', '#3a2b20', '#c28a4a'];

function Bar({ fadeRef, accent, fruit }: { fadeRef: MutableRefObject<number>; accent: string; fruit: FruitId }) {
  const group = useRef<Group>(null);
  const mats = useRef<Array<{ m: Material; base: number }>>([]);
  const chalk = useMemo(() => chalkTexture(accent, fruit), [accent, fruit]);
  const glow = useMemo(() => glowTexture(), []);
  const wood = useMemo(() => {
    const t = woodTexture();
    t.repeat.set(16, 1.1);
    return t;
  }, []);
  const vig = useMemo(() => vignetteTexture(), []);
  const skin = useMemo(() => skinTexture(), []);
  const shadowMat = useFlatShadow();
  const wire = useMemo(() => {
    const pts: Vector3[] = [];
    for (let k = 0; k <= 40; k++) {
      const u = k / 40;
      const seg4 = (u * 5) % 1;
      pts.push(new Vector3(-12 + u * 38, 5.95 - 0.55 * Math.sin(seg4 * Math.PI), -7.7));
    }
    return pts;
  }, []);
  const wireGeo = useMemo(() => new TubeGeometry(new CatmullRomCurve3(wire), 200, 0.012, 5, false), [wire]);
  // the shelves: lists of things standing on them, spaced evenly, colour running along the shelf
  const shelves = useMemo(() => {
    const make = (x0: number, x1: number, y: number, seed: number) => {
      const out: Array<{ kind: 'jar' | 'bottle' | 'jam'; x: number; y: number; h: number; r: number; fill: string; lid: string; lvl: number; name: string }> = [];
      let x = x0 + 0.7;
      let n = 0;
      for (;;) {
        const u = (x - x0) / (x1 - x0);
        const ci = Math.min(SHELF_COLOURS.length - 1, Math.floor(u * SHELF_COLOURS.length));
        const col = SHELF_COLOURS[ci];
        const bottle = (n + seed) % 3 === 1;
        if (n > 60) break;
        const jam = !bottle && (n + seed) % 4 === 2;
        const h = bottle ? 1.5 + rnd(n + seed, 2) * 0.4 : jam ? 1.0 + rnd(n + seed, 3) * 0.4 : 0.75 + rnd(n + seed, 3) * 1.2;
        const r = bottle ? 0.14 * h : jam ? 0.34 * h : 0.29 * h;
        if (x + r > x1 - 0.25) break;
        out.push({ kind: bottle ? 'bottle' : jam ? 'jam' : 'jar', x, y: y + 0.08, h, r, fill: col, lid: LIDS[(n + seed) % 3], lvl: 0.55 + rnd(n + seed, 7) * 0.22, name: shelfNames()[ci][(n + seed) % 3] });
        x += r * 2 + 0.42;
        n++;
      }
      return out;
    };
    return [make(-10.6, -3.6, 2.2, 0), make(3.6, 10.6, 2.2, 1), make(11.8, 24.6, 2.2, 2)];
  }, []);
  useEffect(() => {
    const list: Array<{ m: Material; base: number }> = [];
    group.current?.traverse((o) => {
      const m = (o as Mesh).material as Material | Material[] | undefined;
      (Array.isArray(m) ? m : m ? [m] : []).forEach((mm) => {
        mm.transparent = true;
        list.push({ m: mm, base: mm.opacity });
      });
    });
    mats.current = list;
  }, []);
  useFrame(() => {
    const o = fadeRef.current;
    if (group.current) group.current.visible = o > 0.01;
    mats.current.forEach(({ m, base }) => {
      m.opacity = base * o;
    });
  });
  const bulbs = useMemo(() => wire.filter((_, k) => k % 2 === 1), [wire]);
  const lampXs = [-6.6, 6.6, 15, 23];
  return (
    <group ref={group}>
      {/* dark wood panelling below the shelves, with a rail on top, like the front of a bar */}
      <mesh position={[10, FLOOR + 1.2, -8.92]}>
        <planeGeometry args={[110, 2.4]} />
        <meshStandardMaterial map={wood} roughness={0.7} />
      </mesh>
      <mesh position={[10, FLOOR + 2.45, -8.8]}>
        <boxGeometry args={[110, 0.14, 0.3]} />
        <meshStandardMaterial color={WOOD} roughness={0.6} />
      </mesh>
      {/* the foot of the wall is darker, where the counter shuts the light out */}
      <mesh position={[10, FLOOR + 1.1, -8.86]} rotation={[0, 0, Math.PI]}>
        <planeGeometry args={[110, 2.2]} />
        <meshBasicMaterial map={vig} transparent opacity={0.7} depthWrite={false} fog={false} />
      </mesh>
      {/* the chalkboard, in the middle of the wall, between the two shelves */}
      <group position={[0, 3.05, -8.7]}>
        <mesh>
          <boxGeometry args={[5.4, 3.3, 0.14]} />
          <meshStandardMaterial color={WOOD} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0, 0.08]}>
          <planeGeometry args={[5.0, 2.9]} />
          <meshStandardMaterial map={chalk} roughness={0.95} />
        </mesh>
      </group>
      {/* the shelves, each with a row of jars and bottles sorted by colour */}
      <Shelf x={-7.1} y={2.2} w={7.4} />
      <Shelf x={7.1} y={2.2} w={7.4} />
      <Shelf x={18.2} y={2.2} w={13.4} />
      {shelves.flat().map((it, n) =>
        it.kind === 'jam' ? <JamJar key={n} x={it.x} y={it.y} h={it.h} fill={it.fill} variant={n} /> : it.kind === 'jar' ? <Jar key={n} x={it.x} y={it.y} h={it.h} r={it.r} fill={it.fill} lid={it.lid} lvl={it.lvl} variant={n} name={it.name} /> : <Bottle key={n} x={it.x} y={it.y} h={it.h} r={it.r} glass={it.fill} fill={it.fill} />,
      )}
      {/* a second shelf of plates on the right, standing in a neat row */}
      <Shelf x={18.2} y={4.9} w={13.4} />
      {Array.from({ length: 10 }, (_, n) => 12.6 + n * 1.2).map((px, n) => (
        <mesh key={px} position={[px, 5.58, -8.5]}>
          <cylinderGeometry args={[0.6, 0.6, 0.08, 32]} />
          <meshStandardMaterial color={n % 2 ? '#2f7f86' : '#efe7d6'} roughness={0.35} />
        </mesh>
      ))}
      {/* crates of fruit on the counter, at the two ends of the bar */}
      <Crate x={-8.8} w={2.6} content="none" skin={skin} shadow={shadowMat} />
      <Crate x={-5.7} w={2.4} content="strawberry" skin={skin} shadow={shadowMat} />
      <Crate x={20.6} w={2.6} content="strawberry" skin={skin} shadow={shadowMat} />
      {/* pendant lamps, evenly spaced along the room */}
      {lampXs.map((lx, n) => (
        <Pendant key={lx} x={lx} y={4.7 + (n % 2) * 0.3} />
      ))}
      {/* a string of lights */}
      <mesh geometry={wireGeo}>
        <meshStandardMaterial color="#141210" />
      </mesh>
      {bulbs.map((b, n) => (
        <group key={n} position={[b.x, b.y - 0.08, b.z]}>
          <mesh>
            <sphereGeometry args={[0.075, 12, 10]} />
            <meshBasicMaterial color="#ffe0a8" />
          </mesh>
          <mesh scale={0.9}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial map={glow} transparent opacity={0.55} depthWrite={false} fog={false} />
          </mesh>
        </group>
      ))}
      {/* a warm pool of light on the wall under each lamp */}
      {lampXs.map((lx) => (
        <mesh key={lx} position={[lx, 3.4, -8.88]}>
          <planeGeometry args={[7, 7]} />
          <meshBasicMaterial map={glow} transparent opacity={0.4} depthWrite={false} fog={false} />
        </mesh>
      ))}
      {/* the room falls into shadow towards the ceiling, which pulls the eye to the counter */}
      <mesh position={[10, 5.2, -8.4]}>
        <planeGeometry args={[110, 14]} />
        <meshBasicMaterial map={vig} transparent depthWrite={false} fog={false} />
      </mesh>
    </group>
  );
}

function Backdrop({ accent, fruit, tRef }: { accent: string; fruit: FruitId; tRef: MutableRefObject<number> }) {
  const wallMat = useRef<MeshStandardMaterial>(null);
  const fade = useRef(0);
  const counterMat = useRef<MeshStandardMaterial>(null);
  const wall = useMemo(() => {
    const t = brickTexture();
    t.repeat.set(11, 3.4);
    return t;
  }, []);
  const counter = useMemo(() => {
    const t = counterTexture();
    t.repeat.set(4, 6);
    return t;
  }, []);
  const pool = useMemo(() => glowTexture(), []);
  const fog = useMemo(() => new Color('#2c221b').lerp(new Color(accent), 0.03), [accent]);
  useFrame(() => {
    // the studio comes up out of the page while the fruit falls
    const o = easeInOut(seg(tRef.current, 0.1, T_HIT + 0.3));
    fade.current = o;
    if (wallMat.current) wallMat.current.opacity = o;
    if (counterMat.current) counterMat.current.opacity = o;
  });
  return (
    <>
      <fog attach="fog" args={[fog, 11, 40]} />
      <mesh position={[10, 5, -9]}>
        <planeGeometry args={[110, 17]} />
        <meshStandardMaterial ref={wallMat} map={wall} bumpMap={wall} bumpScale={0.8} color="#b09c92" roughness={0.95} transparent opacity={0} />
      </mesh>
      <Bar fadeRef={fade} accent={accent} fruit={fruit} />
      <mesh position={[10, FLOOR, -6]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[110, 52]} />
        <meshStandardMaterial ref={counterMat} map={counter} roughness={0.42} envMapIntensity={0.7} transparent opacity={0} />
      </mesh>
      {/* warm pools of light on the counter, under the lamps */}
      {[-6.6, 6.6, 15, 23].map((px) => (
        <mesh key={px} position={[px, FLOOR + 0.012, -3.4]} rotation={[-Math.PI / 2, 0, 0]} scale={[7, 5, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={pool} transparent opacity={0.12} depthWrite={false} blending={AdditiveBlending} fog={false} />
        </mesh>
      ))}
      <Dust fadeRef={fade} />
    </>
  );
}

// ───────────────────────────── scene A: the board ─────────────────────────────
/** A spray of juice: small drops fly out from a point, stretched along their path, fall back, and leave a stain where they land. */
function Spray({ tRef, t0, origin, count, speed, spread, accent, life }: { tRef: MutableRefObject<number>; t0: number; origin: Vector3; count: number; speed: number; spread: Vector3; accent: string; life: number }) {
  const refs = useRef<Array<Mesh | null>>([]);
  const stains = useRef<Array<Mesh | null>>([]);
  const drops = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        // a crown: thrown outward from where the fruit lands, and up, and straight away
        const a = rnd(i, 1) * Math.PI * 2;
        const r = speed * (0.25 + rnd(i, 2) * 0.95) * (0.6 + 0.4 * rnd(i, 7));
        const v = new Vector3(Math.cos(a) * r * (spread.x / 4.4 + 0.4), speed * (0.35 + rnd(i, 3) * 0.9), Math.sin(a) * r * (spread.z / 2.6) * 0.8);
        const land = (v.y + Math.sqrt(v.y * v.y + 2 * G * Math.max(0, origin.y - BOARD_TOP))) / G;
        const d = rnd(i, 5) * 0.03;
        const sz = 0.009 + Math.pow(rnd(i, 4), 3) * 0.04; // mostly fine spray, a few real drops
        return { v, s: sz, d, land: land + d, lx: origin.x + v.x * land, lz: origin.z + v.z * land, big: 1.4 + rnd(i, 6) * 1.6 };
      }),
    [count, speed, spread, origin],
  );
  const q = useMemo(() => new Quaternion(), []);
  const up = useMemo(() => new Vector3(0, 1, 0), []);
  const vel = useMemo(() => new Vector3(), []);
  useFrame(() => {
    const t = tRef.current - t0;
    drops.forEach((d, i) => {
      // the stain: it appears where the drop hit the board and stays
      const st = stains.current[i];
      if (st) {
        const sa = t - d.land;
        const onBoard = Math.abs(d.lx) < 3.0 && Math.abs(d.lz) < 1.55;
        st.visible = sa > 0 && onBoard;
        if (st.visible) {
          const grow = 1 - Math.exp(-sa * 14);
          st.position.set(d.lx, BOARD_TOP + 0.004, d.lz);
          st.scale.set(d.s * d.big * 1.5 * grow, d.s * d.big * 0.9 * grow, 1);
        }
      }
      const m = refs.current[i];
      if (!m) return;
      const tau = t - d.d;
      const alive = tau > 0 && tau < life;
      m.visible = alive;
      if (!alive) return;
      const y = origin.y + d.v.y * tau - 0.5 * G * tau * tau;
      if (y < BOARD_TOP && tau > 0.15) {
        m.visible = false;
        return;
      }
      m.position.set(origin.x + d.v.x * tau, y, origin.z + d.v.z * tau);
      vel.set(d.v.x, d.v.y - G * tau, d.v.z);
      const sp = vel.length();
      q.setFromUnitVectors(up, vel.normalize());
      m.quaternion.copy(q);
      m.scale.set(d.s, d.s * (1 + sp * 0.1), d.s);
    });
  });
  return (
    <>
      {drops.map((_, i) => (
        <group key={i}>
          <mesh
            ref={(el) => {
              refs.current[i] = el;
            }}
            visible={false}
          >
            <sphereGeometry args={[1, 10, 10]} />
            <meshPhysicalMaterial color={accent} roughness={0.04} clearcoat={1} clearcoatRoughness={0.02} emissive={accent} emissiveIntensity={0.18} envMapIntensity={2} transparent opacity={0.85} />
          </mesh>
          <mesh
            ref={(el) => {
              stains.current[i] = el;
            }}
            rotation={[-Math.PI / 2, 0, 0]}
            visible={false}
            renderOrder={1}
          >
            <circleGeometry args={[1, 14]} />
            <meshBasicMaterial color={accent} transparent opacity={0.55} depthWrite={false} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-3} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** Size and centre of the cut face, taken from the fruit's own vertices near the middle, so a leaf or a stalk cannot make the disc wider than the fruit. */
function sectionOf(body: Object3D) {
  const px: number[] = [];
  const py: number[] = [];
  const pz: number[] = [];
  const v = new Vector3();
  body.updateWorldMatrix(true, true);
  body.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const pos = o.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      px.push(v.x);
      py.push(v.y);
      pz.push(v.z);
    }
  });
  const sorted = [...px].sort((a, b) => a - b);
  const cx = sorted[Math.floor(sorted.length / 2)];
  const w = sorted[sorted.length - 1] - sorted[0];
  const ys: number[] = [];
  const zs: number[] = [];
  px.forEach((x, i) => {
    if (Math.abs(x - cx) < w * 0.04) {
      ys.push(py[i]);
      zs.push(pz[i]);
    }
  });
  ys.sort((a, b) => a - b);
  zs.sort((a, b) => a - b);
  const pick = (a: number[], f: number) => a[Math.min(a.length - 1, Math.max(0, Math.floor(a.length * f)))];
  const y0 = pick(ys, 0.015);
  const y1 = pick(ys, 0.985);
  const z0 = pick(zs, 0.015);
  const z1 = pick(zs, 0.985);
  return { cx, cy: (y0 + y1) / 2, cz: (z0 + z1) / 2, ry: (y1 - y0) / 2, rz: (z1 - z0) / 2 };
}

function BoardScene({ fruit, data, tRef }: { fruit: FruitId; data: FruitExport; tRef: MutableRefObject<number> }) {
  const gltf = useLoader(GLTFLoader, modelUrl(fruit));
  const boardGltf = useLoader(GLTFLoader, asset('models/juice/board.glb'));
  const phys = PHYS[fruit];
  const shadowMat = useFlatShadow();
  const boardModel = useMemo(() => {
    const m = cloneModel(boardGltf.scene);
    m.traverse((o) => {
      if (o instanceof Mesh) (o.material as MeshStandardMaterial).envMapIntensity = 0.55;
    });
    return m;
  }, [boardGltf]);
  const planeL = useMemo(() => new Plane(new Vector3(-1, 0, 0), 0), []);
  const planeR = useMemo(() => new Plane(new Vector3(1, 0, 0), 0), []);

  // The fruit is two copies, each clipped by its own plane through the middle; together they are the whole fruit, as the visitor left it.
  const sides = useMemo(() => {
    const build = (plane: Plane) => {
      const holder = new Group();
      const roll = new Group();
      const body = prepareFruit(gltf.scene);
      body.traverse((o) => {
        if (o instanceof Mesh) {
          o.material = (o.material as MeshStandardMaterial).clone();
          (o.material as MeshStandardMaterial).clippingPlanes = [plane];
        }
      });
      const turn = new Group();
      turn.quaternion.copy(data.quaternion);
      turn.add(body);
      data.decals.forEach((d) => {
        const m = new Mesh(
          d.geometry,
          new MeshStandardMaterial({ map: d.texture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 - d.order, polygonOffsetUnits: -4 - d.order, roughness: 0.5, clippingPlanes: [plane] }),
        );
        m.renderOrder = d.order;
        turn.add(m);
      });
      roll.add(turn);
      holder.add(roll);
      return { holder, roll, body };
    };
    const left = build(planeL);
    const right = build(planeR);
    left.holder.updateMatrixWorld(true);
    const bodyBox = new Box3().setFromObject(left.body, true);
    const sec = sectionOf(left.body);
    START.originY = BOARD_TOP - bodyBox.min.y;
    return { left, right, minY: bodyBox.min.y, height: bodyBox.max.y - bodyBox.min.y, cx: sec.cx };
  }, [data, gltf, planeL, planeR]);

  const boardRef = useRef<Group>(null);
  const shadow = useRef<Mesh>(null);
  const origin = useMemo(() => new Vector3(0, BOARD_TOP + 0.18, 0), []);
  const spread = useMemo(() => new Vector3(4.4, 0, 2.6), []);

  useFrame(() => {
    const t = tRef.current;
    // let go from high above the board: it falls faster and faster, and bursts where it lands
    const k = t < T_HIT ? t / T_HIT : 1;
    const fall = t < T_HIT ? FALL_H * (1 - k * k) : 0;
    const live = t < T_HIT;
    const since = t - T_HIT;
    ([sides.left, sides.right] as const).forEach((side, i) => {
      side.holder.visible = live;
      // it starts exactly as the page had it: no turn, no change of size. Once the page's stickers have gone up and it
      // is really falling, it shrinks little by little, from the top down to the board, so it does not drop as a giant.
      const u = seg(k, 0.06, 1);
      const sc = 1 - 0.36 * (u * u * u * (u * (u * 6 - 15) + 10)); // smootherstep: no visible start or stop, only a steady easing down
      side.holder.scale.setScalar(sc);
      side.holder.position.set(0, BOARD_TOP + fall - sides.minY * sc, 0);
      side.holder.rotation.z = 0;
      const plane = i === 0 ? planeL : planeR;
      const nx = i === 0 ? -1 : 1;
      plane.normal.set(nx, 0, 0);
      plane.constant = 0;
    });
    if (boardRef.current) {
      boardRef.current.rotation.z = -boardTilt(t);
      boardRef.current.position.y = FLOOR - (since > 0 ? 0.07 * phys.weight * Math.exp(-since * 8) * Math.abs(Math.cos(since * 12)) : 0);
    }
    if (shadow.current) {
      shadow.current.visible = live;
      shadow.current.position.set(0, BOARD_TOP + 0.004, 0);
      const near = 1 - fall / FALL_H;
      const s = (1.5 + sides.height * 0.5) * (0.45 + 0.55 * near);
      shadow.current.scale.set(s * 1.5, s * 0.9, 1);
      (shadow.current.material as MeshBasicMaterial).opacity = 0.85 * Math.pow(near, 1.6);
    }
  });

  return (
    <group position={[X_A, 0, 0]}>
      {/* the bamboo board: 6.4 units long, 0.34 thick, its handle slot to the left; it tips about its right edge and carries the stains with it */}
      <group ref={boardRef} position={[EDGE, FLOOR, 0]}>
        <group position={[-EDGE, 0, 0]}>
          <group scale={[6.4, 7.2, 6.4]}>
            <primitive object={boardModel} />
          </group>
          <group position={[0, -FLOOR, 0]}>
            <Spray tRef={tRef} t0={T_HIT} origin={origin} count={150} speed={3.2} spread={spread} accent={JUICE[fruit]} life={1.3} />
          </group>
        </group>
      </group>
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} material={shadowMat} renderOrder={1}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      <primitive object={sides.left.holder} />
      <primitive object={sides.right.holder} />
      <Pieces fruit={fruit} tRef={tRef} />
    </group>
  );
}

// ───────────────────────────── the pieces: real wedges and slices of fruit, and ice ─────────────────────────────
interface Piece {
  ice: boolean;
  /** when it appears (at the burst) */
  ts: number;
  /** when it leaves the board and starts flying / falling */
  t0: number;
  /** the simulated life of the piece on the board: x y z qx qy qz qw for every step */
  frames: Float32Array | null;
  /** where and how it was lying when it left the board */
  exitPos: Vector3;
  exitQ: Quaternion;
  /** where it lands in the jug */
  ox: number;
  oz: number;
  rest: number;
  spin: [number, number, number];
  ang: number;
}

const FLY = 0.8;
const DROP = 0.5;
const MOUTH_Y = FLOOR + 22.7 * S_B + 0.55;
const SPAWN_Y = BOARD_TOP + 1.05;
const STEP = 1 / 120;
const SETTLE = 2.4; // seconds after the burst, by when every wedge lies still
const FLY_GAP = 0.22; // the wedges go over to the blender one at a time, this far apart

/**
 * The burst, as a real rigid-body simulation: every wedge is a convex solid with its own weight, it lands on the board, bounces, skids,
 * rolls onto a flat side and lies still. Later the board tips and the wedges slide off its edge. The whole thing is run once, ahead of
 * time, and played back, so the film can be scrubbed and always looks the same.
 */
function simulateWedges(hulls: Float32Array[], count: number, sz: number, restitution: number, originY: number) {
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -18, 0) });
  (world.solver as unknown as { iterations: number }).iterations = 14;
  const wedgeMat = new CANNON.Material('wedge');
  const boardMat = new CANNON.Material('board');
  world.addContactMaterial(new CANNON.ContactMaterial(wedgeMat, boardMat, { friction: 0.2, restitution: restitution * 0.55 }));
  world.addContactMaterial(new CANNON.ContactMaterial(wedgeMat, wedgeMat, { friction: 0.3, restitution: 0.08 }));
  const half = new CANNON.Vec3(3.2, 0.17, 2.13);
  const board = new CANNON.Body({ type: CANNON.Body.KINEMATIC, mass: 0, material: boardMat });
  board.addShape(new CANNON.Box(half));
  world.addBody(board);
  const pose = (t: number) => {
    const th = -boardTilt(t);
    const dx = -EDGE;
    const dy = half.y;
    return { x: EDGE + Math.cos(th) * dx - Math.sin(th) * dy, y: FLOOR + Math.sin(th) * dx + Math.cos(th) * dy, th };
  };
  const p0 = pose(T_HIT);
  board.position.set(p0.x, p0.y, 0);
  board.quaternion.setFromEuler(0, 0, p0.th);

  // one convex shape per kind of piece, from the points on its surface
  const shapes = hulls.map((pts) => {
    const v: Vector3[] = [];
    for (let k = 0; k < pts.length; k += 3) v.push(new Vector3(pts[k] * sz, pts[k + 1] * sz, pts[k + 2] * sz));
    const g = new ConvexGeometry(v);
    const pos = g.getAttribute('position');
    const verts: CANNON.Vec3[] = [];
    const index = new Map<string, number>();
    const faces: number[][] = [];
    const idxOf = (n: number) => {
      const key = `${pos.getX(n).toFixed(4)},${pos.getY(n).toFixed(4)},${pos.getZ(n).toFixed(4)}`;
      let at = index.get(key);
      if (at === undefined) {
        at = verts.length;
        index.set(key, at);
        verts.push(new CANNON.Vec3(pos.getX(n), pos.getY(n), pos.getZ(n)));
      }
      return at;
    };
    for (let n = 0; n < pos.count; n += 3) faces.push([idxOf(n), idxOf(n + 1), idxOf(n + 2)]);
    return new CANNON.ConvexPolyhedron({ vertices: verts, faces });
  });

  const bodies: CANNON.Body[] = [];
  for (let i = 0; i < count; i++) {
    const a = i * 2.399963 + 0.4;
    const sp = 1.4 + rnd(i, 1) * 2.0;
    const b = new CANNON.Body({ mass: 0.6, material: wedgeMat, linearDamping: 0.05, angularDamping: 0.3 });
    b.addShape(shapes[i % shapes.length]);
    b.position.set(Math.cos(a) * 0.7, originY + 0.2 + (i % 3) * 0.55, Math.sin(a) * 0.5);
    b.quaternion.setFromEuler(rnd(i, 2) * 6.28, rnd(i, 3) * 6.28, rnd(i, 4) * 6.28);
    b.velocity.set(Math.cos(a) * sp, 1.5 + rnd(i, 5) * 2.2, Math.sin(a) * sp * 0.6);
    b.angularVelocity.set((rnd(i, 6) - 0.5) * 10, (rnd(i, 7) - 0.5) * 10, (rnd(i, 8) - 0.5) * 10);
    world.addBody(b);
    bodies.push(b);
  }

  // the counter under the board, for anything that is knocked off it
  const ground = new CANNON.Body({ type: CANNON.Body.STATIC, mass: 0, shape: new CANNON.Plane() });
  ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  ground.position.set(0, FLOOR, 0);
  world.addBody(ground);

  const steps = Math.ceil(SETTLE / STEP);
  const frames = bodies.map(() => new Float32Array(steps * 7));
  for (let k = 0; k < steps; k++) {
    world.step(STEP);
    bodies.forEach((b, i) => {
      const f = frames[i];
      f[k * 7] = b.position.x;
      f[k * 7 + 1] = b.position.y;
      f[k * 7 + 2] = b.position.z;
      f[k * 7 + 3] = b.quaternion.x;
      f[k * 7 + 4] = b.quaternion.y;
      f[k * 7 + 5] = b.quaternion.z;
      f[k * 7 + 6] = b.quaternion.w;
    });
  }
  return bodies.map((_, i) => {
    const f = frames[i];
    const k = steps - 1;
    return { frames: f, exitPos: new Vector3(f[k * 7], f[k * 7 + 1], f[k * 7 + 2]), exitQ: new Quaternion(f[k * 7 + 3], f[k * 7 + 4], f[k * 7 + 5], f[k * 7 + 6]) };
  });
}

type WedgeSim = ReturnType<typeof simulateWedges>;
/** Simulated ahead of time, while the visitor is still putting stickers on, so nothing has to be computed when the button is pressed. */
const wedgeCache = new Map<string, WedgeSim>();

/** The pieces of a fruit model: baked into world space, scaled to one unit, and each centred on the middle of its own solid. */
function bakePieces(scene: Object3D) {
  const meshes: Mesh[] = [];
  scene.updateWorldMatrix(true, true);
  scene.traverse((o) => {
    if (o instanceof Mesh) meshes.push(o);
  });
  const baked = meshes.map((m) => m.geometry.clone().applyMatrix4(m.matrixWorld));
  const box = new Box3();
  baked.forEach((g) => {
    g.computeBoundingBox();
    if (g.boundingBox) box.union(g.boundingBox);
  });
  const size = box.getSize(new Vector3());
  const unit = 1 / Math.max(size.x, size.y, size.z, 1e-6);
  baked.forEach((g) => {
    g.scale(unit, unit, unit);
    g.center();
    const pos = g.getAttribute('position');
    const mid = new Vector3();
    const t = new Vector3();
    for (let k = 0; k < pos.count; k++) mid.add(t.fromBufferAttribute(pos, k));
    mid.divideScalar(pos.count);
    g.translate(-mid.x, -mid.y, -mid.z);
  });
  return { meshes, geoms: baked };
}

function hullPoints(g: BufferGeometry) {
  const pos = g.getAttribute('position');
  const step = Math.max(1, Math.floor(pos.count / 110));
  const out: number[] = [];
  for (let k = 0; k < pos.count; k += step) out.push(pos.getX(k), pos.getY(k), pos.getZ(k));
  return new Float32Array(out);
}

const qa = new Quaternion();
const qb = new Quaternion();
const eu = new Euler();
const vp = new Vector3();

function Pieces({ fruit, tRef }: { fruit: FruitId; tRef: MutableRefObject<number> }) {
  const phys = PHYS[fruit];
  const fruitGltf = useLoader(GLTFLoader, asset(`models/juice/${phys.file}.glb`));
  const iceGltf = useLoader(GLTFLoader, asset('models/juice/ice.glb'));
  const refs = useRef<Array<Group | null>>([]);

  // one template per kind of piece, centred on its own middle, with a juicy shine
  const baked = useMemo(() => bakePieces(fruitGltf.scene), [fruitGltf]);
  const templates = useMemo(
    () =>
      baked.meshes.map((m, idx) => {
        const c = new Mesh(baked.geoms[idx], m.material);
        const mat = (m.material as MeshStandardMaterial).clone();
        mat.envMapIntensity = 0.7;
        mat.roughness = 0.38;
        if (mat.map) {
          mat.emissiveMap = mat.map;
          mat.emissive = new Color('#ffffff');
          mat.emissiveIntensity = 0.28;
        }
        c.material = mat;
        return c;
      }),
    [baked],
  );
  const hulls = useMemo(() => baked.geoms.map(hullPoints), [baked]);
  const iceTemplate = useMemo(() => {
    let found: Mesh | null = null;
    iceGltf.scene.traverse((o) => {
      if (o instanceof Mesh && !found) found = o;
    });
    const m = (found as unknown as Mesh).clone();
    const old = m.material as MeshStandardMaterial;
    m.material = new MeshPhysicalMaterial({ map: old.map, color: '#eef6ff', transparent: true, opacity: 0.58, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 2.2, depthWrite: false, side: DoubleSide });
    return m;
  }, [iceGltf]);

  const items = useMemo<Piece[]>(() => {
    const out: Piece[] = [];
    const sim = wedgeCache.get(fruit) ?? simulateWedges(hulls, phys.pieces, phys.size, phys.e, SPAWN_Y);
    // the one nearest the blender goes first, then the next: one at a time
    const order = sim.map((_, i) => i).sort((a, b) => sim[b].exitPos.x - sim[a].exitPos.x);
    const rank = new Map(order.map((idx, r) => [idx, r]));
    for (let i = 0; i < phys.pieces; i++) {
      // spread across the whole floor of the jug like seeds on a sunflower, so it fills evenly
      const ang = i * 2.399963;
      const rad = 0.1 + 0.3 * Math.sqrt((i + 0.5) / (phys.pieces + 5));
      out.push({
        ice: false,
        ts: T_HIT,
        t0: T_PAN_B + 0.35 + (rank.get(i) ?? i) * FLY_GAP,
        frames: sim[i].frames,
        exitPos: sim[i].exitPos,
        exitQ: sim[i].exitQ,
        ox: Math.cos(ang) * rad,
        oz: Math.sin(ang) * rad,
        rest: 0.32 + (i % 3) * 0.2,
        spin: [(rnd(i, 3) - 0.5) * 9, (rnd(i, 4) - 0.5) * 9, (rnd(i, 5) - 0.5) * 9],
        ang,
      });
    }
    for (let k = 0; k < 5; k++) {
      const ang = (phys.pieces + k) * 2.399963;
      const radI = 0.1 + 0.3 * Math.sqrt((phys.pieces + k + 0.5) / (phys.pieces + 5));
      out.push({
        ice: true,
        ts: 0,
        t0: T_PAN_B + 0.9 + k * 0.2,
        frames: null,
        exitPos: new Vector3(EDGE, BOARD_TOP, 0),
        exitQ: new Quaternion().setFromEuler(new Euler(k * 0.9, k * 1.7, k * 0.4)),
        ox: Math.cos(ang) * radI,
        oz: Math.sin(ang) * radI,
        rest: 0.3 + (k % 3) * 0.2,
        spin: [1.4, 2.1, 0.8],
        ang,
      });
    }
    // they fall one after the other onto the pile: each comes to rest on the floor or on whatever lies under it, so nothing hangs
    const placed: Array<{ x: number; z: number; y: number; r: number }> = [];
    [...out.keys()]
      .sort((a, b) => out[a].t0 - out[b].t0)
      .forEach((idx) => {
        const it = out[idx];
        const r = it.ice ? 0.09 : 0.15;
        let y = r;
        placed.forEach((q) => {
          const d = Math.hypot(it.ox - q.x, it.oz - q.z);
          if (d < r + q.r) y = Math.max(y, q.y + Math.sqrt((r + q.r) ** 2 - d * d));
        });
        placed.push({ x: it.ox, z: it.oz, y, r });
        it.rest = y - 0.06 + 0.1;
      });
    return out;
  }, [hulls, fruit, phys.pieces, phys.size, phys.e]);

  // Every wedge has a shadow of its own on the board: an oval that follows the wedge's outline as it tumbles, wide and faint
  // while the wedge is in the air, tight and dark once it lies down.
  const shadows = useRef<Array<Mesh | null>>([]);
  const shadowMats = useMemo(() => {
    const map = makeShadowTexture();
    return items.map(() => new MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  }, [items]);
  const outline = useMemo(() => hulls.map((h) => Array.from({ length: h.length / 3 }, (_, i) => new Vector3(h[i * 3], h[i * 3 + 1], h[i * 3 + 2]))), [hulls]);
  const castShadow = (i: number, g: Group, sz: number) => {
    const m = shadows.current[i];
    if (!m) return;
    const pts = outline[i % outline.length];
    // the outline seen from above: its middle, its long direction and how far it reaches along and across it
    let low = Infinity;
    let mx = 0;
    let mz = 0;
    let xx = 0;
    let zz = 0;
    let xz = 0;
    pts.forEach((p) => {
      vp.copy(p).multiplyScalar(sz).applyQuaternion(g.quaternion);
      low = Math.min(low, vp.y);
      mx += vp.x;
      mz += vp.z;
      xx += vp.x * vp.x;
      zz += vp.z * vp.z;
      xz += vp.x * vp.z;
    });
    const n = pts.length;
    mx /= n;
    mz /= n;
    xx = xx / n - mx * mx;
    zz = zz / n - mz * mz;
    xz = xz / n - mx * mz;
    const turn = 0.5 * Math.atan2(2 * xz, xx - zz);
    const mean = (xx + zz) / 2;
    const off = Math.hypot((xx - zz) / 2, xz);
    const long = Math.sqrt(mean + off) * 4.7;
    const wide = Math.sqrt(Math.max(0.002, mean - off)) * 4.7;
    const x = g.position.x + mx;
    const z = g.position.z + mz;
    const onBoard = Math.abs(x) < EDGE + 0.05 && Math.abs(z) < 2.1;
    const ground = onBoard ? BOARD_TOP : FLOOR;
    const high = Math.max(0, g.position.y + low - ground);
    const soft = 1 + high * 0.7;
    m.visible = true;
    // the lamp hangs a little in front, so the shadow slips back as the wedge rises
    m.position.set(x - high * 0.08, ground + 0.006 + i * 0.0004, z - high * 0.2 + 0.02);
    m.rotation.set(-Math.PI / 2, 0, -turn);
    m.scale.set(long * soft, wide * soft, 1);
    shadowMats[i].opacity = 0.95 / (1 + high * high * 5 + high * 1.6);
  };

  useFrame(() => {
    const t = tRef.current;
    const shake = seg(t, T_BLEND0, T_BLEND0 + 0.3) * (1 - seg(t, T_BLEND1 - 0.3, T_BLEND1));
    items.forEach((it, i) => {
      const g = refs.current[i];
      if (!g) return;
      const sh = shadows.current[i];
      if (sh) sh.visible = false;
      // blended: it is drawn round the blades, grinding smaller, until the juice has it
      const u = seg(t, T_BLEND0 + (it.ice ? 0.55 : 0.1) + (i % 7) * 0.09, T_BLEND1 - 0.2);
      if (t < (it.ice ? it.t0 : it.ts) || u >= 1) {
        g.visible = false;
        return;
      }
      g.visible = true;
      const sz = it.ice ? 0.5 : phys.size;
      if (!it.ice && t < it.t0 && it.frames) {
        // on the board: played back from the simulation
        const n = it.frames.length / 7;
        const kf = MathUtils.clamp((t - it.ts) / STEP, 0, n - 1);
        const k0 = Math.floor(kf);
        const k1 = Math.min(n - 1, k0 + 1);
        const f = kf - k0;
        const a = it.frames;
        g.position.set(MathUtils.lerp(a[k0 * 7], a[k1 * 7], f), MathUtils.lerp(a[k0 * 7 + 1], a[k1 * 7 + 1], f), MathUtils.lerp(a[k0 * 7 + 2], a[k1 * 7 + 2], f));
        qa.set(a[k0 * 7 + 3], a[k0 * 7 + 4], a[k0 * 7 + 5], a[k0 * 7 + 6]);
        qb.set(a[k1 * 7 + 3], a[k1 * 7 + 4], a[k1 * 7 + 5], a[k1 * 7 + 6]);
        g.quaternion.copy(qa).slerp(qb, f);
        g.scale.setScalar(sz);
        castShadow(i, g, sz);
        return;
      }
      const restY = JUG_FLOOR + 0.06 + it.rest;
      const exX = X_B + it.ox;
      let x: number;
      let y: number;
      let z = it.oz;
      const fly = it.ice ? 1 : seg(t, it.t0, it.t0 + FLY);
      const drop = it.ice ? seg(t, it.t0, it.t0 + DROP + 0.1) : seg(t, it.t0 + FLY, it.t0 + FLY + DROP);
      if (!it.ice && fly < 1) {
        // off the edge of the board and over to the blender in an arc, from wherever and however it left
        const w = easeInOut(fly);
        x = MathUtils.lerp(it.exitPos.x, exX, w);
        y = MathUtils.lerp(it.exitPos.y, MOUTH_Y, fly) + 0.4 * 4 * fly * (1 - fly);
        z = MathUtils.lerp(it.exitPos.z, it.oz, w);
      } else {
        x = exX;
        // falls under gravity and bounces a little on the floor of the jug
        const fall = drop * drop;
        const top = it.ice ? MOUTH_Y + 2.2 : MOUTH_Y;
        y = MathUtils.lerp(top, restY, fall);
        if (drop >= 1) {
          const since = t - (it.t0 + (it.ice ? DROP + 0.1 : FLY + DROP));
          y += 0.09 * Math.exp(-since * 9) * Math.abs(Math.sin(since * 14));
        }
      }
      const airtime = Math.max(0, Math.min(t - it.t0, it.ice ? DROP + 0.1 : FLY + DROP));
      const ang = it.ang + u * u * 15 + t * 1.5 * u;
      const rad = MathUtils.lerp(Math.hypot(it.ox, it.oz), Math.hypot(it.ox, it.oz) * 0.8 + 0.04, u);
      if (u > 0) {
        const rr = Math.min(rad, it.ice ? 0.22 : 0.3);
        x = X_B + Math.cos(ang) * rr * 1.1;
        z = Math.sin(ang) * rr * 0.8;
        y = MathUtils.lerp(y, JUG_FLOOR + 0.5, easeIn(u)) + Math.sin(t * 22 + i) * 0.04;
      }
      if (it.ice && u > 0) {
        // ice sinks into the juice and stays under its surface: it never pokes out
        const level = JUG_FLOOR + 0.1 + MathUtils.lerp(0.06, 1.35, easeOut(seg(t, T_BLEND0 + 0.1, T_BLEND1 - 0.1))) * 0.8;
        y = Math.min(y, level);
      }
      g.position.set(x + Math.sin(t * 33 + i * 2) * 0.02 * shake, y + Math.sin(t * 40 + i) * 0.03 * shake, z);
      // it keeps turning the way it was turning as it left the board
      eu.set(airtime * it.spin[0] + u * 8, airtime * it.spin[1] + u * 11, airtime * it.spin[2]);
      qa.setFromEuler(eu);
      g.quaternion.multiplyQuaternions(qa, it.exitQ);
      // once it is inside the jug it is a smaller piece, so that nothing is wider than the jug itself
      const inside = it.ice ? seg(t, it.t0, it.t0 + DROP) : seg(t, it.t0 + FLY * 0.6, it.t0 + FLY + DROP * 0.5);
      g.scale.setScalar(Math.max(0.001, 1 - u * u) * sz * MathUtils.lerp(1, it.ice ? 0.45 : 1, inside));
      if (!it.ice && fly < 0.75) castShadow(i, g, sz);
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
          <primitive object={(it.ice ? iceTemplate : templates[i % templates.length]).clone()} />
        </group>
      ))}
      {items.map(
        (it, i) =>
          !it.ice && (
            <mesh
              key={`shadow-${i}`}
              ref={(el) => {
                shadows.current[i] = el;
              }}
              material={shadowMats[i]}
              renderOrder={1}
              visible={false}
            >
              <planeGeometry args={[1, 1]} />
            </mesh>
          ),
      )}
    </>
  );
}

// ───────────────────────────── scene B: the blender ─────────────────────────────
const JUG_Y0 = JUG_FLOOR - (FLOOR + PIVOT_L); // inside floor and rim of the jug, relative to its pivot
const JUG_Y1 = FLOOR + 22.7 * S_B - (FLOOR + PIVOT_L);

/** The inside of the jug as a closed volume, so the surface of the juice can be capped wherever the level cuts it. */
function juiceVolume(accent: string) {
  const pts: Vector2[] = [new Vector2(0, JUG_Y0 - 0.22), new Vector2(0.6, JUG_Y0 - 0.22)];
  const N = 8;
  for (let i = 0; i <= N; i++) {
    const h = i / N;
    pts.push(new Vector2(MathUtils.lerp(0.66, 0.8, h), MathUtils.lerp(JUG_Y0, JUG_Y1, h)));
  }
  pts.push(new Vector2(0, JUG_Y1));
  const g = new LatheGeometry(pts, 56);
  const col = new Color(accent);
  const deep = col.clone().multiplyScalar(0.78);
  const light = col.clone().lerp(new Color('#ffffff'), 0.14);
  const pos = g.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const h = MathUtils.clamp((pos.getY(i) - JUG_Y0) / (JUG_Y1 - JUG_Y0), 0, 1);
    const c = deep.clone().lerp(light, h);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new BufferAttribute(colors, 3));
  return g;
}

/** A ribbon of juice following the path a falling stream takes from the lip, rebuilt every frame. */
function Stream({ tRef, juice, lip, flowRef }: { tRef: MutableRefObject<number>; juice: Color; lip: MutableRefObject<Object3D | null>; flowRef: MutableRefObject<number> }) {
  const RINGS = 30;
  const SIDES = 10;
  const mesh = useRef<Mesh>(null);
  const geo = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(RINGS * SIDES * 3), 3));
    const idx: number[] = [];
    for (let r = 0; r < RINGS - 1; r++)
      for (let s = 0; s < SIDES; s++) {
        const a = r * SIDES + s;
        const b = r * SIDES + ((s + 1) % SIDES);
        idx.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
      }
    g.setIndex(idx);
    return g;
  }, []);
  const tmp = useMemo(() => new Vector3(), []);
  useFrame(() => {
    const t = tRef.current;
    const m = mesh.current;
    const l = lip.current;
    if (!m || !l) return;
    l.getWorldPosition(tmp);
    // it flows once the level of the juice reaches the lip, and thins out as the jug empties
    const remain = 1 - easeInOut(seg(t, T_POUR0 + 1.5, T_POUR1 + 0.2));
    const flow = MathUtils.clamp((JUG_FLOOR + 1.35 + (jugPose(t).y - (FLOOR + PIVOT_L)) - (tmp.y - 0.03)) * 5, 0, 1) * Math.pow(remain, 0.6) * (t < T_POUR1 + 0.5 ? 1 : 0);
    flowRef.current = flow;
    m.visible = flow > 0.02;
    if (!m.visible) return;
    // it falls past the rim and lands on the juice inside
    const drop = Math.max(0.2, tmp.y - (FLOOR + canLevel(t)));
    const T = Math.sqrt((2 * drop) / G);
    const vx = Math.max(0, (X_C - tmp.x) / T);
    const r0 = 0.03 + 0.07 * flow;
    const pos = geo.getAttribute('position') as BufferAttribute;
    for (let r = 0; r < RINGS; r++) {
      const s = r / (RINGS - 1);
      const tau = s * T;
      const cx = tmp.x + vx * tau;
      const cy = tmp.y - 0.5 * G * tau * tau;
      const wob = Math.sin(t * 26 + s * 11) * 0.006;
      // it leaves the spout as a thin sheet and narrows into a round stream within a short run
      const lead = Math.max(0, 1 - s * 8);
      const rad = (r0 * (1 - 0.3 * s) + wob) * (1 + 0.25 * lead);
      const zs = 1.6 + 1.2 * lead;
      for (let k = 0; k < SIDES; k++) {
        const a = (k / SIDES) * Math.PI * 2;
        pos.setXYZ(r * SIDES + k, cx + Math.cos(a) * rad, cy, Math.sin(a) * rad * zs);
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
  });
  return (
    <mesh ref={mesh} geometry={geo} frustumCulled={false}>
      <meshPhysicalMaterial color={juice} roughness={0.06} clearcoat={1} emissive={juice} emissiveIntensity={0.3} transparent opacity={0.94} side={DoubleSide} />
    </mesh>
  );
}

/** What happens where the stream lands: a crown of drops thrown up from the juice in the can. */
function Splash({ tRef, accent, flowRef }: { tRef: MutableRefObject<number>; accent: string; flowRef: MutableRefObject<number> }) {
  const refs = useRef<Array<Mesh | null>>([]);
  const drops = useMemo(() => Array.from({ length: 22 }, (_, i) => ({ a: rnd(i, 1) * 6.283, v: 0.7 + rnd(i, 2) * 1.1, up: 1.4 + rnd(i, 3) * 1.8, s: 0.018 + rnd(i, 4) * 0.03, p: rnd(i, 5) })), []);
  useFrame(() => {
    const t = tRef.current;
    const on = flowRef.current > 0.1;
    drops.forEach((d, i) => {
      const m = refs.current[i];
      if (!m) return;
      m.visible = on;
      if (!on) return;
      const tau = ((t * 1.7 + d.p) % 1) * 0.55;
      m.position.set(X_C + Math.cos(d.a) * d.v * tau * 0.45, FLOOR + canLevel(t) + d.up * tau - 0.5 * G * tau * tau, Math.sin(d.a) * d.v * tau * 0.45);
      m.scale.set(d.s, d.s * 1.5, d.s);
    });
  });
  return (
    <>
      {drops.map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          visible={false}
        >
          <sphereGeometry args={[1, 8, 8]} />
          <meshPhysicalMaterial color={accent} roughness={0.1} clearcoat={1} emissive={accent} emissiveIntensity={0.3} />
        </mesh>
      ))}
    </>
  );
}

/** Height of the jug's lip in the world, read from its position in the scene. */
function jugLipY(pivot: Group | null, lip: Object3D | null) {
  if (!pivot || !lip) return 99;
  const v = new Vector3();
  pivot.updateMatrixWorld(true);
  lip.getWorldPosition(v);
  return v.y;
}

/** The switch on the base: a printed plate with OFF and ON, and a knob that turns to ON while the blades run. */
function BaseDial({ base, tRef }: { base: Object3D; tRef: MutableRefObject<number> }) {
  const pointer = useRef<Group>(null);
  const knob = useMemo(() => {
    const pts: Vector3[] = [];
    const v = new Vector3();
    let zmax = -1e9;
    base.updateWorldMatrix(true, true);
    base.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const pos = o.geometry.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        pts.push(v.clone());
        zmax = Math.max(zmax, v.z);
      }
    });
    const front = pts.filter((q) => q.z > zmax - 0.25);
    const cx = front.reduce((a, q) => a + q.x, 0) / front.length;
    const cy = front.reduce((a, q) => a + q.y, 0) / front.length;
    const r = Math.max(...front.map((q) => Math.hypot(q.x - cx, q.y - cy)));
    return { x: cx, y: cy, z: zmax, r };
  }, [base]);
  const cap = useMemo(() => {
    const [c, ctx] = canvas(256, 256);
    const g = ctx.createRadialGradient(100, 100, 10, 128, 128, 128);
    g.addColorStop(0, '#f1f3f6');
    g.addColorStop(1, '#8e949c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(128, 128, 126, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1b2026';
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128, 24);
    ctx.stroke();
    return tex(c);
  }, []);
  useFrame(() => {
    const t = tRef.current;
    const on = easeOut(seg(t, T_BLEND0 - 0.3, T_BLEND0 + 0.15)) * (1 - easeOut(seg(t, T_BLEND1 - 0.1, T_BLEND1 + 0.3)));
    if (pointer.current) pointer.current.rotation.z = MathUtils.lerp(1.05, -1.05, on);
  });
  return (
    <group position={[knob.x, knob.y, knob.z + 0.03]}>
      {/* the marks round the knob, as small raised bars */}
      {Array.from({ length: 6 }, (_, k) => {
        const a = (205 + k * 26) * (Math.PI / 180);
        const r0 = knob.r * 1.5;
        return (
          <mesh key={k} position={[Math.cos(a) * (r0 + knob.r * 0.17), -Math.sin(a) * (r0 + knob.r * 0.17), 0]} rotation={[0, 0, -a + Math.PI / 2]}>
            <boxGeometry args={[knob.r * 0.09, knob.r * 0.34, 0.05]} />
            <meshStandardMaterial color="#2a3036" roughness={0.45} metalness={0.4} />
          </mesh>
        );
      })}
      <group ref={pointer} position={[0, 0, 0.04]}>
        <mesh>
          <circleGeometry args={[knob.r * 0.95, 40]} />
          <meshStandardMaterial map={cap} roughness={0.35} />
        </mesh>
      </group>
    </group>
  );
}

function Blender({ tRef, accent }: { tRef: MutableRefObject<number>; accent: string }) {
  const gltf = useLoader(GLTFLoader, asset('models/juice/blender.glb'));
  const { gl } = useThree();
  const pivot = useRef<Group>(null);
  const lid = useRef<Group>(null);
  const blades = useRef<Object3D>(null);
  const lip = useRef<Object3D>(null);
  const shadow = useRef<Mesh>(null);
  const cap = useRef<Mesh>(null);
  const flecks = useRef<InstancedMesh>(null);
  const flowRef = useRef(0);
  const shadowMat = useFlatShadow();
  const juiceColor = useMemo(() => new Color(accent), [accent]);
  const clip = useMemo(() => new Plane(new Vector3(0, -1, 0), 0), []);
  const swirl = useMemo(() => {
    const t = swirlTexture(accent);
    t.center.set(0.5, 0.5);
    return t;
  }, [accent]);
  const volume = useMemo(() => juiceVolume(accent), [accent]);

  const parts = useMemo(() => {
    const scene = cloneModel(gltf.scene);
    const glassTint = new Color('#e6f1f7');
    scene.traverse((o) => {
      if (!(o instanceof Mesh) || o.userData.solid) return;
      let part = '';
      for (let q: Object3D | null = o; q; q = q.parent) {
        if (['base', 'jug', 'lid', 'blades'].includes(q.name)) {
          part = q.name;
          break;
        }
      }
      o.geometry = o.geometry.clone();
      if (part === 'base') {
        // pastel blue body; the feet and the knob in grey metal
        o.material = zoned(
          new MeshPhysicalMaterial({ color: '#8dc0e4', roughness: 0.25, metalness: 0.08, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 0.85 }),
          `float feet = 1.0 - smoothstep(1.3, 1.36, vLocal.y);
           float knob = (1.0 - smoothstep(1.7, 2.0, length(vec2(vLocal.x, vLocal.y - 4.83)))) * smoothstep(3.0, 3.4, vLocal.z);
           float zoneMask = max(feet, knob);
           float zoneMetal = 0.85;
           diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.46, 0.48, 0.52), zoneMask);`,
        );
      } else if (part === 'jug') {
        // a clear jug; its grey metal collar and handle are a second, solid mesh, so nothing inside shows through them
        const zones = `float collar = 1.0 - smoothstep(11.4, 11.6, vLocal.y);
           float handle = smoothstep(4.0, 4.5, vLocal.z);
           float zoneMask = max(collar, handle);
           float zoneMetal = mix(0.5, 0.12, handle);
           diffuseColor.rgb = mix(vec3(0.62, 0.64, 0.67), vec3(0.72, 0.74, 0.76), handle);`;
        o.material = zoned(new MeshPhysicalMaterial({ color: glassTint, transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0, clearcoat: 1, envMapIntensity: 1.8, side: DoubleSide, depthWrite: false }), zones.replace(/diffuseColor.rgb = [^;]*;/, '') + `\nfloat low = 1.0 - smoothstep(11.6, 14.2, vLocal.y);\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.52, 0.54, 0.58), low * 0.75);\ndiffuseColor.a = mix(diffuseColor.a, 0.42, low);`, 'out', true);
        o.renderOrder = 4;
        const solidGeo = o.geometry.clone();
        solidGeo.deleteAttribute('normal');
        solidGeo.deleteAttribute('uv');
        const smooth = mergeVertices(solidGeo, 1e-3);
        smooth.computeVertexNormals();
        const solid = new Mesh(smooth, zoned(new MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.38, metalness: 0.3, clearcoat: 0.4, envMapIntensity: 1.1, side: DoubleSide }), zones, 'in', true));
        solid.userData.solid = true;
        o.add(solid);
      } else if (part === 'lid') {
        o.material = new MeshPhysicalMaterial({ color: '#f1f6f9', transparent: true, opacity: 0.4, roughness: 0.1, clearcoat: 1, envMapIntensity: 1.5, side: DoubleSide, depthWrite: false });
        o.renderOrder = 4;
      } else {
        o.material = new MeshPhysicalMaterial({ color: '#cfd4da', roughness: 0.22, metalness: 1, envMapIntensity: 1.8 });
      }
    });
    const get = (n: string) => scene.getObjectByName(n) as Object3D;
    const out = { base: get('base'), jug: get('jug'), lid: get('lid'), blades: get('blades') };
    Object.values(out).forEach((p) => p.removeFromParent());
    return out;
  }, [gltf]);

  const material = useMemo(() => new MeshStandardMaterial({ color: juiceColor, vertexColors: true, roughness: 0.28, emissive: juiceColor, emissiveIntensity: 0.5, clippingPlanes: [clip] }), [juiceColor, clip]);
  const stencil = useMemo(() => {
    const common = { colorWrite: false, depthWrite: false, depthTest: false, clippingPlanes: [clip], stencilWrite: true, stencilFunc: AlwaysStencilFunc };
    return {
      back: new MeshBasicMaterial({ ...common, side: BackSide, stencilFail: IncrementWrapStencilOp, stencilZFail: IncrementWrapStencilOp, stencilZPass: IncrementWrapStencilOp }),
      front: new MeshBasicMaterial({ ...common, side: FrontSide, stencilFail: DecrementWrapStencilOp, stencilZFail: DecrementWrapStencilOp, stencilZPass: DecrementWrapStencilOp }),
      cap: new MeshStandardMaterial({ map: swirl, roughness: 0.22, emissive: juiceColor, emissiveIntensity: 0.18, stencilWrite: true, stencilRef: 0, stencilFunc: NotEqualStencilFunc, stencilFail: ReplaceStencilOp, stencilZFail: ReplaceStencilOp, stencilZPass: ReplaceStencilOp }),
    };
  }, [clip, swirl, juiceColor]);
  useEffect(() => {
    const c = cap.current;
    if (c) c.onAfterRender = (r) => r.clearStencil();
    return () => gl.clearStencil();
  }, [gl]);

  // pulp stuck to the glass: small specks that slide round the front of the wall while the blades run
  const fleckData = useMemo(() => Array.from({ length: 90 }, (_, i) => ({ a: rnd(i, 1), h: rnd(i, 2), s: 0.012 + rnd(i, 3) * 0.022, sp: 0.4 + rnd(i, 4) * 1.2 })), []);
  const fleckMat = useMemo(() => new MeshStandardMaterial({ color: new Color(accent).lerp(new Color('#ffffff'), 0.28), roughness: 0.5, clippingPlanes: [clip] }), [accent, clip]);
  const m4 = useMemo(() => new Matrix4(), []);
  const tmpQ = useMemo(() => new Quaternion(), []);
  const tmpV = useMemo(() => new Vector3(), []);
  const tmpS = useMemo(() => new Vector3(), []);

  useFrame((_, dt) => {
    const t = tRef.current;
    const pose = jugPose(t);
    const blend = seg(t, T_BLEND0, T_BLEND0 + 0.35) * (1 - seg(t, T_BLEND1 - 0.15, T_BLEND1 + 0.2));
    const pv = pivot.current;
    if (pv) {
      pv.position.set(pose.x, pose.y, 0);
      jugShake.value.set(Math.sin(t * 61) * blend * (0.5 / S_B) * 0.05, Math.sin(t * 47 + 1) * blend * (0.5 / S_B) * 0.04);
      pv.rotation.z = -pose.angle;
      pv.visible = t > T_PAN_B - 1.2;
    }
    if (blades.current) blades.current.rotation.y += dt * 60 * blend;
    if (lid.current) {
      // set on top after the last piece is in, taken off again before the pour
      const on = easeOut(seg(t, T_LID, T_LID + 0.3));
      const off = easeInOut(seg(t, T_LID_OFF, T_LID_OFF + 0.7));
      lid.current.position.y = (1 - on) * 16 + off * 16;
      lid.current.rotation.z = off * 0.5;
      lid.current.position.x = jugShake.value.x;
      lid.current.position.z = jugShake.value.y;
      lid.current.visible = on > 0 && off < 1;
    }
    // the juice: it rises as the fruit is ground, and settles where the jug lets it
    const fillH = MathUtils.lerp(0.06, 1.35, easeOut(seg(t, T_BLEND0 + 0.1, T_BLEND1 - 0.1)));
    // the juice goes up with the jug when it is lifted off its base
    const fillY = JUG_FLOOR + fillH + (pose.y - (FLOOR + PIVOT_L));
    const lipY = jugLipY(pv, lip.current);
    // while the jug is tipped, the level can be no higher than the lip: the rest has gone over it
    // and as it is poured out the jug really empties: the level drops with the flow, and nothing is left in it at the end
    const drain = easeInOut(seg(t, T_POUR0 + 1.5, T_POUR1 + 0.2));
    const level = MathUtils.lerp(Math.min(fillY, lipY - 0.03), JUG_FLOOR + 0.02, drain);
    clip.constant = level;
    const hasJuice = t > T_BLEND0 + 0.05 && drain < 0.97;
    const jj = pv?.getObjectByName('juiceGroup');
    if (jj) jj.visible = hasJuice;
    const c = cap.current;
    if (c) {
      c.visible = hasJuice;
      c.position.set(pose.x, level, 0);
      swirl.rotation -= dt * (blend * 11 + 0.4);
    }
    // the specks
    const f = flecks.current;
    if (f && pv) {
      pv.updateMatrixWorld(true);
      fleckData.forEach((d, i) => {
        // the bubbles never quite hold still while there is juice in the jug: a slow drift, and more of it while it is blended or poured
        const ang = (d.a * 2 - 1) * 1.3 + Math.sin(t * d.sp * blend * 3 + i) * 0.3 * blend + Math.sin(t * 0.55 + i * 1.3) * 0.07;
        const hh = JUG_Y0 + 0.08 + d.h * (JUG_Y1 - JUG_Y0 - 0.3) + Math.sin(t * 0.9 + i * 1.7) * 0.03;
        const hr = (hh - JUG_Y0) / (JUG_Y1 - JUG_Y0);
        const rx = MathUtils.lerp(0.66, 0.8, hr) * Math.sin(ang);
        const rz = MathUtils.lerp(0.66, 0.8, hr) * 0.77 * Math.cos(ang) + 0.015;
        tmpV.set(rx, hh, Math.abs(rz) + 0.002).applyMatrix4(pv.matrixWorld);
        tmpQ.identity();
        tmpS.setScalar(hasJuice ? d.s : 0.0001);
        m4.compose(tmpV, tmpQ, tmpS);
        f.setMatrixAt(i, m4);
      });
      f.instanceMatrix.needsUpdate = true;
    }
    if (shadow.current) {
      shadow.current.position.set(X_B, FLOOR + 0.004, 0);
      shadow.current.visible = t > T_PAN_B - 1.2;
    }
  });

  return (
    <>
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} scale={[3.4, 2.3, 1]} material={shadowMat} renderOrder={1}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      {/* the base stays on the counter, its dial facing the camera */}
      <group position={[X_B, FLOOR, 0]} scale={S_B}>
        <group rotation={[0, 0, 0]}>
          <primitive object={parts.base} />
          <BaseDial base={parts.base} tRef={tRef} />
        </group>
      </group>
      <group ref={pivot} position={[X_B, FLOOR + PIVOT_L, 0]} visible={false}>
        {/* the jug, its handle to the left, and the blades that turn in the bottom of it */}
        <group position={[0, -PIVOT_L, 0]} scale={S_B} rotation={[0, -Math.PI / 2, 0]}>
          <primitive object={parts.jug} />
          <primitive object={parts.blades} ref={blades} />
          <group ref={lid}>
            <primitive object={parts.lid} />
          </group>
        </group>
        <object3D ref={lip} position={[LIP_X, LIP_Y, 0]} />
        <group name="juiceGroup" visible={false}>
          <mesh geometry={volume} material={material} scale={[1, 1, 0.77]} />
          <mesh geometry={volume} material={stencil.back} scale={[1, 1, 0.77]} renderOrder={1} />
          <mesh geometry={volume} material={stencil.front} scale={[1, 1, 0.77]} renderOrder={1} />
        </group>
      </group>
      <mesh ref={cap} rotation={[-Math.PI / 2, 0, 0]} material={stencil.cap} renderOrder={2} visible={false}>
        <planeGeometry args={[2.6, 2.6]} />
      </mesh>
      <instancedMesh ref={flecks} args={[undefined, undefined, 90]} material={fleckMat} frustumCulled={false}>
        <sphereGeometry args={[1, 6, 6]} />
      </instancedMesh>
      <Stream tRef={tRef} juice={juiceColor} lip={lip} flowRef={flowRef} />
      <Splash tRef={tRef} accent={accent} flowRef={flowRef} />
    </>
  );
}

// ───────────────────────────── scene C: the can ─────────────────────────────
/** The can's model comes shut, with its end sunk inside the rim. Take that end away, so there is a real opening to fill. */
function openTop(source: BufferGeometry): BufferGeometry {
  const g = source.clone();
  const pos = g.getAttribute('position');
  const index = g.getIndex();
  if (!index) return g;
  const inner = (i: number) => pos.getY(i) > 2.24 && Math.hypot(pos.getX(i), pos.getZ(i)) < 0.532;
  const kept: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const tri = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    if (!tri.every(inner)) kept.push(...tri);
  }
  g.setIndex(kept);
  return g;
}

/** A turned shape from its outline: [radius, height] from the middle outwards. */
const turned = (outline: Array<[number, number]>) => new LatheGeometry(outline.map(([x, y]) => new Vector2(x, y)), 96);

function Can({ tRef, label, dragRef, accent }: { tRef: MutableRefObject<number>; label: Texture | null; dragRef: MutableRefObject<Drag>; accent: string }) {
  const gltf = useLoader(GLTFLoader, asset('models/can.glb'));
  const root = useRef<Group>(null);
  const spin = useRef<Group>(null);
  const straw = useRef<Group>(null);
  const faced = useRef(false);
  const surface = useRef<Mesh>(null);
  const lidGroup = useRef<Group>(null);
  const tabRef = useRef<Group>(null);
  const slot = useRef<Mesh>(null);
  const shadow = useRef<Mesh>(null);
  const shadowMat = useFlatShadow();
  const juice = useMemo(() => new Color(accent), [accent]);
  const strawGltf = useLoader(GLTFLoader, asset('models/juice/straw.glb'));
  const strawModel = useMemo(() => {
    const m = cloneModel(strawGltf.scene);
    m.traverse((o) => {
      if (o instanceof Mesh) {
        const mat = o.material as MeshStandardMaterial;
        mat.roughness = 0.32;
        mat.envMapIntensity = 1.2;
      }
    });
    return m;
  }, [strawGltf]);
  const skin = useMemo(() => {
    const pts: Vector2[] = [];
    const N = 72;
    for (let i = 0; i < N; i++) {
      const y = CAN_Y0 + ((CAN_Y1 - CAN_Y0) * i) / (N - 1);
      pts.push(new Vector2(canRadius(y) + 0.004, y));
    }
    return new LatheGeometry(pts, 144);
  }, []);
  // the wall inside the opening, from the rim down into the dark
  const bore = useMemo(() => turned([[CAN_BORE, 1], [CAN_BORE, 2.36], [0.51, 2.385], [0.532, 2.4]]), []);
  // One solid lid, heights from the top of the rim: a flat panel a little below it, a groove round the panel, a wall that fits
  // the opening, and a lip that closes over the rim. Nothing can be seen under it from any side.
  const lidGeo = useMemo(
    () => turned([[0, -0.05], [0.41, -0.05], [0.425, -0.056], [0.44, -0.078], [0.462, -0.082], [0.478, -0.07], [0.496, -0.015], [0.512, 0.008], [0.535, 0.014], [0.556, 0.006], [0.566, -0.012], [0.566, -0.04], [0.558, -0.052]]),
    [],
  );
  // The pull tab of a can: an oval with a finger hole, hinged on a rivet in the middle of the lid.
  const tabGeo = useMemo(() => {
    const x0 = -0.3;
    const x1 = 0.12;
    const h = 0.23;
    const r = 0.1;
    const sh = new Shape();
    sh.moveTo(x0 + r, -h / 2);
    sh.lineTo(x1 - r, -h / 2);
    sh.quadraticCurveTo(x1, -h / 2, x1, -h / 2 + r);
    sh.lineTo(x1, h / 2 - r);
    sh.quadraticCurveTo(x1, h / 2, x1 - r, h / 2);
    sh.lineTo(x0 + r, h / 2);
    sh.quadraticCurveTo(x0, h / 2, x0, h / 2 - r);
    sh.lineTo(x0, -h / 2 + r);
    sh.quadraticCurveTo(x0, -h / 2, x0 + r, -h / 2);
    const hole = new Path();
    hole.absellipse(-0.16, 0, 0.085, 0.055, 0, Math.PI * 2, true);
    sh.holes.push(hole);
    return new ExtrudeGeometry(sh, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 24 });
  }, []);
  const scoreGeo = useMemo(() => new RingGeometry(0.125, 0.14, 40), []);
  const body = useMemo(() => {
    const g = gltf.scene.clone(true);
    g.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.geometry = openTop(o.geometry);
      o.material = new MeshStandardMaterial({ color: '#d7dbe0', metalness: 0.92, roughness: 0.26 });
    });
    return g;
  }, [gltf]);

  useFrame(() => {
    const t = tRef.current;
    const inT = seg(t, T_CAN_IN, T_CAN_IN + 1.3);
    const up = easeInOut(inT);
    if (root.current) {
      root.current.visible = t > T_CAN_IN - 0.05;
      root.current.position.set(X_C + (1 - up) * 15, FLOOR, 0);
    }
    if (shadow.current) {
      shadow.current.visible = t > T_CAN_IN;
      shadow.current.position.set(X_C + (1 - up) * 15, FLOOR + 0.004, 0);
      (shadow.current.material as MeshBasicMaterial).opacity = 1;
    }
    // the can stands open while it is filled: the juice climbs inside it, trembling under the stream, and stops short of the rim
    if (surface.current) {
      const busy = seg(t, T_POUR0 + 1.6, T_POUR0 + 1.9) * (1 - seg(t, T_POUR1, T_POUR1 + 0.9));
      surface.current.visible = t > T_POUR0 + 1.55 && t < T_SEAL + 0.6;
      surface.current.position.y = canLevel(t) + Math.sin(t * 23) * 0.006 * busy;
      surface.current.rotation.set(-Math.PI / 2 + Math.sin(t * 17) * 0.02 * busy, Math.cos(t * 13) * 0.02 * busy, 0);
    }
    // the lid comes down from above, slows over the opening and is pressed home; only then is the tab pulled
    if (lidGroup.current) {
      const down = easeInOut(seg(t, T_SEAL - 0.35, T_SEAL + 0.4));
      lidGroup.current.visible = t > T_SEAL - 0.35;
      lidGroup.current.scale.setScalar(Math.max(0.001, easeOut(seg(t, T_SEAL - 0.35, T_SEAL - 0.1))));
      lidGroup.current.position.y = 2.4 + 0.9 * (1 - down);
    }
    // the tab is lifted by its ring, which pushes the scored piece in, and is laid back down behind the hole
    const lift = easeOut(seg(t, T_SEAL + 0.75, T_SEAL + 1.15));
    const back = easeInOut(seg(t, T_SEAL + 1.3, T_SEAL + 1.75));
    if (tabRef.current) tabRef.current.rotation.z = -0.95 * lift * (1 - 0.86 * back);
    if (slot.current) slot.current.visible = lift > 0.55;
    if (straw.current) {
      // the straw drops into the opening next to the tab, and from then on belongs to the can
      const sd = easeOut(seg(t, T_STRAW, T_STRAW + 0.8));
      straw.current.visible = sd > 0;
      straw.current.position.set(0.3, 1.3 + (1 - sd) * 1.6, 0);
    }
    // the whole can turns about its own axis, left and right only
    const d = dragRef.current;
    const s = spin.current;
    if (!s) return;
    if (t < T_END) {
      s.rotation.y = MathUtils.lerp(-1.1, 0, easeInOut(seg(t, T_SEAL + 1.5, T_END)));
      return;
    }
    // the film may have been skipped: whatever way the can was turned, it ends with the wish to the front
    if (!faced.current) {
      faced.current = true;
      s.rotation.y = 0;
    }
    if (d.pending !== 0) {
      s.rotation.y += d.pending;
      d.pending = 0;
    } else if (!d.active) {
      // it only turns when it is turned: the push is let go and fades away, and then the can stands perfectly still
      if (Math.abs(d.v) > 0.0005) {
        s.rotation.y += d.v;
        d.v *= 0.94;
      } else {
        d.v = 0;
      }
    }
  });

  return (
    <>
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} scale={[2.3, 1.7, 1]} material={shadowMat} renderOrder={1}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      <group ref={root}>
        <group ref={spin}>
          <primitive object={body} />
          {label && (
            <mesh geometry={skin} rotation={[0, Math.PI, 0]}>
              <meshStandardMaterial map={label} roughness={0.38} metalness={0.3} envMapIntensity={0.9} />
            </mesh>
          )}
          {/* the opening and the juice in it; then a lid closes it, the tab is pulled and the straw goes in. All of it turns with the can. */}
          <mesh geometry={bore}>
            <meshStandardMaterial color="#8d9298" metalness={0.7} roughness={0.45} side={DoubleSide} />
          </mesh>
          <mesh ref={surface} visible={false}>
            <circleGeometry args={[CAN_BORE - 0.002, 56]} />
            <meshPhysicalMaterial color={juice} roughness={0.12} clearcoat={1} emissive={juice} emissiveIntensity={0.25} />
          </mesh>
          <group ref={lidGroup} position={[0, 2.4, 0]} visible={false}>
            <mesh geometry={lidGeo}>
              <meshStandardMaterial color="#c3c8cd" metalness={0.95} roughness={0.3} envMapIntensity={1.2} side={DoubleSide} />
            </mesh>
            {/* everything on the panel stands at the panel's height */}
            <group position={[0, -0.05, 0]}>
            {/* the scored opening, to the right of the rivet */}
            <mesh geometry={scoreGeo} position={[0.3, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.15, 0.85, 1]}>
              <meshStandardMaterial color="#51565c" metalness={0.6} roughness={0.5} />
            </mesh>
            <mesh ref={slot} position={[0.3, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.15, 0.85, 1]} visible={false}>
              <circleGeometry args={[0.125, 28]} />
              <meshStandardMaterial color="#130e0b" roughness={0.4} />
            </mesh>
            <group ref={tabRef} position={[0, 0.012, 0]}>
              <mesh geometry={tabGeo} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.018, 0]}>
                <meshStandardMaterial color="#f4f6f8" metalness={1} roughness={0.2} envMapIntensity={1.7} />
              </mesh>
              <mesh position={[0, 0.026, 0]}>
                <cylinderGeometry args={[0.04, 0.04, 0.012, 20]} />
                <meshStandardMaterial color="#8d939a" metalness={1} roughness={0.3} />
              </mesh>
            </group>
            </group>
          </group>
          <group ref={straw} visible={false}>
            <group scale={1.7} rotation={[0, -Math.PI / 2, 0]}>
              <primitive object={strawModel} />
            </group>
          </group>
        </group>
      </group>
    </>
  );
}

/** Starts with exactly the page's lighting, so the fruit does not change as the film takes over, then moves to the studio's. */
function Lights({ tRef }: { tRef: MutableRefObject<number> }) {
  const { scene } = useThree();
  const hemi = useRef<HemisphereLight>(null);
  const key = useRef<DirectionalLight>(null);
  const fill = useRef<DirectionalLight>(null);
  const back = useRef<DirectionalLight>(null);
  useFrame(() => {
    const w = easeInOut(seg(tRef.current, T_HIT - 0.1, T_HIT + 0.9));
    const L = (a: number, b: number) => MathUtils.lerp(a, b, w);
    if (hemi.current) hemi.current.intensity = L(0.9, 0.5);
    if (key.current) {
      key.current.intensity = L(3.2, 2.0);
      key.current.position.set(L(0.5, 1), L(7, 8), L(2.5, 4));
    }
    if (fill.current) fill.current.intensity = L(0.7, 0.6);
    if (back.current) back.current.intensity = L(0.9, 0.9);
    scene.environmentIntensity = 0.75 * w;
  });
  return (
    <>
      <hemisphereLight ref={hemi} args={['#ffffff', '#d9c9a8', 0.9]} />
      <directionalLight ref={key} position={[0.5, 7, 2.5]} intensity={3.2} />
      <directionalLight ref={fill} position={[-4, 2, 4]} intensity={0.7} />
      <directionalLight ref={back} position={[3.5, 3, -3]} intensity={0.9} />
    </>
  );
}

// ───────────────────────────── the whole film ─────────────────────────────
function Film({ fruit, data, stickerSrcs, wish, accent, accentSoft, apiRef, go, onReady, onStart, onPrimed }: Props & { onPrimed: () => void }) {
  const tRef = useRef(0);
  const goRef = useRef(false);
  const loadedRef = useRef(false);
  const dragRef = useRef<Drag>({ active: false, x: 0, pending: 0, v: 0, idle: 0 });
  const { gl, size, scene } = useThree();
  const [label, setLabel] = useState<Texture | null>(null);

  // A soft studio room to reflect, so steel, glass and aluminium look like what they are.
  useEffect(() => {
    const pm = new PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0;
    return () => {
      scene.environment = null;
      env.dispose();
      pm.dispose();
    };
  }, [gl, scene]);

  useEffect(() => {
    let live = true;
    makeCanLabel(accent, accentSoft, wish, fruit, stickerSrcs).then((t) => live && setLabel(t));
    return () => {
      live = false;
    };
  }, [accent, accentSoft, wish, fruit, stickerSrcs]);

  useEffect(() => {
    const el = gl.domElement;
    const d = dragRef.current;
    const down = (e: PointerEvent) => {
      if (tRef.current < T_END) return;
      d.active = true;
      d.x = e.clientX;
      d.v = 0;
      d.idle = 0;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!d.active) return;
      d.v = (e.clientX - d.x) * 0.012;
      d.x = e.clientX;
      d.pending += d.v;
    };
    const up = (e: PointerEvent) => {
      d.active = false;
      try {
        el.releasePointerCapture(e.pointerId);
      } catch {
        // pointer already released
      }
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
  }, [gl]);

  return (
    <>
      <Driver tRef={tRef} goRef={goRef} apiRef={apiRef} onReady={onReady} />
      <Painter go={go} onPrimed={onPrimed} goRef={goRef} loadedRef={loadedRef} skip={() => (tRef.current = T_END)} onStart={onStart} />
      <CameraRig tRef={tRef} narrow={size.width < 700} pageScale={data.scale} />
      <Lights tRef={tRef} />
      <Suspense fallback={null}>
        <Backdrop accent={accent} fruit={fruit} tRef={tRef} />
        <BoardScene fruit={fruit} data={data} tRef={tRef} />
        <Blender tRef={tRef} accent={accent} />
        <Can tRef={tRef} label={label} dragRef={dragRef} accent={accent} />
        <Loaded flag={loadedRef} />
      </Suspense>
    </>
  );
}

/** Fetch the film's models ahead of time, while the visitor is still putting stickers on, so the fall starts the moment the button is pressed. */
export function preloadJuice(fruit: FruitId) {
  [modelUrl(fruit), asset(`models/juice/${PHYS[fruit].file}.glb`), asset('models/juice/board.glb'), asset('models/juice/ice.glb'), asset('models/juice/blender.glb'), asset('models/can.glb'), asset('models/juice/straw.glb'), asset('models/juice/jar3d.glb'), asset('models/juice/bottle.glb'), asset('models/juice/jamjar.glb'), asset('models/juice/crate.glb')].forEach((u) => useLoader.preload(GLTFLoader, u));
  // and the wedges' fall is worked out now, so the button does not have to wait for it
  if (wedgeCache.has(fruit)) return;
  new GLTFLoader().loadAsync(asset(`models/juice/${PHYS[fruit].file}.glb`)).then((g) => {
    if (wedgeCache.has(fruit)) return;
    const { geoms } = bakePieces(g.scene);
    wedgeCache.set(fruit, simulateWedges(geoms.map(hullPoints), PHYS[fruit].pieces, PHYS[fruit].size, PHYS[fruit].e, SPAWN_Y));
  });
}

export default function JuiceScene(props: Props) {
  // once ready it stops drawing altogether until it is wanted
  const [primed, setPrimed] = useState(false);
  return (
    <Canvas frameloop={props.go || !primed ? 'always' : 'never'} camera={{ position: [2, 1.9, 8.2], fov: 35 }} dpr={[1, 2]} gl={{ alpha: true, antialias: true, stencil: true }} onCreated={trustShaders} style={{ touchAction: 'none', cursor: 'grab' }}>
      <Film {...props} onPrimed={() => setPrimed(true)} />
    </Canvas>
  );
}

