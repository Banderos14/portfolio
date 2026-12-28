import { ExtrudeGeometry, LatheGeometry, Path, Shape, Vector2, type BufferGeometry } from 'three';

// The shapes a can is made of, used by the large one and by the small ones in the rack.

/** The can's model comes shut, with its end sunk inside the rim. Take that end away, so there is a real opening to fill. */
export function openTop(source: BufferGeometry): BufferGeometry {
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
export const turned = (outline: Array<[number, number]>) => new LatheGeometry(outline.map(([x, y]) => new Vector2(x, y)), 96);

/**
 * One solid lid, heights from the top of the rim: a flat panel a little below it, a groove round the panel, a wall that fits the
 * opening, and a lip that closes over the rim. Nothing can be seen under it from any side.
 */
export const lidShape = () =>
  turned([[0, -0.05], [0.41, -0.05], [0.425, -0.056], [0.44, -0.078], [0.462, -0.082], [0.478, -0.07], [0.496, -0.015], [0.512, 0.008], [0.535, 0.014], [0.556, 0.006], [0.566, -0.012], [0.566, -0.04], [0.558, -0.052]]);

/** The pull tab: an oval with a finger hole, hinged on a rivet in the middle of the lid. */
export function tabShape() {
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
}
