import { useMemo } from 'react';
import { Mesh, MeshBasicMaterial, type BufferGeometry, type Material, type Object3D } from 'three';
import { canvas, tex } from './canvas';
import { makeShadowTexture } from './shadow';

// What several things in the film need: a copy of a model, and the two kinds of shadow.

export function cloneModel(scene: Object3D): Object3D {
  const copy = scene.clone(true);
  copy.traverse((o) => {
    if (o instanceof Mesh) o.material = Array.isArray(o.material) ? o.material.map((m: Material) => m.clone()) : (o.material as Material).clone();
  });
  return copy;
}

/** The parts of the wooden crate's model, each lying where it belongs. */
export function crateParts(scene: Object3D): Array<{ geo: BufferGeometry; mat: Material }> {
  const out: Array<{ geo: BufferGeometry; mat: Material }> = [];
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (o instanceof Mesh) out.push({ geo: (o.geometry as BufferGeometry).clone().applyMatrix4(o.matrixWorld), mat: o.material as Material });
  });
  return out;
}

/** The shadow right under something that stands: dark up to its edge, then gone within a hand's width. */
function footShadow() {
  const [c, ctx] = canvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(10,6,4,0.95)');
  g.addColorStop(0.56, 'rgba(10,6,4,0.9)');
  g.addColorStop(0.64, 'rgba(10,6,4,0.42)');
  g.addColorStop(0.78, 'rgba(10,6,4,0.14)');
  g.addColorStop(1, 'rgba(10,6,4,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return tex(c);
}
export function useFootShadow() {
  return useMemo(() => new MeshBasicMaterial({ map: footShadow(), transparent: true, depthWrite: false }), []);
}
export function useFlatShadow() {
  return useMemo(() => new MeshBasicMaterial({ map: makeShadowTexture(), transparent: true, depthWrite: false }), []);
}
