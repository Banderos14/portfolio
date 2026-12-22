import { Group, Mesh } from 'three';
import type { FruitId } from '@/theme/fruits';
import { asset } from '@/data/projects';

// Fruits are GLB scans in public/models, prepared in Blender (authors: public/credits.txt).

export const modelUrl = (id: FruitId) => asset(`models/${id}.glb`);

/** Clone a loaded glTF scene so each mount owns its transform, and mark what stickers may stick to. */
export function prepareFruit(scene: Group): Group {
  const g = new Group();
  const clone = scene.clone(true);
  // Models are normalised to 2.6 units across; the scene was tuned for about 2.
  clone.scale.setScalar(0.8);
  g.add(clone);

  clone.traverse((o) => {
    if (o instanceof Mesh) o.userData.fruitBody = true;
  });
  return g;
}

/** Base tilt so each fruit reads well on first sight. */
export const restRotation: Record<FruitId, [number, number, number]> = {
  orange: [0, 0.3, 0],
  watermelon: [-0.138, 0.1207, -0.0361],
  kiwi: [-2.2927, -1.4038, -2.1477],
};
