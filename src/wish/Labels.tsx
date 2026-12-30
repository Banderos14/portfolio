import { useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { BufferAttribute, CanvasTexture, DoubleSide, Euler, Group, MathUtils, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, Vector3, type BufferGeometry, type Texture } from 'three';
import type { FruitId } from '@/theme/fruits';
import type { FruitExport } from './FruitScene';
import { CAN_Y1, canRadius, canTurn, easeInOut, easeOut, FLOOR, LAND, MAX_LABELS, PEEL, peelAt, rnd, seg, sstep, STICK, stickAt, T_HIT, T_STUCK, X_C } from './film';
import { landAslant, onBoard, useBoards, wedgeUnder, type CutFruit } from './Wedges';

// The stickers the visitor put on the fruit. They break off with the wedges, peel away before those are blended, flutter over to
// the counter, wait there, and are stuck on the can one after another: the very same stickers, in the order they were put on.

const N = 10; // squares along each side of a sheet
const UP = new Vector3(0, 1, 0);

/** The paper: its print on one side, bare and matt on the other. */
function paper(map: Texture, order: number) {
  const m = new MeshStandardMaterial({ map, transparent: true, alphaTest: 0.35, roughness: 0.5, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -0.6 - order * 0.3, polygonOffsetUnits: -3 - order * 2 });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(0.86, 0.83, 0.76);');
  };
  m.customProgramCacheKey = () => 'sticker-paper';
  return m;
}

/** A sheet bent round an upright cylinder: `bend` is one over its radius, `lean` how the sheet is turned on it. */
export function bendSheet(g: PlaneGeometry, w: number, h: number, bend: number, lean = 0, flutter = 0, time = 0) {
  const pos = g.getAttribute('position') as BufferAttribute;
  const across = g.parameters.widthSegments;
  const down = g.parameters.heightSegments;
  const c = Math.cos(lean);
  const s = Math.sin(lean);
  for (let j = 0, i = 0; j <= down; j++)
    for (let k = 0; k <= across; k++, i++) {
      const u = (k / across - 0.5) * w;
      const v = (0.5 - j / down) * h;
      const a = u * c - v * s;
      const b = u * s + v * c;
      const wave = flutter ? flutter * (Math.sin(a * 9 + time * 13) * 0.5 + Math.sin(b * 7 - time * 9)) * 0.06 : 0;
      if (Math.abs(bend) < 1e-3) pos.setXYZ(i, a, b, wave);
      else pos.setXYZ(i, Math.sin(a * bend) / bend, b, (Math.cos(a * bend) - 1) / bend + wave);
    }
  pos.needsUpdate = true;
}

/** Where a sticker lies on the skin: its middle, how it is turned, and its size, read off its own piece of skin. */
function placeOf(g: BufferGeometry) {
  const pos = g.getAttribute('position');
  const uv = g.getAttribute('uv');
  const nor = g.getAttribute('normal');
  const n = pos.count;
  const mid = new Vector3();
  const normal = new Vector3();
  const p = new Vector3();
  let mu = 0;
  let mv = 0;
  for (let i = 0; i < n; i++) {
    mid.add(p.fromBufferAttribute(pos, i));
    normal.add(p.fromBufferAttribute(nor, i));
    mu += uv.getX(i);
    mv += uv.getY(i);
  }
  mid.divideScalar(n || 1);
  mu /= n || 1;
  mv /= n || 1;
  const up = new Vector3();
  let vv = 0;
  for (let i = 0; i < n; i++) {
    const v = uv.getY(i) - mv;
    up.addScaledVector(p.fromBufferAttribute(pos, i).sub(mid), v);
    vv += v * v;
  }
  up.divideScalar(vv || 1);
  const size = up.length() || 0.6;
  normal.normalize();
  up.addScaledVector(normal, -up.dot(normal)).normalize();
  const right = new Vector3().crossVectors(up, normal);
  const turn = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right, up, normal));
  mid.addScaledVector(right, (0.5 - mu) * size).addScaledVector(up, (0.5 - mv) * size);
  return { mid, turn, size };
}

/**
 * Where the stickers go on the can: anyhow, as a hand would slap them on, and differently on every can. The first three go over the paper label,
 * where they are seen at once, all the others on the back, from the shoulder to the foot. Only two things are looked after: that each lies as
 * far from the others as chance allows, so that none is buried, and that none hides the words on the label.
 */
const FRONT = 3;
const FRONT_BAND = { low: 1.5, high: CAN_Y1 - 0.4 }; // heights of their middles
const BACK_BAND = { low: 0.46, high: CAN_Y1 - 0.4 };
const FRONT_REACH = [0, 0.4, 0.72, 1.0]; // how far to each side of the middle, in radians, for so many of them
const BACK_REACH = 1.3;
const TRIES = 26;

interface Place {
  angle: number;
  y: number;
  lean: number;
  size: number;
}
const places = new WeakMap<FruitExport, Place[]>();
function placesOf(data: FruitExport): Place[] {
  const known = places.get(data);
  if (known) return known;
  const n = Math.min(MAX_LABELS, data.decals.length);
  const front = Math.min(n, FRONT);
  const all: Place[] = [];
  const between = (a: number, b: number) => a + Math.random() * (b - a);
  for (let k = 0; k < n; k++) {
    const onFront = k < front;
    const [band, reach] = onFront ? [FRONT_BAND, FRONT_REACH[front]] : [BACK_BAND, BACK_REACH];
    const others = all.slice(onFront ? 0 : front);
    let best: Place | null = null;
    let room = -1;
    for (let i = 0; i < TRIES; i++) {
      const spot = { angle: (onFront ? 0 : Math.PI) + between(-reach, reach), y: between(band.low, band.high), lean: 0, size: 0 };
      // on the can's skin, so an angle counts by its radius
      const near = Math.min(9, ...others.map((o) => Math.hypot((o.angle - spot.angle) * canRadius(spot.y), o.y - spot.y)));
      if (near > room) [best, room] = [spot, near];
    }
    // no two in a row lean the same way
    const way = all.length ? -Math.sign(all[all.length - 1].lean) : Math.random() < 0.5 ? -1 : 1;
    all.push({ ...(best as Place), lean: way * between(0.08, onFront ? 0.5 : 0.85), size: between(0.57, 0.66) });
  }
  places.set(data, all);
  return all;
}
/** Where it waits on the counter, beside the blender. */
const rest = (k: number) => new Vector3(10.7 + (k % 4) * 0.62 + (rnd(k, 71) - 0.5) * 0.16, FLOOR + 0.012 + k * 0.002, 1.05 + Math.floor(k / 4) * 0.55 + (rnd(k, 72) - 0.5) * 0.2);

const q1 = new Quaternion();
const q2 = new Quaternion();
const v1 = new Vector3();
const eu = new Euler();

export function Labels({ data, cut, tRef, fruit }: { fruit: FruitId; data: FruitExport; cut: CutFruit; tRef: MutableRefObject<number> }) {
  const boards = useBoards(fruit);
  const sheets = useRef<Array<Mesh | null>>([]);
  const riders = useRef<Array<Group | null>>([]);
  const labels = useMemo(
    () =>
      data.decals.slice(0, MAX_LABELS).map((d, k) => {
        // on the wedge it is still the piece of skin it was pressed onto
        const skin = d.geometry.clone().rotateY(cut.yaw);
        const place = placeOf(skin);
        const wedge = wedgeUnder(place.mid);
        const middle = cut.wedges[wedge].middle;
        skin.translate(-middle.x, -middle.y, -middle.z);
        place.mid.sub(middle);
        return { skin, place, wedge, sheet: new PlaneGeometry(1, 1, N, N), mat: paper(d.texture, k), order: d.order, off: new Vector3(), offTurn: new Quaternion() };
      }),
    [cut, data],
  );
  const n = labels.length;
  // A sheet of no size, there from the start: the film is got ready before a single sticker has been chosen, and the shader for their paper with it.
  const spare = useMemo(() => ({ geometry: new PlaneGeometry(0, 0), mat: paper(new CanvasTexture(document.createElement('canvas')), 0) }), []);

  useFrame(() => {
    const t = tRef.current;
    labels.forEach((l, k) => {
      const rider = riders.current[k];
      const sheet = sheets.current[k];
      if (!rider || !sheet) return;
      const t0 = peelAt(k, n);
      const t1 = stickAt(k, n);
      // riding on its wedge
      rider.visible = t >= T_HIT && t < t0;
      if (rider.visible) {
        onBoard(boards[l.wedge], t, rider.position, rider.quaternion);
        landAslant(data, cut, t, rider.position, rider.quaternion);
      }
      sheet.visible = t >= t0 && t < T_STUCK;
      if (!sheet.visible) return;
      const down = rest(k);
      const flat = q2.setFromEuler(eu.set(-Math.PI / 2, 0, (rnd(k, 73) - 0.5) * 1.6));
      if (t < t1) {
        // off the skin with a flick, up, over, and down in a slow swing, as paper falls
        onBoard(boards[l.wedge], t0, v1, q1);
        const u = seg(t, t0, t0 + PEEL);
        const go = easeInOut(u);
        const from = l.off.copy(l.place.mid).multiplyScalar(LAND).applyQuaternion(q1).add(v1);
        const air = Math.sin(Math.PI * u);
        const swing = Math.sin(u * 15 + k) * (1 - u) * air;
        sheet.position.set(
          MathUtils.lerp(from.x, down.x, go) + swing * 0.12,
          MathUtils.lerp(from.y, down.y, easeInOut(u)) + (2.0 + rnd(k, 74) * 0.7) * Math.pow(air, 0.8),
          MathUtils.lerp(from.z, down.z, easeOut(u)) + swing * 0.2 + 0.7 * air,
        );
        l.offTurn.copy(q1).multiply(l.place.turn);
        sheet.quaternion.copy(l.offTurn).slerp(flat, sstep(u));
        q1.setFromEuler(eu.set(swing * 0.9, air * 0.5, swing * 1.1));
        sheet.quaternion.multiply(q1);
        const size = MathUtils.lerp(l.place.size * LAND, 0.54, go);
        bendSheet(l.sheet, size, size, MathUtils.lerp(1.35, 0, easeOut(u)), 0, air, t);
        return;
      }
      // up from the counter and flat against the can, bending round it as it lands
      const to = placesOf(data)[k];
      const u = seg(t, t1, t1 + STICK);
      const go = u * u * (2.2 - 1.2 * u);
      const a = to.angle + canTurn(t);
      const r = canRadius(to.y) + 0.012;
      // it goes round the can, never through it: the short way to where it belongs
      const a0 = Math.atan2(down.x - X_C, down.z);
      const way = a0 + Math.atan2(Math.sin(a - a0), Math.cos(a - a0)) * go;
      const off = MathUtils.lerp(Math.hypot(down.x - X_C, down.z), r, go) + Math.sin(Math.PI * u) * 0.4;
      sheet.position.set(X_C + Math.sin(way) * off, MathUtils.lerp(down.y, FLOOR + to.y, easeOut(u)), Math.cos(way) * off);
      sheet.quaternion.copy(flat).slerp(q1.setFromAxisAngle(UP, way), easeOut(u));
      const size = MathUtils.lerp(0.54, to.size, go);
      bendSheet(l.sheet, size, size, MathUtils.lerp(0, 1 / canRadius(to.y), go), to.lean * go, 0.5 * Math.sin(Math.PI * u), t);
    });
  });

  return (
    <>
      <mesh geometry={spare.geometry} material={spare.mat} visible={false} />
      {labels.map((l, k) => (
        <group key={k}>
          <group
            ref={(el) => {
              riders.current[k] = el;
            }}
            scale={LAND}
            visible={false}
          >
            <mesh geometry={l.skin} material={l.mat} renderOrder={l.order} />
          </group>
          <mesh
            ref={(el) => {
              sheets.current[k] = el;
            }}
            geometry={l.sheet}
            material={l.mat}
            frustumCulled={false}
            renderOrder={6 + k}
            visible={false}
          />
        </group>
      ))}
    </>
  );
}


/** The stickers once they are on: part of the can, they turn with it. */
export function CanLabels({ data, tRef }: { data: FruitExport; tRef: MutableRefObject<number> }) {
  const all = useRef<Group>(null);
  const labels = useMemo(() => {
    const list = data.decals.slice(0, MAX_LABELS);
    return list.map((d, k) => {
      const at = placesOf(data)[k];
      const geometry = new PlaneGeometry(1, 1, N, N);
      const r = canRadius(at.y);
      bendSheet(geometry, at.size, at.size, 1 / r, at.lean);
      geometry.computeVertexNormals();
      return { geometry, mat: paper(d.texture, k), ...at, r: r + 0.009 + k * 0.0004 };
    });
  }, [data]);
  useFrame(() => {
    if (all.current) all.current.visible = tRef.current >= T_STUCK;
  });
  return (
    <group ref={all} visible={false}>
      {labels.map((l, k) => (
        <mesh key={k} geometry={l.geometry} material={l.mat} position={[Math.sin(l.angle) * l.r, l.y, Math.cos(l.angle) * l.r]} rotation={[0, l.angle, 0]} renderOrder={6 + k} />
      ))}
    </group>
  );
}
