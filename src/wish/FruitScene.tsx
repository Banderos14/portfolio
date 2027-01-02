import { Suspense, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  BufferGeometry,
  Euler,
  Group,
  Material,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Texture,
  Vector2,
  Vector3,
  type WebGLRenderer,
} from 'three';
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js';
import { fruits, type FruitId } from '@/theme/fruits';
import { modelUrl, prepareFruit, restRotation } from './fruits/build';
import { keepShaders, trustShaders } from './renderer';
import { signalOthersReady } from './filmReady';
import { wantsCalm } from '@/components/calm';
import { Guard } from '@/components/Guard';
import { quickLine, quietFor, rushed } from './quiet';
import { PAGE, sharpness } from './sharpness';
import { fadeShadow, isReleased } from './release';
import { FloorShadow } from './floorShadow';
import { loadAllStickerTextures } from './stickers';

/** The stickered fruit as it stands, so another scene can rebuild it (for the juicing sequence). */
export interface FruitExport {
  quaternion: Quaternion;
  /** How big the fruit stands on the page, so the juice film can start from exactly the same picture. */
  scale: number;
  decals: Array<{ geometry: BufferGeometry; texture: Texture; order: number }>;
}

/** What the page can ask the 3D scene to do. */
export interface SceneApi {
  /** The fruit that is there: for a moment after another one was chosen, still the old one. */
  fruit: FruitId;
  /** Stick a texture where the screen point hits the fruit. False if the point misses. */
  attach: (clientX: number, clientY: number, texture: Texture) => boolean;
  /** Peel off the n-th sticker, counted in the order they were put on. */
  detach: (n: number) => void;
  reset: () => void;
  /** The pointer is on the button that asks for the wish: the fruit rises on tiptoe, ready to go. */
  poise: (on: boolean) => void;
  /** Copy of the fruit's turn and its stickers. */
  exportFruit: () => FruitExport | null;
  /** PNG data URL of the current frame, or null if unavailable. */
  snapshot: () => string | null;
}

interface Props {
  fruit: FruitId;
  apiRef: MutableRefObject<SceneApi | null>;
  /** A sticker on the fruit was tapped. */
  onSticker: (n: number) => void;
  /** false while the page is kept hidden: the scene stops drawing. */
  active?: boolean;
}

const Z = new Vector3(0, 0, 1);
const X_AXIS = new Vector3(1, 0, 0);
const Y_AXIS = new Vector3(0, 1, 0);

/** Every fruit should feel as big as the orange: it is the reference for how much room stickers get. */
const FRUIT_SCALE: Record<FruitId, number> = {
  orange: 1.12,
  watermelon: 1.2,
  kiwi: 1.14,
};

/** How big a sticker lands, in scene units. */
const DECAL_SIZE: Record<FruitId, number> = { orange: 0.6, watermelon: 0.66, kiwi: 0.6 };

/** The n-th sticker lies over the ones before it. */
const stickerMaterial = (map: Texture, n: number) =>
  new MeshStandardMaterial({
    map,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4 - n * 1.5,
    polygonOffsetUnits: -4 - n * 1.5,
    roughness: 0.5,
  });

// A phone draws the page's fruit only while something on it moves: a fruit at rest costs it nothing, and everything else is lighter for it.
const PHONE = window.matchMedia('(hover: none)').matches;

const rest = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

/** Sends pictures to the graphics card one at a time, with a breath between them, so that no frame has to carry several. */
async function upload(gl: WebGLRenderer, list: Texture[], live: () => boolean) {
  for (const texture of list) {
    // (nor while somebody carries a sticker)
    while (live() && !quietFor(500)) await rest(150);
    if (!live()) return;
    gl.initTexture(texture);
    await rest(rushed() ? 16 : 60);
  }
}

/** Every sticker, right after the page opens: none is uploaded as it lands. */
function StickersReady() {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    let live = true;
    loadAllStickerTextures()
      .then((all) => upload(gl, Object.values(all), () => live))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [gl]);
  return null;
}

// Each fruit is made ready to stand on the floor once and kept, with its shadow, so going back and forth between them is free.
const stands = new WeakMap<Group, { model: Group; shadow: FloorShadow }>();
function standing(scene: Group, fruit: FruitId) {
  let s = stands.get(scene);
  if (!s) {
    const model = prepareFruit(scene);
    s = { model, shadow: new FloorShadow(model, fruit) };
    stands.set(scene, s);
  }
  return s;
}

/** A fruit that is not on screen, its skin already on the graphics card for when it is chosen. */
function FruitReady({ id, onDrawn }: { id: FruitId; onDrawn: (id: FruitId) => void }) {
  const { gl, camera, scene: stage, invalidate } = useThree();
  const due = useRef(false);
  const { scene } = useLoader(GLTFLoader, modelUrl(id));
  useEffect(() => {
    let live = true;
    const skins = new Set<Texture>();
    scene.traverse((o) => {
      if (o instanceof Mesh) Object.values(o.material as Material).forEach((v) => v instanceof Texture && skins.add(v));
    });
    void (async () => {
      await upload(gl, [...skins], () => live);
      if (!live) return;
      const { model, shadow } = standing(scene, id);
      while (live && !quietFor(400)) await rest(200);
      // not the one on screen: that one is ready, and is not to be touched
      if (!live) return;
      if (model.parent) return onDrawn(id);
      await gl.compileAsync(model, camera, stage);
      await gl.compileAsync(shadow.floor, camera, stage);
      due.current = live;
      invalidate();
    })().catch(() => undefined);
    return () => {
      live = false;
    };
  }, [gl, scene, camera, stage, invalidate, id, onDrawn]);
  // Then it is drawn once, into a single pixel, just before a frame that covers it up: only a real drawing has everything built.
  useFrame(() => {
    if (!due.current) return;
    if (!quietFor(400)) return void window.setTimeout(invalidate, 200);
    due.current = false;
    const { model, shadow } = standing(scene, id);
    if (model.parent) return onDrawn(id);
    const body = new Group();
    body.add(model);
    shadow.update(gl, body, 1, 0);
    stage.add(body, shadow.floor);
    gl.setScissorTest(true);
    gl.setScissor(0, 0, 1, 1);
    gl.render(stage, camera);
    gl.setScissorTest(false);
    stage.remove(body, shadow.floor);
    body.remove(model);
    keepShaders(gl);
    onDrawn(id);
  });
  return null;
}

/** Whether a point of a sticker is paper, and not the see-through corner round it. */
const seen = new WeakMap<Texture, CanvasRenderingContext2D | null>();
function isPaper(texture: Texture, u: number, v: number) {
  if (!seen.has(texture)) {
    // a small copy to read from, kept where reading is quick
    const small = document.createElement('canvas');
    small.width = small.height = 64;
    const copy = small.getContext('2d', { willReadFrequently: true });
    copy?.drawImage(texture.image as HTMLCanvasElement, 0, 0, 64, 64);
    seen.set(texture, copy);
  }
  const ctx = seen.get(texture);
  if (!ctx) return true;
  return ctx.getImageData(Math.floor(u * (ctx.canvas.width - 1)), Math.floor((1 - v) * (ctx.canvas.height - 1)), 1, 1).data[3] > 40;
}

function Fruit({ fruit, apiRef, onSticker }: Props) {
  const { gl, camera, scene, size, raycaster, invalidate } = useThree();
  const floatRef = useRef<Group>(null);
  const spinRef = useRef<Group>(null);
  const gltf = useLoader(GLTFLoader, modelUrl(fruit));
  const { model, shadow } = standing(gltf.scene, fruit);
  const decals = useRef<Mesh[]>([]);
  // a sticker of no size, there from the start: the shader for stickers is built with the page and not as the first one lands
  const firstSticker = useMemo(() => new Mesh(new PlaneGeometry(0, 0), stickerMaterial(new Texture(document.createElement('canvas')), 0)), []);
  const drag = useRef({ active: false, x: 0, y: 0, vx: 0, vy: 0, idle: 0, moved: 0 });
  // stickers that are just coming off
  const leaving = useRef<Array<{ mesh: Mesh; t: number }>>([]);
  const tapped = useRef(onSticker);
  tapped.current = onSticker;
  // A slap on the fruit: the squash decays as t grows, pushed away from where the sticker landed.
  const impact = useRef({ t: 9, dx: 0, dy: 0 });
  // How far it has risen (0..1): an unhurried spring with no overshoot, so it neither jumps up nor drops back.
  const poise = useRef({ to: 0, x: 0, v: 0 });
  // Fit the fruit to the smaller screen side so it clears the title and the button bar.
  const fit = Math.min(1, Math.max(0.5, Math.min(size.width / 1100, size.height / 1100)));
  const scale = fit * FRUIT_SCALE[fruit];

  const scaleRef = useRef(scale);
  scaleRef.current = scale;

  const rotate = (ax: number, ay: number) => {
    const spin = spinRef.current;
    if (!spin) return;
    spin.quaternion.premultiply(new Quaternion().setFromAxisAngle(Y_AXIS, ax));
    spin.quaternion.premultiply(new Quaternion().setFromAxisAngle(X_AXIS, ay));
  };

  // Start each fruit from its own resting turn.
  useEffect(() => {
    spinRef.current?.rotation.set(...restRotation[fruit]);
  }, [fruit]);

  // Drag to turn the fruit in any direction, with a little inertia.
  useEffect(() => {
    const el = gl.domElement;
    const d = drag.current;
    /** The sticker under a point of the screen: the uppermost one there, on the side that faces us. */
    const stickerAt = (e: PointerEvent) => {
      const box = el.getBoundingClientRect();
      raycaster.setFromCamera(new Vector2(((e.clientX - box.left) / box.width) * 2 - 1, -((e.clientY - box.top) / box.height) * 2 + 1), camera);
      const hits = raycaster.intersectObjects(decals.current, false).filter((h) => h.uv && isPaper((h.object as Mesh<BufferGeometry, MeshStandardMaterial>).material.map as Texture, h.uv.x, h.uv.y));
      if (!hits.length) return -1;
      const near = hits[0].distance;
      const top = hits.filter((h) => h.distance < near + 0.25).sort((a, b) => b.object.renderOrder - a.object.renderOrder)[0];
      return decals.current.indexOf(top.object as Mesh);
    };
    const down = (e: PointerEvent) => {
      d.active = true;
      d.moved = 0;
      d.x = e.clientX;
      d.y = e.clientY;
      d.vx = 0;
      d.vy = 0;
      d.idle = 0;
      invalidate();
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!d.active) {
        // a sticker on the fruit can be pressed
        el.dataset.cursor = decals.current.length && stickerAt(e) >= 0 ? 'hover' : 'dot';
        return;
      }
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      d.moved += Math.abs(dx) + Math.abs(dy);
      d.x = e.clientX;
      d.y = e.clientY;
      d.vx = dx * 0.01;
      d.vy = dy * 0.01;
      rotate(d.vx, d.vy);
      invalidate();
    };
    const up = (e: PointerEvent) => {
      // a tap that turned nothing is meant for what lies under it
      if (d.active && d.moved < 6 && e.type === 'pointerup') {
        const n = stickerAt(e);
        if (n >= 0) tapped.current(n);
      }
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
  }, [gl, camera, raycaster, invalidate]);

  useFrame((_, dt) => {
    const im = impact.current;
    im.t += dt;
    // Damped wobble: a quick squash on impact that rings out in a few beats.
    const k = Math.exp(-im.t * 5.2) * Math.sin(im.t * 24);
    const g = floatRef.current;
    if (g) {
      const p = poise.current;
      const step = Math.min(dt, 0.032);
      if (isReleased()) {
        // let go: back to its plain pose well before the film takes over, so the two pictures are the same
        p.x *= Math.exp(-step * 17);
        p.v = 0;
      } else {
        p.v += ((p.to - p.x) * 42 - p.v * 13) * step;
        p.x += p.v * step;
      }
      g.position.set(0, 0.09 * scale * p.x, 0);
      g.rotation.set(im.dy * 0.16 * k, 0, -im.dx * 0.16 * k);
      const size1 = scale * (1 - 0.06 * k);
      g.scale.set(size1 * (1 - 0.006 * p.x), size1 * (1 + 0.012 * p.x), size1 * (1 - 0.006 * p.x));
    }
    // a sticker peeled off lifts from the skin, grows a little and is gone
    leaving.current = leaving.current.filter((l) => {
      l.t += dt / 0.28;
      const mat = l.mesh.material as MeshStandardMaterial;
      mat.opacity = Math.max(0, 1 - l.t * l.t);
      l.mesh.scale.setScalar(1 + 0.16 * l.t);
      if (l.t < 1) return true;
      l.mesh.removeFromParent();
      l.mesh.geometry.dispose();
      mat.dispose();
      return false;
    });
    // the shadow follows every turn and every knock
    if (spinRef.current) shadow.update(gl, spinRef.current, scale, fadeShadow() * (1 - 0.3 * Math.max(0, poise.current.x)));

    const d = drag.current;
    const { x, v, to } = poise.current;
    // something still moves, or the shadow is not finished: another picture (this counts only where pictures are not drawn all the time)
    if (im.t < 1.4 || Math.abs(to - x) + Math.abs(v) > 0.002 || isReleased() || leaving.current.length || !shadow.settled || Math.abs(d.vx) + Math.abs(d.vy) > 0.0006) invalidate();
    if (d.active) return;
    if (Math.abs(d.vx) + Math.abs(d.vy) > 0.0006) {
      rotate(d.vx, d.vy);
      d.vx *= 0.94;
      d.vy *= 0.94;
      d.idle = 0;
    }
  });

  useEffect(() => {
    const clearDecals = () => {
      const spin = spinRef.current;
      decals.current.forEach((m) => {
        spin?.remove(m);
        m.geometry.dispose();
        (m.material as Material).dispose();
      });
      decals.current = [];
    };

    // while developing, `window.__pose()` reads the fruit's current turn, so a start pose can be set by hand and copied exactly
    if (import.meta.env.DEV) {
      (window as unknown as { __pose?: () => unknown }).__pose = () => {
        const sp = spinRef.current;
        if (!sp) return null;
        const e = new Euler().setFromQuaternion(sp.quaternion, 'XYZ');
        return { fruit, euler: [e.x, e.y, e.z], quaternion: sp.quaternion.toArray() };
      };
    }
    apiRef.current = {
      fruit,
      attach: (clientX, clientY, texture) => {
        const spin = spinRef.current;
        if (!spin) return false;
        const rect = gl.domElement.getBoundingClientRect();
        const ndc = new Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
        scene.updateMatrixWorld(true);
        raycaster.setFromCamera(ndc, camera);
        const hit = raycaster.intersectObject(model, true).find((h) => h.object.userData.fruitBody && h.face);
        if (!hit || !hit.face) return false;

        const mesh = hit.object as Mesh;
        const normal = hit.face.normal.clone().transformDirection(mesh.matrixWorld);
        const q = new Quaternion().setFromUnitVectors(Z, normal);
        q.multiply(new Quaternion().setFromAxisAngle(Z, (Math.random() - 0.5) * 0.6));
        const geo = new DecalGeometry(mesh, hit.point, new Euler().setFromQuaternion(q), new Vector3(DECAL_SIZE[fruit], DECAL_SIZE[fruit], DECAL_SIZE[fruit]));
        // DecalGeometry is built in world space; store it in the spinning group's space so it turns with the fruit.
        geo.applyMatrix4(new Matrix4().copy(spin.matrixWorld).invert());
        // Every sticker lands on top of the ones already there, like a real one pressed onto a stack.
        const n = decals.current.length ? Math.max(...decals.current.map((m) => m.renderOrder)) - 9 : 0;
        const decal = new Mesh(geo, stickerMaterial(texture, n));
        decal.renderOrder = 10 + n;
        spin.add(decal);
        decals.current.push(decal);
        impact.current = { t: 0, dx: ndc.x, dy: ndc.y };
        invalidate();
        return true;
      },
      detach: (n) => {
        const [mesh] = decals.current.splice(n, 1);
        if (!mesh) return;
        leaving.current.push({ mesh, t: 0 });
        impact.current = { t: 0, dx: 0, dy: -0.4 };
        invalidate();
      },
      poise: (on) => {
        poise.current.to = on ? 1 : 0;
        invalidate();
      },
      exportFruit: () => {
        const spin = spinRef.current;
        if (!spin) return null;
        invalidate();
        return {
          quaternion: spin.quaternion.clone(),
          scale: scaleRef.current,
          decals: decals.current.map((m) => ({ geometry: new BufferGeometry().copy(m.geometry), texture: (m.material as MeshStandardMaterial).map as Texture, order: m.renderOrder })),
        };
      },
      reset: () => {
        clearDecals();
        spinRef.current?.rotation.set(...restRotation[fruit]);
        drag.current.vx = 0;
        drag.current.vy = 0;
        impact.current = { t: 0, dx: 0, dy: 0 };
        invalidate();
      },
      snapshot: () => {
        gl.render(scene, camera);
        return gl.domElement.toDataURL('image/png');
      },
    };
    return () => {
      clearDecals();
      apiRef.current = null;
    };
  }, [apiRef, camera, fruit, gl, model, raycaster, scene, invalidate]);

  return (
    <>
      <primitive object={shadow.floor} />
      <group ref={floatRef} scale={scale}>
        <group ref={spinRef}>
          <primitive object={model} />
          <primitive object={firstSticker} />
        </group>
      </group>
    </>
  );
}

/** Fetch every fruit model ahead of time, so switching fruit does not wait for a download. */
export function preloadFruitModels(ids: FruitId[]) {
  ids.forEach((id) => useLoader.preload(GLTFLoader, modelUrl(id)));
}

/** A fruit that did not come in is remembered as broken: forgotten, it is fetched again with the next try. */
export const forgetFruitModel = (id: FruitId) => useLoader.clear(GLTFLoader, modelUrl(id));

export default function FruitScene({ fruit, apiRef, onSticker, active = true }: Props) {
  const [dpr, setDpr] = useState(() => sharpness(window.innerWidth, window.innerHeight, PAGE));
  useEffect(() => {
    const fit = () => setDpr(sharpness(window.innerWidth, window.innerHeight, PAGE));
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  // the other two fruits come once the page has been opened and has settled: behind the loading bar they would only stand in the way
  // (on a phone they stand there too, on a good line: see othersReady)
  const [settled, setSettled] = useState(PHONE && quickLine());
  const left = useRef(new Set<FruitId>(fruits.map((f) => f.id)));
  const drawn = useRef((id: FruitId) => {
    left.current.delete(id);
    if (!left.current.size) signalOthersReady();
  });
  useEffect(() => {
    if (!settled) signalOthersReady();
  }, [settled]);
  useEffect(() => {
    if (!active) return;
    const id = window.setTimeout(() => setSettled(true), 2500);
    return () => window.clearTimeout(id);
  }, [active]);
  // Another fruit is not cut in: the one on the floor draws back into the light, the new one comes forward out of it.
  const [shown, setShown] = useState(fruit);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (!active || wantsCalm()) {
      setShown(fruit);
      return;
    }
    // chosen again halfway, it goes on from what is on the screen
    const { opacity, scale } = getComputedStyle(el);
    const running = el.getAnimations();
    const comeBack = (from: Keyframe) => el.animate([from, { opacity: 1, scale: 1 }], { duration: PHONE ? 420 : 620, easing: 'cubic-bezier(0.2, 0.6, 0.2, 1)' });
    if (shown === fruit) {
      if (running.length) comeBack({ opacity, scale });
      running.forEach((a) => a.cancel());
      return;
    }
    const away = el.animate([{ opacity, scale }, { opacity: 0, scale: 0.94 }], { duration: PHONE ? 180 : 280, easing: 'cubic-bezier(0.45, 0, 0.7, 0.6)', fill: 'forwards' });
    running.forEach((a) => a.cancel());
    away.onfinish = () => {
      setShown(fruit);
      // a frame or two for the new fruit to be drawn before it is seen
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (away.playState !== 'finished') return;
          comeBack({ opacity: 0, scale: 0.94 });
          away.cancel();
        }),
      );
    };
    return () => {
      away.onfinish = null;
    };
    // the fade belongs to the choice, not to what happens to be shown
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fruit, active]);
  return (
    <div ref={box} style={{ width: '100%', height: '100%' }}>
    <Canvas frameloop={active && !PHONE ? 'always' : 'demand'} camera={{ position: [0, 1.3, 5.2], fov: 35 }} dpr={dpr} gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }} onCreated={trustShaders} style={{ touchAction: 'none' }}>
      {/* Light falls from above: a strong key overhead, a cool sky fill and a faint warm bounce from the floor. */}
      <hemisphereLight args={['#ffffff', '#d9c9a8', 0.9]} />
      <directionalLight position={[0.5, 7, 2.5]} intensity={3.2} />
      <directionalLight position={[-4, 2, 4]} intensity={0.7} />
      <directionalLight position={[3.5, 3, -3]} intensity={0.9} />
      <Suspense fallback={null}>
        <Fruit key={shown} fruit={shown} apiRef={apiRef} onSticker={onSticker} />
      </Suspense>
      <StickersReady />
      {settled &&
        fruits.map(({ id }) => (
          // (one that did not come in takes nothing away from the fruit on screen)
          <Guard key={id}>
            <Suspense fallback={null}>
              <FruitReady id={id} onDrawn={drawn.current} />
            </Suspense>
          </Guard>
        ))}
    </Canvas>
    </div>
  );
}
