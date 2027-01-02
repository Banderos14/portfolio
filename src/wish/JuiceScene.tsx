import { Suspense, useEffect, useMemo, useRef, useState, type ComponentProps, type MutableRefObject, type RefObject } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  AdditiveBlending,
  AlwaysStencilFunc,
  BackSide,
  CatmullRomCurve3,
  CylinderGeometry,
  Box3,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Texture,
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
  LatheGeometry,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NotEqualStencilFunc,
  Object3D,
  PerspectiveCamera,
  Plane,
  PMREMGenerator,
  Quaternion,
  Raycaster,
  ReplaceStencilOp,
  Shape,
  SplineCurve,
  TubeGeometry,
  Vector2,
  Vector3,
  type Material,
} from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { wantsCalm } from '@/components/calm';
import { asset } from '@/data/projects';
import type { FruitId } from '@/theme/fruits';
import type { FruitExport } from './FruitScene';
import { quietFor, rushed } from './quiet';
import { createPace, FILM, sharpness, STILL } from './sharpness';
import { signalFilmReady } from './filmReady';
import { letGo, releasePose } from './release';
import { keepShaders, trustShaders } from './renderer';
import { loadAllStickerTextures } from './stickers';
import { makeShadowTexture } from './shadow';
import { metalOf } from './metals';
import type { Recipe } from './recipes';
import { chalk, shelfNames } from './sceneText';
import { canvas, tex } from './canvas';
import { BOARD_TOP, canLevel, easeInOut, easeOut, FALL_H, FLOOR, G, JUG_FLOOR, JUG_R0, JUG_R1, jugPose, JUICE, LIP_X, LIP_Y, MAX_LABELS, PIVOT_L, rnd, S_B, SEAT, seg, speedAt, STICK, stickAt, T_BLEND0, T_BLEND1, T_CAN_IN, T_CLOSE, T_DRESS, T_END, T_GOLD, T_HIT, T_LID, T_LID_OFF, T_PAN_B, T_POUR0, T_POUR1, T_STRAW, WEIGHT, X_A, X_B, X_C } from './film';
import { Can, type Drag } from './Can';
import { printCan } from './canPrint';
import { cloneModel, crateParts, useFlatShadow, useFootShadow } from './kit';
import { Labels } from './Labels';
import type { Lang } from '@/i18n';
import { SecretShelf } from './SecretShelf';
import { bake, FallingFruit, Pieces, forgetWedges, preloadWedges, useCut } from './Wedges';
import { cutShort, endFilmSound, followFilm, playGold, playTap, prepareFilmSound } from './sound';
import { createFarFocus, type FarFocus } from './farFocus';

export interface JuiceApi {
  skip: () => void;
}

interface Props {
  fruit: FruitId;
  data: FruitExport;
  /** Sticker image sources, in the order they were stuck on. */
  wish: string;
  gold: Recipe | null;
  /** Recipes found before this film: their cans stand on the shelf. */
  shelf: string[];
  fruitName: string;
  accent: string;
  accentDeep: string;
  apiRef: MutableRefObject<JuiceApi | null>;
  /** false while the film is only being got ready behind the page: nothing is shown and nothing moves until it turns true. */
  go: boolean;
  onReady: () => void;
  /** The small can the visitor points at, once the film is over, and where its tag is on the page. */
  picked: string | null;
  onPick: (id: string | null) => void;
  tagRef: RefObject<HTMLElement>;
  /** Called once the first frame is drawn, so the page can let go of its own fruit. */
  onStart?: () => void;
}


// ───────────────────────────── helpers ─────────────────────────────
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
  const k = window.innerWidth < 700 ? 1 : 2; // half the size on a phone, where it is seen smaller
  const [c, ctx] = canvas(1024 * k, 512 * k);
  ctx.scale(k, k);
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
    for (let k = 0; k < 150; k++) {
      const dark = rnd(p * 200 + k, 1) > 0.45;
      ctx.strokeStyle = `rgba(${dark ? '70,38,16' : '236,190,130'},${0.08 + rnd(p * 200 + k, 2) * 0.24})`;
      ctx.lineWidth = 0.25 + rnd(p * 200 + k, 3) * 0.7;
      const y = y0 + 3 + rnd(p * 200 + k, 4) * (ph - 6);
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 1024; x += 64) ctx.lineTo(x, y + Math.sin(x * 0.012 + k) * 1.6 + (rnd(p * 200 + k + x, 5) - 0.5) * 2.5);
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


/** The can's whole printed skin: the fruit's colour, the stickers that were stuck on, and the wish on a label facing the front. */
/**
 * Paint zones onto a material by where each pixel is on the model, with a clean edge: the shader mixes colour, metal and opacity
 * from the position, so the line between the blue body and the grey feet is straight whatever the mesh underneath looks like.
 */
/** How far the glass of the jug is shaken right now, in the model's own units. Only the glass moves; the collar is part of the base. */
const jugShake = { value: new Vector2() };
/** Where the surface of the juice in the jug is, how much of it still runs down the glass after pouring, and in what colour. */
const juiceLevel = { value: 0 };
const wetFilm = { value: 0 };
const wetColor = { value: new Color() };
const NOISE = `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
`;

/** Real glass is almost nothing face on and bright at its edges: the alpha comes from the angle and from what it reflects. */
function clearGlass(mat: MeshPhysicalMaterial, face: number, edge: number, wet = false) {
  const before = mat.onBeforeCompile;
  const key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh, r) => {
    before.call(mat, sh, r);
    sh.uniforms.uWet = wetFilm;
    sh.uniforms.uWetColor = wetColor;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uWet;\nuniform vec3 uWetColor;\n${NOISE}`)
      .replace('#include <opaque_fragment>', `
        float nv = abs(dot(normal, normalize(vViewPosition)));
        float body = mix(${face.toFixed(3)}, ${edge.toFixed(3)}, pow(1.0 - nv, 2.5));
        vec3 sp = totalSpecular;
        vec3 tint = diffuseColor.rgb * 0.55;
        ${wet ? `float up = vLocal.y;
        float ang = atan(vLocal.x, vLocal.z) * 9.0;
        float run = vn(vec2(ang * 2.2, up * 0.35)) * 0.6 + vn(vec2(ang * 6.0, up * 1.6)) * 0.4;
        float film = uWet * (1.0 - smoothstep(17.6, 19.0 + run * 1.2, up)) * smoothstep(0.32, 0.72, run + (17.0 - up) * 0.05) * 0.24;
        tint = mix(tint, uWetColor, film / (film + body));
        body = max(body, film);` : ''}
        float a = clamp(body + max(sp.r, max(sp.g, sp.b)), 0.0, 1.0);
        outgoingLight = (tint * body + sp) / max(a, 0.001);
        diffuseColor.a = a;
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => `${key}|glass${face}|${edge}|${wet}`;
  return mat;
}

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
// ───────────────────────────── driver and camera ─────────────────────────────
function Driver({ gold, labels, tRef, goRef, apiRef, onReady }: { gold: boolean; labels: number; tRef: MutableRefObject<number>; goRef: MutableRefObject<boolean>; apiRef: MutableRefObject<JuiceApi | null>; onReady: () => void }) {
  const { gl } = useThree();
  const fired = useRef(false);
  const tapped = useRef(0);
  useEffect(() => {
    gl.localClippingEnabled = true;
    apiRef.current = {
      skip: () => {
        endFilmSound(cutShort(tRef.current));
        tRef.current = T_END;
      },
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, gl, tRef]);
  useFrame((_, dt) => {
    if (!goRef.current) return void (fired.current = false); // wound back: it may end again, even if it is skipped at once
    // while developing, `window.__juice = { t: 4.2 }` freezes the film at that second
    const dev = import.meta.env.DEV ? (window as unknown as { __juice?: { t?: number } }).__juice : undefined;
    if (dev?.t !== undefined) {
      tRef.current = dev.t;
      return;
    }
    if (tRef.current < T_END) fired.current = false; // wound back: it may end again
    const was = tRef.current;
    tRef.current = Math.min(T_END, was + Math.min(dt, 0.05) * speedAt(was));
    // an ordinary can has nothing more to show
    if (!gold && tRef.current >= T_CLOSE) tRef.current = T_END;
    const t = tRef.current;
    if (t < T_END) followFilm(t);
    else if (was < T_END) endFilmSound(false);
    // the stickers and the gold are this visitor's own, so they are not in the soundtrack
    for (let k = 0; k < labels; k++) {
      const on = stickAt(k, labels) + STICK - 0.04;
      if (was < on && t >= on && t < T_END && performance.now() - tapped.current > 95) {
        tapped.current = performance.now();
        playTap();
      }
    }
    if (gold && was < T_GOLD && t >= T_GOLD && t < T_END) playGold();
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
function Painter({ focus, go, printed, tRef, goRef, loadedRef, boardRef, skip, onPrimed, onStart, onSharpness }: { focus: FarFocus; /** The labels of this very can are painted and with the graphics card. */ printed: boolean; go: boolean; tRef: MutableRefObject<number>; goRef: MutableRefObject<boolean>; loadedRef: MutableRefObject<boolean>; boardRef: MutableRefObject<boolean>; skip: () => void; onPrimed: () => void; onStart?: () => void; onSharpness: (dpr: number) => void }) {
  const phase = useRef<'wait' | 'shaders' | 'objects' | 'primed' | 'run'>('wait');
  const at = useRef(0);
  const list = useRef<{ all: Object3D[]; drawn: Object3D[] }>({ all: [], drawn: [] });
  const live = useRef(true);
  const asked = useRef(0);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);

  // The visitor has gone back to the page: once the picture has faded, the film is wound back to its start and waits, ready,
  // for the next time. Nothing is thrown away, so nothing has to be built again.
  const { gl: canvasGl } = useThree();
  useEffect(() => {
    if (go) return;
    const rewind = () => {
      if (phase.current !== 'run') return;
      phase.current = 'primed';
      goRef.current = false;
      tRef.current = 0;
      canvasGl.setRenderTarget(null);
      canvasGl.clear();
    };
    const id = window.setTimeout(rewind, 340);
    return () => {
      window.clearTimeout(id);
      rewind();
    };
  }, [go, goRef, tRef, canvasGl]);

  const pace = useMemo(createPace, []);
  useFrame(({ gl, scene, camera, size, viewport, setDpr }, dt) => {
    if (phase.current === 'run') {
      if (!pace(dt)) return;
      const want = sharpness(size.width, size.height, tRef.current >= T_END ? STILL : FILM, tRef.current < T_END);
      if (Math.abs(want - viewport.dpr) > 0.01) {
        // just before the picture is painted, so the change of size is never seen as an empty one
        setDpr(want);
        onSharpness(want);
      }
      // (from here on nothing on the back wall changes any more but where it is seen from)
      return focus.paint(gl, scene, camera, { settled: tRef.current > T_HIT + 1 });
    }
    if (phase.current === 'primed') {
      // ready and waiting for the button; then for the page's fruit to lose its shadow
      if (!go || !letGo()) return void (asked.current = 0);
      // the label is painted for this wish and sent to the card now, while the page still moves by itself, and not in the middle of the film
      asked.current ||= performance.now();
      if (!printed && performance.now() - asked.current < 900) return;
      phase.current = 'run';
      goRef.current = true;
      // less motion asked for: straight to the finished can
      if (wantsCalm()) skip();
      focus.paint(gl, scene, camera);
      onStart?.();
      return;
    }
    if (phase.current === 'wait') {
      if (!loadedRef.current || !boardRef.current) return;
      phase.current = 'shaders';
      const next = () => {
        if (!live.current) return;
        scene.traverse((o) => {
          list.current.all.push(o);
          if ((o as Mesh).isMesh || (o as unknown as { isPoints?: boolean }).isPoints) list.current.drawn.push(o);
        });
        phase.current = 'objects';
      };
      focus.split(scene);
      // the stickers too: whichever are chosen, they are with the card already
      void loadAllStickerTextures().then((all) => live.current && Object.values(all).forEach((map) => gl.initTexture(map))).catch(() => undefined);
      focus.compile(gl, scene, camera).then(next, next);
      return;
    }
    if (phase.current !== 'objects') return;
    if (!go && !quietFor(300)) return;

    const PER_FRAME = rushed() ? 24 : 8; // few enough that a sticker being dragged meanwhile does not stutter
    const { all, drawn } = list.current;
    const from = at.current;
    const was = all.map((o) => [o.visible, o.frustumCulled] as const);
    all.forEach((o) => {
      o.visible = true;
      o.frustumCulled = false;
    });
    const layers = drawn.map((o) => o.layers.mask);
    drawn.forEach((o, k) => {
      // hidden by layer, not by visibility, so that whatever hangs from it can still be drawn
      if (k < from || k >= from + PER_FRAME) o.layers.disableAll();
    });
    gl.setScissorTest(true);
    gl.setScissor(0, 0, 1, 1);
    focus.paint(gl, scene, camera, { probe: true });
    gl.setScissorTest(false);
    drawn.forEach((o, k) => {
      o.layers.mask = layers[k];
    });
    all.forEach((o, k) => {
      [o.visible, o.frustumCulled] = was[k];
    });
    at.current += PER_FRAME;
    if (at.current < drawn.length) return;

    list.current = { all: [], drawn: [] };
    phase.current = 'primed';
    keepShaders(gl);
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
    // pulled back and raised while the jug is tipped, so the lip, the stream and the can are all in frame
    const pour = easeInOut(seg(t, T_POUR0 - 0.4, T_POUR0 + 0.6)) * (1 - easeInOut(seg(t, T_POUR1, T_POUR1 + 0.9)));
    // the wish is what all this was for: at the end the camera comes up to the can
    const close = easeInOut(seg(t, T_STRAW + 0.3, T_CLOSE));
    // a step closer while the can is dressed: that is what there is to see
    const dress = easeInOut(seg(t, T_CAN_IN + 0.9, T_DRESS + 0.4)) * (1 - easeInOut(seg(t, T_POUR0 - 0.5, T_POUR0 + 0.5)));
    const x = X_B * toB + 1.4 * toCan + (X_C - X_B - 1.4) * toFinal + (narrow ? 1.1 : 0.75) * dress;
    const baseDist = ((narrow ? 11 : 8.2) * (1 + 0.24 * toB + 0.26 * pour)) / (1 + 0.14 * toFinal) * (1 - 0.26 * close) * (1 - 0.24 * dress);
    // it looks down into the can while it is filled and shut, then comes back level to read the wish
    const above = 2.6 * easeInOut(seg(t, T_POUR0 + 0.3, T_POUR0 + 1.7)) * (1 - 0.25 * toFinal) * (1 - 0.72 * close);
    const baseY = 1.25 + 0.35 * toB + above;
    const baseLook = 0.1 + 0.9 * toB + 0.6 * pour - 0.5 * toFinal - 0.36 * close - 0.55 * dress;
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

// it stands far back, a finger's breadth high and out of focus: a phone gets one with a twelfth of the triangles
const PHONE = window.matchMedia('(hover: none) and (max-width: 700px)').matches;
const JAM_JAR = asset(PHONE ? 'models/juice/jamjar-phone.glb' : 'models/juice/jamjar.glb');

/** A jar of jam: real glass, a cloth cap tied with string, and the jam itself in the colour of the shelf. */
function JamJar({ x, y, h, fill, variant }: { x: number; y: number; h: number; fill: string; variant: number }) {
  const gltf = useLoader(GLTFLoader, JAM_JAR);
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

/** A strawberry's skin: deep red, paler towards the stalk, with rows of golden seeds that sit in small dents. */
function strawberryTextures(): [CanvasTexture, CanvasTexture] {
  const [c, ctx] = canvas(256, 256);
  const [bc, bump] = canvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#f0a08a');
  g.addColorStop(0.12, '#e2323a');
  g.addColorStop(0.6, '#cf1626');
  g.addColorStop(1, '#a80d1c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  bump.fillStyle = '#c0c0c0';
  bump.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 11; row++)
    for (let i = 0; i < 14; i++) {
      const k = i + row * 14;
      const x = ((i + (row % 2) * 0.5) * 256) / 14 + (rnd(k, 3) - 0.5) * 4;
      const y = 22 + row * 21 + (rnd(k, 4) - 0.5) * 5;
      const dent = bump.createRadialGradient(x, y, 0, x, y, 7);
      dent.addColorStop(0, '#303030');
      dent.addColorStop(1, 'rgba(192,192,192,0)');
      bump.fillStyle = dent;
      bump.fillRect(x - 7, y - 7, 14, 14);
      bump.fillStyle = '#b0b0b0';
      ctx.fillStyle = 'rgba(90,0,8,0.35)';
      for (const [to, r, fill] of [
        [ctx, 3.4, 'rgba(90,0,8,0.35)'],
        [ctx, 2, '#f3cf6a'],
        [bump, 1.8, '#b0b0b0'],
      ] as const) {
        to.fillStyle = fill;
        to.beginPath();
        to.ellipse(x, y, r * 0.7, r * 1.25, 0, 0, Math.PI * 2);
        to.fill();
      }
    }
  return [tex(c, true), tex(bc, true)];
}

/** The green cap: narrow leaves that bend out and down from the stalk. */
function calyxGeometry(): BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  const LEAVES = 8;
  for (let l = 0; l < LEAVES; l++) {
    const a = (l / LEAVES) * Math.PI * 2;
    const long = 0.62 + rnd(l, 91) * 0.24;
    const from = pos.length / 3;
    for (let s = 0; s <= 4; s++) {
      const u = s / 4;
      const r = u * long;
      const y = 0.96 + 0.16 * Math.sin(u * 2.2) - 0.24 * u * u;
      const w = 0.17 * Math.sin(Math.PI * Math.min(1, 0.18 + u * 0.82));
      for (const e of [-1, 1]) pos.push(Math.cos(a) * r - Math.sin(a) * w * e, y, Math.sin(a) * r + Math.cos(a) * w * e);
      if (s < 4) idx.push(from + s * 2, from + s * 2 + 1, from + s * 2 + 2, from + s * 2 + 1, from + s * 2 + 3, from + s * 2 + 2);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * Strawberries tipped into a crate: each is a ball that sinks until it lies on others, and none gets past the boards. Over the rim
 * the heap draws in, so it stands above the crate without hanging over it.
 */
function heapOf(w: number, seed: number): Matrix4[] {
  const hx = 0.425 * w - 0.03;
  const hz = 0.35;
  const rim = 0.94;
  const n = Math.round(w * 41);
  const p = Array.from({ length: n }, (_, i) => {
    const k = i + seed;
    const size = 0.122 + rnd(k, 37) * 0.03;
    return { x: (rnd(k, 31) - 0.5) * 2 * hx, y: 0.2 + (i / n) * 1.0, z: (rnd(k, 32) - 0.5) * 2 * hz, size, r: size * 0.93 };
  });
  for (let round = 0; round < 130; round++) {
    for (const a of p) a.y -= 0.012;
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const a = p[i];
        const b = p[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dz = b.z - a.z;
        const reach = a.r + b.r;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= reach * reach || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const push = ((reach - d) / d) * 0.5;
        a.x -= dx * push;
        a.y -= dy * push;
        a.z -= dz * push;
        b.x += dx * push;
        b.y += dy * push;
        b.z += dz * push;
      }
    for (const a of p) {
      const over = Math.max(0, a.y - rim);
      // the longest berry, however it lies, stays this far from the boards
      const x = Math.max(0.05, hx - a.size * 1.06 - over * 1.6);
      const z = Math.max(0.02, hz - a.size * 1.06 - over * 0.2);
      a.x = MathUtils.clamp(a.x, -x, x);
      a.z = MathUtils.clamp(a.z, -z, z);
      a.y = Math.max(0.08 + a.size, a.y);
    }
  }
  const at = new Vector3();
  const turn = new Quaternion();
  const e = new Euler();
  const size = new Vector3();
  return p.map((a, i) => {
    const k = i + seed;
    e.set((rnd(k, 34) - 0.5) * 2.4, rnd(k, 35) * 6.28, Math.PI / 2 + (rnd(k, 36) - 0.5) * 1.5);
    return new Matrix4().compose(at.set(a.x, a.y, a.z), turn.setFromEuler(e), size.setScalar(a.size));
  });
}

/** A wooden crate full of strawberries, with a soft shadow under it. */
function Crate({ x, w = 2.2, seed = 0, shadow }: { x: number; w?: number; seed?: number; shadow: Material }) {
  const crateGltf = useLoader(GLTFLoader, asset('models/juice/crate.glb'));
  const parts = useMemo(() => crateParts(crateGltf.scene), [crateGltf]);
  const berryGeo = useMemo(() => {
    const prof = [new Vector2(0.001, -1.05), new Vector2(0.16, -1), new Vector2(0.38, -0.8), new Vector2(0.62, -0.45), new Vector2(0.82, 0), new Vector2(0.88, 0.38), new Vector2(0.78, 0.72), new Vector2(0.5, 0.92), new Vector2(0.001, 0.96)];
    return new LatheGeometry(new SplineCurve(prof).getPoints(PHONE ? 8 : 13), PHONE ? 9 : 16);
  }, []);
  const berryMat = useMemo(() => {
    const [map, bump] = strawberryTextures();
    return new MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.2, roughness: 0.3, envMapIntensity: 1 });
  }, []);
  const leafGeo = useMemo(calyxGeometry, []);
  const leafMat = useMemo(() => new MeshStandardMaterial({ color: '#4c9a35', roughness: 0.6, side: DoubleSide }), []);
  const berries = useMemo(() => heapOf(w, seed), [seed, w]);
  const heap = (m: InstancedMesh | null) => {
    if (!m) return;
    berries.forEach((b, i) => m.setMatrixAt(i, b));
    m.instanceMatrix.needsUpdate = true;
    // so that a crate out of the picture is left out altogether
    m.computeBoundingSphere();
  };
  return (
    <group position={[x, FLOOR, -7.6]}>
      <mesh position={[0, 0.02, 0.05]} rotation={[-Math.PI / 2, 0, 0]} material={shadow} scale={[w * 1.5, 2.4, 1]}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      {parts.map((m, n) => (
        <mesh key={n} geometry={m.geo} material={m.mat} rotation={[0, Math.PI / 2, 0]} scale={[1.25, 2.5, w]} />
      ))}
      {/* what is seen between the berries: the shade inside */}
      <mesh position={[0, 0.36, 0]}>
        <boxGeometry args={[0.85 * w - 0.4, 0.5, 0.36]} />
        <meshStandardMaterial color="#2a0f0c" roughness={0.9} />
      </mesh>
      <instancedMesh ref={heap} args={[berryGeo, berryMat, berries.length]} />
      <instancedMesh ref={heap} args={[leafGeo, leafMat, berries.length]} />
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

// Everything on the back wall fades in with the room, so all of it counts as see-through, and three.js would sort it by distance
// anew in every frame. For the large flat layers that order flips as the camera tilts: a lamp's light kept vanishing behind the
// bricks and flaring up again round the blender. So the layers have a fixed order; what stands on the shelves comes after them.
const WALL = -9;
const PANEL = -8;
const PANEL_SHADE = -7;
const LAMP_LIGHT = -6;
const CEILING_SHADE = 8;
const BULB_GLOW = 9;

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
        // some of these belong to a model and outlive this bar: their own opacity is noted once, before the first fade
        mm.userData.base ??= mm.opacity;
        list.push({ m: mm, base: mm.userData.base as number });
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
    <group ref={group} name="far">
      {/* dark wood panelling below the shelves, with a rail on top, like the front of a bar */}
      <mesh position={[10, FLOOR + 1.2, -8.92]} renderOrder={PANEL}>
        <planeGeometry args={[110, 2.4]} />
        <meshStandardMaterial map={wood} roughness={0.7} />
      </mesh>
      <mesh position={[10, FLOOR + 2.45, -8.8]}>
        <boxGeometry args={[110, 0.14, 0.3]} />
        <meshStandardMaterial color={WOOD} roughness={0.6} />
      </mesh>
      {/* the foot of the wall is darker, where the counter shuts the light out */}
      <mesh position={[10, FLOOR + 1.1, -8.86]} rotation={[0, 0, Math.PI]} renderOrder={PANEL_SHADE}>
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
      <group name="near">
        <Crate x={-8.8} w={2.6} seed={300} shadow={shadowMat} />
        <Crate x={-5.7} w={2.4} shadow={shadowMat} />
        <Crate x={20.6} w={2.6} seed={600} shadow={shadowMat} />
      </group>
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
          <mesh scale={0.9} renderOrder={BULB_GLOW}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial map={glow} transparent opacity={0.55} depthWrite={false} fog={false} />
          </mesh>
        </group>
      ))}
      {/* a faint, steady pool of light on the wall under each lamp */}
      {lampXs.map((lx) => (
        <mesh key={lx} position={[lx, 3.4, -8.88]} renderOrder={LAMP_LIGHT}>
          <planeGeometry args={[7, 7]} />
          <meshBasicMaterial map={glow} transparent opacity={0.13} depthWrite={false} fog={false} />
        </mesh>
      ))}
      {/* the room falls into shadow towards the ceiling, which pulls the eye to the counter */}
      <mesh position={[10, 5.2, -8.4]} renderOrder={CEILING_SHADE}>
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
    t.repeat.set(11, 3.33);
    return t;
  }, []);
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
      <mesh name="far" position={[10, 5, -9]} renderOrder={WALL}>
        <planeGeometry args={[110, 17]} />
        <meshStandardMaterial ref={wallMat} map={wall} bumpMap={wall} bumpScale={0.8} color="#b09c92" roughness={0.95} transparent opacity={0} />
      </mesh>
      <Bar fadeRef={fade} accent={accent} fruit={fruit} />
      <mesh position={[10, FLOOR, 5.55]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[110, 28.9]} />
        <meshStandardMaterial ref={counterMat} map={counter} bumpMap={counter} bumpScale={0.6} color="#d9cdb4" roughness={0.5} envMapIntensity={0.6} transparent opacity={0} />
      </mesh>
      <Dust fadeRef={fade} />
    </>
  );
}

// ───────────────────────────── scene A: the board ─────────────────────────────
/** An irregular wet spot: a lobed blot with a few satellites, denser at its rim, as a drying drop is. */
function splatTexture(): CanvasTexture {
  const [c, ctx] = canvas(256, 256);
  const blot = (cx: number, cy: number, R: number, k: number) => {
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const r = R * (1 + 0.13 * Math.sin(a * 3 + k) + 0.09 * Math.sin(a * 5 + k * 2.1) + 0.05 * Math.sin(a * 11 + k * 3.7));
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.15);
    g.addColorStop(0, 'rgba(255,255,255,0.62)');
    g.addColorStop(0.7, 'rgba(255,255,255,0.7)');
    g.addColorStop(0.9, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0.75)');
    ctx.fillStyle = g;
    ctx.fill();
  };
  blot(112, 128, 74, 1);
  for (let i = 0; i < 9; i++) blot(188 + rnd(i, 81) * 52, 128 + (rnd(i, 82) - 0.5) * 110, 3 + rnd(i, 83) * 9, i);
  return tex(c);
}

/** A spray of juice: mostly fine streaks thrown out fast, a few heavier drops, and the wet spots they leave. Two draw calls. */
function Spray({ tRef, t0, origin, count, speed, spread, accent, life }: { tRef: MutableRefObject<number>; t0: number; origin: Vector3; count: number; speed: number; spread: Vector3; accent: string; life: number }) {
  const dropsRef = useRef<InstancedMesh>(null);
  const stainsRef = useRef<InstancedMesh>(null);
  const splat = useMemo(() => splatTexture(), []);
  const dropMat = useMemo(() => {
    // a drop is a lens: see-through in the middle, deep at the rim, lit from below where the lamp comes out, one hard glint
    const m = new MeshStandardMaterial({ color: accent, roughness: 0.05, envMapIntensity: 1.4, transparent: true, depthWrite: false });
    m.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 n = normalize(normal);
        float rim = 1.0 - abs(dot(n, normalize(vViewPosition)));
        vec3 body = diffuseColor.rgb * mix(1.45, 0.5, smoothstep(0.35, 1.0, rim)) * (0.62 + 0.75 * smoothstep(0.3, -0.8, n.y));
        diffuseColor.a = clamp(mix(0.74, 0.97, rim * rim) + max(totalSpecular.r, totalSpecular.g), 0.0, 1.0);
        outgoingLight = body + totalSpecular;
        #include <opaque_fragment>`);
    };
    return m;
  }, [accent]);
  const wet = useMemo(() => new Color(accent).multiplyScalar(0.62), [accent]);
  const drops = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const a = rnd(i, 1) * Math.PI * 2;
        // the small ones leave fastest; the heavy ones fall short
        const big = Math.pow(rnd(i, 4), 5);
        const sz = 0.005 + 0.008 * rnd(i, 8) + big * 0.032;
        const fast = MathUtils.lerp(1.7, 0.7, Math.min(1, sz / 0.03));
        // jets: the angles bunch up, as they do between the wedges
        const jet = Math.round((a / (Math.PI * 2)) * 11) / 11 * Math.PI * 2;
        const dir = MathUtils.lerp(a, jet, 0.45 * rnd(i, 10));
        const r = speed * (0.3 + rnd(i, 2) * 1.0) * fast;
        const v = new Vector3(Math.cos(dir) * r * (spread.x / 4.4 + 0.2), speed * (0.12 + Math.pow(rnd(i, 3), 1.6) * 1.05) * Math.sqrt(fast), Math.sin(dir) * r * (spread.z / 2.6) * 0.85);
        const land = (v.y + Math.sqrt(v.y * v.y + 2 * G * Math.max(0, origin.y - BOARD_TOP))) / G;
        // torn off all round the fruit, not out of one point
        const ox = origin.x + Math.cos(a) * 0.42 * Math.sqrt(rnd(i, 11));
        const oz = origin.z + Math.sin(a) * 0.34 * Math.sqrt(rnd(i, 11));
        return { v, ox, oz, s: sz, land, lx: ox + v.x * land, lz: oz + v.z * land, spot: sz * (3 + rnd(i, 6) * 3.4), run: 1 + Math.min(1.6, r * 0.22) * rnd(i, 9), ang: -Math.atan2(v.z, v.x) };
      }),
    [count, speed, spread, origin],
  );
  const o = useMemo(() => new Object3D(), []);
  const up = useMemo(() => new Vector3(0, 1, 0), []);
  const vel = useMemo(() => new Vector3(), []);
  const flat = useMemo(() => new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2), []);
  const turn = useMemo(() => new Quaternion(), []);
  useFrame(() => {
    const t = tRef.current - t0;
    const dm = dropsRef.current;
    const sm = stainsRef.current;
    if (!dm || !sm) return;
    dm.visible = t > 0 && t < life;
    sm.visible = t > 0;
    if (t <= 0) return;
    drops.forEach((d, i) => {
      if (dm.visible) {
        const y = origin.y + d.v.y * t - 0.5 * G * t * t;
        if (t > d.land) o.scale.setScalar(0);
        else {
          vel.set(d.v.x, d.v.y - G * t, d.v.z);
          const sp = vel.length();
          o.position.set(d.ox + d.v.x * t, y, d.oz + d.v.z * t);
          o.quaternion.setFromUnitVectors(up, vel.normalize());
          // drawn as a camera sees it: smeared along its path for a 1/100 s shutter, longest while it is young
          const smear = sp * (0.0025 + 0.006 * Math.exp(-t * 9));
          o.scale.set(d.s * 0.85, d.s + smear, d.s * 0.85);
        }
        o.updateMatrix();
        dm.setMatrixAt(i, o.matrix);
      }
      const sa = t - d.land;
      if (sa < 0.6) {
        const on = sa > 0 && Math.abs(d.lx) < 3.0 && Math.abs(d.lz) < 1.95;
        const grow = on ? 1 - Math.exp(-sa * 22) : 0;
        o.position.set(d.lx, BOARD_TOP + 0.004 + i * 0.000004, d.lz);
        o.quaternion.copy(turn.setFromAxisAngle(up, d.ang)).multiply(flat);
        o.scale.set(d.spot * 2 * d.run * grow, d.spot * 2 * grow, 1);
        o.updateMatrix();
        sm.setMatrixAt(i, o.matrix);
        sm.instanceMatrix.needsUpdate = true;
      }
    });
    if (dm.visible) dm.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={dropsRef} args={[undefined, undefined, count]} frustumCulled={false} visible={false}>
        <sphereGeometry args={[1, 8, 8]} />
        <primitive object={dropMat} attach="material" />
      </instancedMesh>
      <instancedMesh ref={stainsRef} args={[undefined, undefined, count]} frustumCulled={false} visible={false} renderOrder={1}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial map={splat} color={wet} roughness={0.07} envMapIntensity={1.4} transparent opacity={0.72} depthWrite={false} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-3} />
      </instancedMesh>
    </>
  );
}

/** A sticker on the fruit. The same material on the falling fruit and on its wedges. */
const decalMaterial = (d: FruitExport['decals'][number]) =>
  new MeshStandardMaterial({ map: d.texture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 - d.order, polygonOffsetUnits: -4 - d.order, roughness: 0.5 });
const iceMaterial = (from: MeshStandardMaterial) =>
  clearGlass(new MeshPhysicalMaterial({ color: '#f4faff', transparent: true, roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, normalMap: from.normalMap, depthWrite: false, side: DoubleSide }), 0.2, 0.85);

function BoardScene({ fruit, data, tRef }: { fruit: FruitId; data: FruitExport; tRef: MutableRefObject<number> }) {
  const boardGltf = useLoader(GLTFLoader, asset('models/juice/board.glb'));
  const shadowMat = useFlatShadow();
  const boardModel = useMemo(() => {
    const m = cloneModel(boardGltf.scene);
    m.traverse((o) => {
      if (o instanceof Mesh) (o.material as MeshStandardMaterial).envMapIntensity = 0.55;
    });
    return m;
  }, [boardGltf]);
  const cut = useCut(fruit, data);
  const boardRef = useRef<Group>(null);
  const shadow = useRef<Mesh>(null);
  const origin = useMemo(() => new Vector3(0, BOARD_TOP + 0.18, 0), []);
  const spread = useMemo(() => new Vector3(4.4, 0, 2.6), []);

  useFrame(() => {
    const t = tRef.current;
    const k = Math.min(1, t / T_HIT);
    const since = t - T_HIT;
    if (boardRef.current) boardRef.current.position.y = FLOOR - (since > 0 ? 0.07 * WEIGHT[fruit] * Math.exp(-since * 8) * Math.abs(Math.cos(since * 12)) : 0);
    if (shadow.current) {
      // it gathers under the fruit as it comes near, and is gone when the wedges cast their own
      const near = k * k;
      shadow.current.visible = t < T_HIT;
      shadow.current.position.set(0, BOARD_TOP + 0.004, 0);
      shadow.current.scale.set(3.6 * (0.45 + 0.4 * near), 2.2 * (0.45 + 0.4 * near), 1);
      (shadow.current.material as MeshBasicMaterial).opacity = 0.85 * Math.pow(near, 1.6);
    }
  });

  return (
    <group position={[X_A, 0, 0]}>
      {/* the bamboo board: 6.4 units long, 0.34 thick, its handle slot to the left; it carries the stains */}
      <group ref={boardRef} position={[0, FLOOR, 0]}>
        <group scale={[6.4, 7.2, 6.4]}>
          <primitive object={boardModel} />
        </group>
        <group position={[0, -FLOOR, 0]}>
          <Spray tRef={tRef} t0={T_HIT} origin={origin} count={260} speed={3.2} spread={spread} accent={JUICE[fruit]} life={1.3} />
        </group>
      </group>
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} material={shadowMat} renderOrder={1}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      <FallingFruit fruit={fruit} data={data} cut={cut} tRef={tRef} decalMat={decalMaterial} originRef={START} />
      <Pieces fruit={fruit} data={data} cut={cut} tRef={tRef} iceMaterial={iceMaterial} />
      <Labels fruit={fruit} data={data} cut={cut} tRef={tRef} />
    </group>
  );
}

// ───────────────────────────── scene B: the blender ─────────────────────────────
const JUG_Y0 = JUG_FLOOR - (FLOOR + PIVOT_L); // inside floor and rim of the jug, relative to its pivot
const JUG_Y1 = FLOOR + 22.7 * S_B - (FLOOR + PIVOT_L);

/** The inside of the jug as a closed volume, so the surface of the juice can be capped wherever the level cuts it. */
function juiceVolume(accent: string) {
  const pts: Vector2[] = [new Vector2(0, JUG_Y0 - 0.1), new Vector2(JUG_R0 - 0.02, JUG_Y0 - 0.1)];
  const N = 8;
  for (let i = 0; i <= N; i++) {
    const h = i / N;
    pts.push(new Vector2(MathUtils.lerp(JUG_R0, JUG_R1, h) - 0.008, MathUtils.lerp(JUG_Y0, JUG_Y1, h)));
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
  const RINGS = 56;
  const LEAD = 8;
  const SIDES = 14;
  const tmp2 = useMemo(() => new Vector3(), []);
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
    const q = 0.028 + 0.062 * flow;
    const v0 = 0.75; // it creeps over the lip, then only gravity speeds it up
    const pos = geo.getAttribute('position') as BufferAttribute;
    // the first rings are the tongue inside the jug: from where the juice ends, up along the wall, to the lip
    const pv = l.parent as Object3D;
    const wall = (h: number) => tmp2.set(MathUtils.lerp(JUG_R0, JUG_R1, h) - 0.012, MathUtils.lerp(JUG_Y0, JUG_Y1, h), 0).applyMatrix4(pv.matrixWorld);
    let wet = 1; // how far up the wall the juice still stands
    while (wet > 0.05 && wall(wet).y > juiceLevel.value - 0.02) wet -= 0.03;
    for (let r = 0; r < LEAD; r++) {
      const u = r / LEAD;
      wall(MathUtils.lerp(wet, 1, u));
      const w = MathUtils.lerp(0.3, 0.12, Math.sqrt(u)) * (0.4 + 0.6 * flow);
      for (let k = 0; k < SIDES; k++) {
        const a = (k / SIDES) * Math.PI * 2;
        pos.setXYZ(r * SIDES + k, tmp2.x + Math.cos(a) * 0.012, tmp2.y + 0.012 + Math.cos(a) * 0.012, Math.sin(a) * w);
      }
    }
    for (let r = LEAD; r < RINGS; r++) {
      const s = (r - LEAD) / (RINGS - 1 - LEAD);
      const tau = s * T;
      const vy = G * tau;
      const cx = tmp.x + vx * tau;
      const cy = tmp.y - 0.5 * G * tau * tau;
      // the same juice passes every height, so the stream thins as it speeds up: the section goes as 1 / speed
      const thin = Math.sqrt(v0 / Math.hypot(v0, vy));
      // waves ride down with the juice (they keep their place on the falling liquid) and grow on the way
      const mat = t - tau;
      const w1 = Math.sin(mat * 31) * 0.5 + Math.sin(mat * 53 + 1.3) * 0.3 + Math.sin(mat * 97 + 4) * 0.2;
      const rad = q * thin * (1 + w1 * 0.34 * s);
      const sheet = Math.exp(-s * 9); // a wide, thin tongue at the lip that gathers into a cord
      const swing = Math.sin(mat * 13) * 0.02 * s;
      const twist = s * 5 + mat * 2;
      for (let k = 0; k < SIDES; k++) {
        const a = (k / SIDES) * Math.PI * 2;
        const lobe = 1 + 0.2 * (1 - sheet) * Math.sin(2 * a + twist);
        pos.setXYZ(r * SIDES + k, cx + swing + Math.cos(a) * rad * lobe * (1 - 0.45 * sheet), cy, Math.sin(a) * rad * lobe * (1.1 + 2.4 * sheet));
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
  });
  return (
    <mesh ref={mesh} geometry={geo} frustumCulled={false}>
      <meshPhysicalMaterial color={juice} roughness={0.12} envMapIntensity={1.3} emissive={juice} emissiveIntensity={0.1} side={DoubleSide} />
    </mesh>
  );
}

/** What happens where the stream lands: a crown of drops thrown up from the juice in the can. */
function Splash({ tRef, accent, flowRef }: { tRef: MutableRefObject<number>; accent: string; flowRef: MutableRefObject<number> }) {
  const refs = useRef<Array<Mesh | null>>([]);
  const drops = useMemo(() => Array.from({ length: 22 }, (_, i) => ({ a: rnd(i, 1) * 6.283, v: 0.7 + rnd(i, 2) * 1.1, up: 1.4 + rnd(i, 3) * 1.8, s: 0.005 + Math.pow(rnd(i, 4), 3) * 0.016, p: rnd(i, 5) })), []);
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
      m.scale.set(d.s, d.s * 2.2, d.s);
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
          <meshStandardMaterial color={accent} roughness={0.1} emissive={accent} emissiveIntensity={0.08} />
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
  // The body of the blender is round, so each mark is laid on its surface where it stands: found by a ray from the front, and
  // turned to lie flat on the enamel.
  const marks = useMemo(() => {
    const ray = new Raycaster();
    const forward = new Vector3(0, 0, 1);
    const n = new Vector3();
    const out: Array<{ at: Vector3; turn: Quaternion }> = [];
    for (let k = 0; k < 7; k++) {
      const a = (200 - (k * 220) / 6) * (Math.PI / 180); // from low on the left, over the top, to low on the right
      const x = knob.x + Math.cos(a) * knob.r * 1.62;
      const y = knob.y + Math.sin(a) * knob.r * 1.62;
      ray.set(new Vector3(x, y, knob.z + 4), new Vector3(0, 0, -1));
      const hit = ray.intersectObject(base, true).find((h) => h.face);
      if (!hit?.face) continue;
      n.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
      if (n.z < 0) n.negate();
      const turn = new Quaternion().setFromUnitVectors(forward, n).multiply(new Quaternion().setFromAxisAngle(forward, a - Math.PI / 2));
      out.push({ at: hit.point.clone().addScaledVector(n, 0.012), turn });
    }
    return out;
  }, [base, knob]);
  // the round window over the dial is a lamp: it is lit while the blades run
  const lamp = useRef<MeshPhysicalMaterial>(null);
  const port = useMemo(() => {
    // the model has a round well for it over the dial: the lamp stands in the well, its rim on the enamel round it
    const x = 0;
    const y = 7.68;
    const hit = (dy: number) => new Raycaster(new Vector3(x, y + dy, knob.z + 4), new Vector3(0, 0, -1)).intersectObject(base, true).find((h) => h.face)?.point;
    const over = hit(0.62);
    const under = hit(-0.62);
    if (!over || !under) return null;
    const slope = Math.atan2(under.z - over.z, over.y - under.y);
    return { at: new Vector3(x, y, (over.z + under.z) / 2), turn: new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -slope) };
  }, [base, knob]);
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
    if (lamp.current) lamp.current.emissiveIntensity = 0.12 + 1.5 * on;
  });
  return (
    <>
      {marks.map((m, k) => (
        <mesh key={k} position={m.at} quaternion={m.turn}>
          <planeGeometry args={[knob.r * 0.08, knob.r * (k === 0 || k === 6 ? 0.36 : 0.24)]} />
          <meshStandardMaterial color="#2a3036" roughness={0.6} />
        </mesh>
      ))}
      {port && (
        <group position={port.at} quaternion={port.turn}>
          {/* a domed lens, a little below the rim */}
          <mesh position={[0, 0, 0.01]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.34, 1]}>
            <sphereGeometry args={[0.44, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshPhysicalMaterial ref={lamp} color="#7a3d14" emissive="#ff8a2a" emissiveIntensity={0.12} roughness={0.2} clearcoat={1} clearcoatRoughness={0.05} />
          </mesh>
          <mesh>
            <torusGeometry args={[0.45, 0.055, 12, 56]} />
            <meshStandardMaterial color="#dfe4e8" metalness={1} roughness={0.2} />
          </mesh>
        </group>
      )}
    <group position={[knob.x, knob.y, knob.z + 0.03]}>
      <group ref={pointer} position={[0, 0, 0.04]}>
        <mesh>
          <circleGeometry args={[knob.r * 0.95, 40]} />
          <meshStandardMaterial map={cap} roughness={0.35} />
        </mesh>
      </group>
    </group>
    </>
  );
}

/** What is seen when the jug is off: the seat it stood in, and the toothed coupling that turns the blades. */
function Socket() {
  const teeth = useMemo(() => {
    const sh = new Shape();
    for (let k = 0; k <= 48; k++) {
      const a = (k / 48) * Math.PI * 2;
      const r = k % 8 < 4 ? 0.62 : 0.44;
      if (k) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else sh.moveTo(r, 0);
    }
    return new ExtrudeGeometry(sh, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 });
  }, []);
  return (
    <group position={[0, 10.54, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh position={[0, 0, 0.01]}>
        <ringGeometry args={[1.3, 2.72, 72]} />
        <meshStandardMaterial color="#33393f" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0, 0.05]}>
        <torusGeometry args={[2.72, 0.07, 10, 72]} />
        <meshStandardMaterial color="#dfe4e8" metalness={1} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <circleGeometry args={[1.32, 48]} />
        <meshStandardMaterial color="#aeb5bc" metalness={0.9} roughness={0.35} />
      </mesh>
      <mesh geometry={teeth} position={[0, 0, 0.04]}>
        <meshStandardMaterial color="#23272b" roughness={0.6} />
      </mesh>
    </group>
  );
}

/** The scale printed on the front of the jug: a line for every hundred millilitres, a number for every second one. */
function scaleTexture(): CanvasTexture {
  const [c, ctx] = canvas(256, 512);
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = "700 30px 'Archivo', Arial, sans-serif";
  ctx.textBaseline = 'middle';
  ctx.lineCap = 'round';
  for (let i = 1; i <= 8; i++) {
    const y = 500 - i * 56;
    const main = i % 2 === 0;
    ctx.lineWidth = main ? 5 : 3;
    ctx.beginPath();
    ctx.moveTo(40, y);
    ctx.lineTo(main ? 110 : 80, y);
    ctx.stroke();
    if (main) ctx.fillText(String(i * 100), 128, y + 1);
  }
  ctx.font = "700 24px 'Archivo', Arial, sans-serif";
  ctx.fillText('ml', 128, 18);
  return tex(c);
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
  const shadowMat = useFootShadow();
  // printed on the outside of the glass, a narrow strip that follows its curve and leans with it
  const print = useMemo(() => {
    const from = JUG_Y0 + 0.16;
    const to = JUG_Y1 - 0.42;
    const at = (y: number) => MathUtils.lerp(JUG_R0 + 0.028, JUG_R1 + 0.028, (y - JUG_Y0) / (JUG_Y1 - JUG_Y0));
    const g = new CylinderGeometry(at(to), at(from), to - from, 16, 1, true, -0.62, 0.62);
    g.translate(0, (from + to) / 2, 0);
    return { g, map: scaleTexture() };
  }, []);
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
        o.material = clearGlass(zoned(new MeshPhysicalMaterial({ color: glassTint, transparent: true, opacity: 1, roughness: 0.06, metalness: 0, envMapIntensity: 1.1, side: DoubleSide, depthWrite: false }), zones.replace(/diffuseColor.rgb = [^;]*;/, '') + `\nfloat low = 1.0 - smoothstep(11.6, 14.2, vLocal.y);\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.52, 0.54, 0.58), low * 0.75);\n`, 'out', true), 0.025, 0.42, true);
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
        o.material = clearGlass(new MeshPhysicalMaterial({ color: '#e3e9ec', transparent: true, roughness: 0.16, envMapIntensity: 1.1, side: DoubleSide, depthWrite: false }), 0.16, 0.6);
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

  const juiceNow = useMemo(() => ({ uLevel: { value: 0 }, uTime: { value: 0 }, uMix: { value: 0 } }), []);
  const material = useMemo(() => {
    const m = new MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.35, envMapIntensity: 0.6, emissive: juiceColor, emissiveIntensity: 0.16, clippingPlanes: [clip] });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, juiceNow);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position;\nvW = (modelMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vW;\nvarying vec3 vL;\nuniform float uLevel;\nuniform float uTime;\nuniform float uMix;\n${NOISE}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float an = atan(vL.x, vL.z) * 3.0;
          float down = uLevel - vW.y;
          // pulp: long soft streaks drawn round by the blades, and fine grain
          float pulp = vn(vec2(an * 1.6 + uTime * uMix * 5.0, vL.y * 7.0)) * 0.6 + vn(vec2(an * 14.0 + uTime * uMix * 9.0, vL.y * 42.0)) * 0.4;
          diffuseColor.rgb *= 0.78 + 0.4 * pulp;
          // froth under the surface: an uneven pale band of tiny bubbles
          float rag = vn(vec2(an * 4.0, uTime * 0.15)) * 0.09 + vn(vec2(an * 17.0, vL.y * 30.0)) * 0.05;
          float froth = 1.0 - smoothstep(0.03, 0.09 + rag + 0.12 * uMix, down);
          float cell = vn(vec2(an * 34.0, vL.y * 92.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, vec3(1.0, 0.93, 0.8), 0.5) * (0.82 + 0.3 * cell), froth);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance *= 0.5 + 1.6 * pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.0);`);
    };
    return m;
  }, [juiceColor, clip, juiceNow]);
  const stencil = useMemo(() => {
    const common = { colorWrite: false, depthWrite: false, depthTest: false, clippingPlanes: [clip], stencilWrite: true, stencilFunc: AlwaysStencilFunc };
    return {
      back: new MeshBasicMaterial({ ...common, side: BackSide, stencilFail: IncrementWrapStencilOp, stencilZFail: IncrementWrapStencilOp, stencilZPass: IncrementWrapStencilOp }),
      front: new MeshBasicMaterial({ ...common, side: FrontSide, stencilFail: DecrementWrapStencilOp, stencilZFail: DecrementWrapStencilOp, stencilZPass: DecrementWrapStencilOp }),
      cap: new MeshStandardMaterial({ map: swirl, roughness: 0.3, emissive: juiceColor, emissiveIntensity: 0.05, stencilWrite: true, stencilRef: 0, stencilFunc: NotEqualStencilFunc, stencilFail: ReplaceStencilOp, stencilZFail: ReplaceStencilOp, stencilZPass: ReplaceStencilOp }),
    };
  }, [clip, swirl, juiceColor]);
  useEffect(() => {
    const c = cap.current;
    if (c) c.onAfterRender = (r) => r.clearStencil();
    return () => gl.clearStencil();
  }, [gl]);

  // pulp stuck to the glass: small specks that slide round the front of the wall while the blades run
  const fleckData = useMemo(() => Array.from({ length: 90 }, (_, i) => ({ a: rnd(i, 1), h: rnd(i, 2), s: 0.004 + rnd(i, 3) * rnd(i, 3) * 0.011, sp: 0.4 + rnd(i, 4) * 1.2 })), []);
  const fleckMat = useMemo(() => new MeshStandardMaterial({ color: new Color(accent).lerp(new Color('#fff3d8'), 0.22), roughness: 0.3, clippingPlanes: [clip] }), [accent, clip]);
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
    juiceLevel.value = level;
    juiceNow.uLevel.value = level;
    juiceNow.uTime.value = t;
    juiceNow.uMix.value = blend;
    wetFilm.value = seg(t, T_POUR0 + 0.9, T_POUR0 + 1.8) * (1 - 0.35 * seg(t, T_POUR1, T_END));
    wetColor.value.copy(juiceColor).multiplyScalar(0.75);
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
        const rx = MathUtils.lerp(JUG_R0, JUG_R1, hr) * Math.sin(ang);
        const rz = MathUtils.lerp(JUG_R0, JUG_R1, hr) * Math.cos(ang);
        tmpV.set(rx, hh, Math.abs(rz) + 0.002).applyMatrix4(pv.matrixWorld);
        tmpQ.identity();
        tmpS.setScalar(hasJuice ? d.s : 0.0001);
        m4.compose(tmpV, tmpQ, tmpS);
        f.setMatrixAt(i, m4);
      });
      f.instanceMatrix.needsUpdate = true;
    }
    if (shadow.current) {
      shadow.current.position.set(X_B + 0.12, FLOOR + 0.004, -0.08);
      shadow.current.visible = t > T_PAN_B - 1.2;
    }
  });

  return (
    <>
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} scale={[3.1, 2.9, 1]} material={shadowMat} renderOrder={1}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      {/* the base stays on the counter, its dial facing the camera */}
      <group position={[X_B, FLOOR, 0]} scale={S_B}>
        <group rotation={[0, 0, 0]}>
          <primitive object={parts.base} />
          <BaseDial base={parts.base} tRef={tRef} />
          <Socket />
        </group>
      </group>
      <group ref={pivot} position={[X_B, FLOOR + PIVOT_L, 0]} visible={false}>
        {/* the rubber ring round the jug's foot belongs to the jug: it is lifted away with it */}
        <mesh position={[0, SEAT - PIVOT_L, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.662, 0.026, 12, 72]} />
          <meshStandardMaterial color="#23272b" roughness={0.75} />
        </mesh>
        {/* the jug, its handle to the left, and the blades that turn in the bottom of it */}
        <group position={[0, -PIVOT_L, 0]} scale={S_B} rotation={[0, -Math.PI / 2, 0]}>
          <primitive object={parts.jug} />
          <primitive object={parts.blades} ref={blades} />
          <group ref={lid}>
            <primitive object={parts.lid} />
          </group>
        </group>
        <mesh geometry={print.g} renderOrder={5}>
          <meshBasicMaterial map={print.map} transparent opacity={0.85} depthWrite={false} toneMapped={false} />
        </mesh>
        <object3D ref={lip} position={[LIP_X, LIP_Y, 0]} />
        <group name="juiceGroup" visible={false}>
          <mesh geometry={volume} material={material} />
          <mesh geometry={volume} material={stencil.back} renderOrder={1} />
          <mesh geometry={volume} material={stencil.front} renderOrder={1} />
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
const GLINTS = 34;
/** Glints round a can of metal, in its light: small stars that light up, drift upwards and go out. Always built, shown only for a secret recipe. */
function Glints({ tRef, gold }: { tRef: MutableRefObject<number>; gold: Recipe | null }) {
  const light = gold ? metalOf(gold).light : '#ffffff';
  const mesh = useRef<InstancedMesh>(null);
  const star = useMemo(() => {
    const [c, ctx] = canvas(64, 64);
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.3, `${light}8c`);
    g.addColorStop(1, `${light}00`);
    ctx.fillStyle = g;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 ? 5 : 32;
      ctx.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
    }
    ctx.fill();
    return tex(c);
  }, [light]);
  const m4 = useMemo(() => new Matrix4(), []);
  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m) return;
    const shown = seg(tRef.current, T_GOLD + 0.5, T_GOLD + 1.2);
    m.visible = !!gold && shown > 0;
    if (!m.visible) return;
    for (let i = 0; i < GLINTS; i++) {
      const at = clock.elapsedTime / (2.2 + rnd(i, 61) * 2) + rnd(i, 62);
      const life = at % 1;
      const turn = Math.floor(at) * 7 + i; // a new place every time it lights up
      const a = rnd(turn, 63) * Math.PI * 2;
      const r = 0.72 + rnd(turn, 64) * 0.55;
      const s = Math.sin(life * Math.PI) ** 3 * (0.07 + rnd(i, 65) * 0.13) * shown;
      m4.makeScale(s, s, s).setPosition(X_C + Math.cos(a) * r, FLOOR + 0.2 + rnd(turn, 66) * 2.3 + life * 0.25, Math.sin(a) * r);
      m.setMatrixAt(i, m4);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, GLINTS]} frustumCulled={false} renderOrder={12} visible={false}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={star} transparent depthWrite={false} blending={AdditiveBlending} fog={false} toneMapped={false} />
    </instancedMesh>
  );
}

function Rack(props: Omit<ComponentProps<typeof SecretShelf>, 'shadow'>) {
  const shadow = useFootShadow();
  return <SecretShelf {...props} shadow={shadow} />;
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
    if (hemi.current) hemi.current.intensity = L(0.9, 0.2);
    if (key.current) {
      key.current.intensity = L(3.2, 3.0);
      key.current.color.setRGB(1, L(1, 0.9), L(1, 0.76));
      key.current.position.set(L(0.5, -4), L(7, 7), L(2.5, 3.5));
    }
    if (fill.current) fill.current.intensity = L(0.7, 0.18);
    if (back.current) back.current.intensity = L(0.9, 1.5);
    scene.environmentIntensity = 0.5 * w;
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
/** What steel, glass and aluminium reflect. Made once for the canvas and kept from film to film. */
function Studio() {
  const { gl, scene } = useThree();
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

  return null;
}

function Film({ fruit, lang, data, wish, gold, shelf, picked, onPick, tagRef, accent, accentDeep, apiRef, go, onReady, onStart, onPrimed, onSharpness }: Props & { lang: Lang; onPrimed: () => void; onSharpness: (dpr: number) => void }) {
  const tRef = useRef(0);
  const goRef = useRef(false);
  const loadedRef = useRef(false);
  const boardRef = useRef(false);
  const focus = useMemo(createFarFocus, []);
  useEffect(() => focus.dispose, [focus]);
  const dragRef = useRef<Drag>({ active: false, x: 0, pending: 0, v: 0, idle: 0 });
  const { gl, size } = useThree();
  const [print, setPrint] = useState<Awaited<ReturnType<typeof printCan>> | null>(null);
  const [printed, setPrinted] = useState<unknown>(null);

  useEffect(() => {
    let live = true;
    printCan(accent, accentDeep, wish, fruit, gold, gold?.wish[lang] ?? wish)
      .then((t) => {
        if (!live) return;
        setPrint(t);
        [t.plain, t.golden].forEach((side) => Object.values(side ?? {}).forEach((map) => map instanceof Texture && gl.initTexture(map)));
        setPrinted(data);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
    // (`data` is new for every wish, though the words may be the same)
  }, [accent, accentDeep, wish, fruit, gold, lang, data, gl]);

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
      <Driver gold={!!gold} labels={Math.min(MAX_LABELS, data.decals.length)} tRef={tRef} goRef={goRef} apiRef={apiRef} onReady={onReady} />
      {/* another fruit is another piece on the board: only that is built anew, and the film got ready again round it */}
      <Painter key={fruit} focus={focus} go={go} printed={printed === data} tRef={tRef} onPrimed={onPrimed} goRef={goRef} loadedRef={loadedRef} boardRef={boardRef} skip={() => (tRef.current = T_END)} onStart={onStart} onSharpness={onSharpness} />
      <CameraRig tRef={tRef} narrow={size.width < 700} pageScale={data.scale} />
      <Lights tRef={tRef} />
      <Suspense fallback={null}>
        <Backdrop accent={accent} fruit={fruit} tRef={tRef} />
        <Blender tRef={tRef} accent={JUICE[fruit]} />
        <Glints tRef={tRef} gold={gold} />
        {print && <Can tRef={tRef} data={data} print={print} dragRef={dragRef} accent={JUICE[fruit]} />}
        <Rack tRef={tRef} shelf={shelf} gold={gold} picked={picked} onPick={onPick} tagRef={tagRef} hung={size.width < 700 ? 'phone' : size.height > size.width ? 'pad' : null} />
        {print && <Loaded flag={loadedRef} />}
      </Suspense>
      <Suspense key={fruit} fallback={null}>
        <BoardScene fruit={fruit} data={data} tRef={tRef} />
        <Loaded flag={boardRef} />
      </Suspense>
    </>
  );
}

// (the fruit itself is the page's to fetch: asked for here as well, one broken download would be remembered as broken for good)
const MODELS = [asset('models/juice/board.glb'), asset('models/juice/ice.glb'), asset('models/juice/blender.glb'), asset('models/can.glb'), asset('models/juice/jar3d.glb'), asset('models/juice/bottle.glb'), JAM_JAR, asset('models/juice/crate.glb')];

/** Fetch the film's models ahead of time, while the visitor is still putting stickers on, so the fall starts the moment the button is pressed. */
export function preloadJuice(fruit: FruitId) {
  MODELS.forEach((u) => useLoader.preload(GLTFLoader, u));
  preloadWedges(fruit);
  prepareFilmSound(fruit);
}

/** A download that broke is remembered as broken: forgotten, it is fetched again with the next try. */
export function forgetJuice(fruit: FruitId) {
  MODELS.forEach((u) => useLoader.clear(GLTFLoader, u));
  forgetWedges(fruit);
}

// while developing: the physics can be run again from the console
if (import.meta.env.DEV) (window as unknown as { __bakeWedges?: unknown }).__bakeWedges = bake;

/** The canvas is made once and kept: it is wound back after every wish, and only the film inside it changes with the fruit. */
export default function JuiceScene({ lang, ...props }: Props & { lang: Lang }) {
  const film = `${props.fruit}-${lang}`;
  // once ready it stops drawing altogether until it is wanted
  const [primed, setPrimed] = useState('');
  // kept here as well, or the canvas would go back to its first sharpness with every change around it
  const [dpr, setDpr] = useState(() => sharpness(window.innerWidth, window.innerHeight, FILM, true));
  return (
    <Canvas frameloop={props.go || primed !== film ? 'always' : 'never'} camera={{ position: [2, 1.9, 8.2], fov: 35 }} dpr={dpr} gl={{ alpha: true, antialias: true, stencil: true, powerPreference: 'high-performance' }} onCreated={trustShaders} style={{ touchAction: 'none' }}>
      <Studio />
      <Film key={lang} lang={lang} {...props} onSharpness={setDpr} onPrimed={() => {
          setPrimed(film);
          signalFilmReady(props.fruit);
        }} />
    </Canvas>
  );
}
