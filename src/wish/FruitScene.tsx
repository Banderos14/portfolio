import { Suspense, useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  BufferGeometry,
  Box3,
  Euler,
  Group,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  Texture,
  Vector2,
  Vector3,
} from 'three';
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js';
import type { FruitId } from '@/theme/fruits';
import { modelUrl, prepareFruit, restRotation } from './fruits/build';
import { makeShadowTexture } from './shadow';

/** The stickered fruit as it stands, so another scene can rebuild it (for the juicing sequence). */
export interface FruitExport {
  quaternion: Quaternion;
  /** How big the fruit stands on the page, so the juice film can start from exactly the same picture. */
  scale: number;
  decals: Array<{ geometry: BufferGeometry; texture: Texture; order: number }>;
}

/** What the page can ask the 3D scene to do. */
export interface SceneApi {
  /** Stick a texture where the screen point hits the fruit. False if the point misses. */
  attach: (clientX: number, clientY: number, texture: Texture) => boolean;
  reset: () => void;
  /** Copy of the fruit's turn and its stickers. */
  exportFruit: () => FruitExport | null;
  /** PNG data URL of the current frame, or null if unavailable. */
  snapshot: () => string | null;
}

interface Props {
  fruit: FruitId;
  apiRef: MutableRefObject<SceneApi | null>;
  /** false while the page is kept hidden: the scene stops drawing. */
  active?: boolean;
}

const Z = new Vector3(0, 0, 1);
const X_AXIS = new Vector3(1, 0, 0);
const Y_AXIS = new Vector3(0, 1, 0);
const footprint = new Box3();

/** Every fruit should feel as big as the orange: it is the reference for how much room stickers get. */
const FRUIT_SCALE: Record<FruitId, number> = {
  orange: 1.12,
  watermelon: 1.2,
  kiwi: 1.14,
};

/** How big a sticker lands, in scene units. */
const DECAL_SIZE: Record<FruitId, number> = { orange: 0.6, watermelon: 0.66, kiwi: 0.6 };

function Fruit({ fruit, apiRef }: Props) {
  const { gl, camera, scene, size, raycaster } = useThree();
  const floatRef = useRef<Group>(null);
  const spinRef = useRef<Group>(null);
  const shadowRef = useRef<Mesh>(null);
  const contactRef = useRef<Mesh>(null);
  const midRef = useRef<Mesh>(null);
  const gltf = useLoader(GLTFLoader, modelUrl(fruit));
  const model = useMemo(() => prepareFruit(gltf.scene), [gltf]);
  const shadowMat = useMemo(() => new MeshBasicMaterial({ map: makeShadowTexture(), transparent: true, depthWrite: false }), []);
  const contactMat = useMemo(() => new MeshBasicMaterial({ map: makeShadowTexture(), transparent: true, depthWrite: false }), []);
  const decals = useRef<Mesh[]>([]);
  const drag = useRef({ active: false, x: 0, y: 0, vx: 0, vy: 0, idle: 0 });
  // A slap on the fruit: the squash decays as t grows, pushed away from where the sticker landed.
  const impact = useRef({ t: 9, dx: 0, dy: 0 });
  // Fit the fruit to the smaller screen side so it clears the title and the button bar.
  const fit = Math.min(1, Math.max(0.5, Math.min(size.width / 1100, size.height / 1100)));
  const scale = fit * FRUIT_SCALE[fruit];

  // Where the fruit stands and how wide its shadow is, from the model's own bounds.
  const bottom = useMemo(() => new Box3().setFromObject(model).min.y, [model]);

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
    const down = (e: PointerEvent) => {
      d.active = true;
      d.x = e.clientX;
      d.y = e.clientY;
      d.vx = 0;
      d.vy = 0;
      d.idle = 0;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!d.active) return;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      d.x = e.clientX;
      d.y = e.clientY;
      d.vx = dx * 0.01;
      d.vy = dy * 0.01;
      rotate(d.vx, d.vy);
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

  useFrame((state, dt) => {
    // The fruit stays where it is: no bobbing. Only the shadow answers to the turning.
    void state;
    const im = impact.current;
    im.t += dt;
    // Damped wobble: a quick squash on impact that rings out in a few beats.
    const k = Math.exp(-im.t * 5.2) * Math.sin(im.t * 24);
    const g = floatRef.current;
    if (g) {
      g.position.set(0, 0, 0);
      g.rotation.set(im.dy * 0.16 * k, 0, -im.dx * 0.16 * k);
      g.scale.setScalar(scale * (1 - 0.06 * k));
    }
    // The light is straight overhead, so the shadow is the fruit's own footprint on the floor:
    // it follows the fruit as it turns, narrows and lightens as the fruit rises, and flinches on impact.
    const s = shadowRef.current;
    const body = spinRef.current;
    if (s && body) {
      footprint.setFromObject(body);
      const rise = 0;
      const fx = Math.max(0.5, footprint.max.x - footprint.min.x);
      const fz = Math.max(0.5, footprint.max.z - footprint.min.z);
      const cx = (footprint.max.x + footprint.min.x) / 2;
      const cz = (footprint.max.z + footprint.min.z) / 2;
      const grow = 1.18 - 0.1 * rise - 0.06 * k;
      // the light is almost overhead, a little in front, so the shadow falls slightly behind
      s.position.x = cx - 0.05;
      s.position.z = cz - 0.1;
      s.scale.set(fx * grow * 0.98, Math.max(0.5, fz * 0.8 * grow), 1);
      (s.material as MeshBasicMaterial).opacity = 0.55 - 0.12 * rise - 0.08 * Math.abs(k);
      // the shadow in three layers, like the real thing: a wide faint one, a mid-dark one, and a tight black core where it touches
      const mid = midRef.current;
      if (mid) {
        mid.position.x = cx - 0.02;
        mid.position.z = cz - 0.05;
        mid.scale.set(fx * 0.86, Math.max(0.4, fz * 0.62), 1);
        (mid.material as MeshBasicMaterial).opacity = 0.7 - 0.12 * Math.abs(k);
      }
      // A tight, dark core right under the fruit, where it nearly touches the floor.
      const c = contactRef.current;
      if (c) {
        c.position.x = cx;
        c.position.z = cz;
        c.scale.set(fx * 0.66, Math.max(0.3, fz * 0.5), 1);
        (c.material as MeshBasicMaterial).opacity = 1 - 0.3 * rise - 0.2 * Math.abs(k);
      }
    }

    const d = drag.current;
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
        const n = decals.current.length;
        const mat = new MeshStandardMaterial({
          map: texture,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -4 - n * 1.5,
          polygonOffsetUnits: -4 - n * 1.5,
          roughness: 0.5,
        });
        const decal = new Mesh(geo, mat);
        decal.renderOrder = 10 + n;
        spin.add(decal);
        decals.current.push(decal);
        impact.current = { t: 0, dx: ndc.x, dy: ndc.y };
        return true;
      },
      exportFruit: () => {
        const spin = spinRef.current;
        if (!spin) return null;
        return {
          quaternion: spin.quaternion.clone(),
          scale,
          decals: decals.current.map((m) => ({ geometry: new BufferGeometry().copy(m.geometry), texture: (m.material as MeshStandardMaterial).map as Texture, order: m.renderOrder })),
        };
      },
      reset: () => {
        clearDecals();
        spinRef.current?.rotation.set(...restRotation[fruit]);
        drag.current.vx = 0;
        drag.current.vy = 0;
        impact.current = { t: 0, dx: 0, dy: 0 };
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
  }, [apiRef, camera, fruit, gl, model, raycaster, scene, scale]);

  // The floor sits a little under the lowest point of the fruit.
  const floorY = bottom * scale - 0.03;

  return (
    <>
      <mesh ref={shadowRef} position={[0, floorY, 0]} rotation={[-Math.PI / 2, 0, 0]} material={shadowMat} renderOrder={-1}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      <mesh ref={midRef} position={[0, floorY + 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} material={shadowMat} renderOrder={-1}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      <mesh ref={contactRef} position={[0, floorY + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} material={contactMat} renderOrder={-1}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      <group ref={floatRef} scale={scale}>
        <group ref={spinRef}>
          <primitive object={model} />
        </group>
      </group>
    </>
  );
}

/** Fetch every fruit model ahead of time, so switching fruit does not wait for a download. */
export function preloadFruitModels(ids: FruitId[]) {
  ids.forEach((id) => useLoader.preload(GLTFLoader, modelUrl(id)));
}

export default function FruitScene({ fruit, apiRef, active = true }: Props) {
  return (
    <Canvas frameloop={active ? 'always' : 'demand'} camera={{ position: [0, 1.3, 5.2], fov: 35 }} dpr={[1, 1.5]} gl={{ alpha: true, antialias: true }} style={{ touchAction: 'none' }}>
      {/* Light falls from above: a strong key overhead, a cool sky fill and a faint warm bounce from the floor. */}
      <hemisphereLight args={['#ffffff', '#d9c9a8', 0.9]} />
      <directionalLight position={[0.5, 7, 2.5]} intensity={3.2} />
      <directionalLight position={[-4, 2, 4]} intensity={0.7} />
      <directionalLight position={[3.5, 3, -3]} intensity={0.9} />
      <Suspense fallback={null}>
        <Fruit key={fruit} fruit={fruit} apiRef={apiRef} />
      </Suspense>
    </Canvas>
  );
}
