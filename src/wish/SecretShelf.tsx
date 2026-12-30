import { useEffect, useMemo, useRef, useState, type MutableRefObject, type RefObject } from 'react';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Color, DoubleSide, Euler, Group, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial, Quaternion, RingGeometry, TorusGeometry, Vector2, Vector3, type Material, type Texture } from 'three';
import type { Held } from '@/components/screens';
import { asset } from '@/data/projects';
import { canvas, loadImage, tex } from './canvas';
import { lidShape, tabShape } from './canParts';
import { CAN_Y0, CAN_Y1, canRadius, easeInOut, FLOOR, rnd, seg, T_END, T_RACK, X_C } from './film';
import { crateParts } from './kit';
import { metalOf } from './metals';
import { recipes, type Recipe } from './recipes';
import { rack } from './sceneText';
import { stickerOf } from './stickerData';

// The rack beside the can: three secret recipes, of two, three and four stickers. A can still to be found shows, like a tool board, the
// outlines of the stickers it takes. Found, it turns round and is bronze, silver or gold, wearing the stickers themselves and its name, and only then
// does the plate count it.

const SMALL = 0.42; // against the real can
const APART = 0.77; // from one can to the next
const STAND = 0.17; // they stand on the packing, so that their labels show over the boards
const WOOL = 420; // curls of wood wool
/** Each has a look of its own while it is a secret: the colour of its tin, and of its trimmings. */
const LOOKS = [
  { top: '#2b4270', bottom: '#142038', trim: '#d9b25c' },
  { top: '#8a2f2c', bottom: '#451513', trim: '#e2b98a' },
  { top: '#2f6449', bottom: '#122e20', trim: '#d8bf72' },
];
const PAPER = '#eadbb8';
// A phone's picture ends right beside the can, so there the rack hangs behind it, over its lid, on two ropes from the ceiling.
// (to the left of its middle: the straw leans to the right and would hide the count on the plate)
const HUNG = { x: -0.62, y: 1.16, z: -3.9, size: 0.94 };
// an upright tablet's camera stands nearer, and the rack must still be whole in the picture
const PAD_SIZE = 0.76;
const ROPES = [-1.42, 1.42];

const spot = new Vector3();

/** Where the stickers sit on the front, for two, three and four of them: middle and size, round the middle of the label. */
const PLACES: Record<number, Array<[number, number, number]>> = {
  2: [[-126, 12, 244], [128, 12, 244]],
  3: [[-122, -88, 212], [122, -88, 212], [0, 100, 212]],
  4: [[-118, -96, 196], [118, -96, 196], [-118, 98, 196], [118, 98, 196]],
};

/** What a small can wears. The front of the can is the middle of the picture. */
async function skinOf(recipe: Recipe, found: boolean): Promise<Texture> {
  const W = 1536;
  const H = 831;
  // on a phone the can is a thumb's width: half as many points show all there is to see
  const fine = window.innerWidth < 700 ? 0.5 : 1;
  const metal = metalOf(recipe);
  const look = found ? { top: metal.top, bottom: metal.bottom, trim: metal.band } : LOOKS[(recipe.no - 1) % LOOKS.length];
  const [c, ctx] = canvas(W * fine, H * fine);
  ctx.scale(fine, fine);
  const mid = W / 2;
  const text = (words: string, x: number, y: number, size: number, room: number, colour: string) => {
    let s = size;
    do ctx.font = `800 ${s}px 'Archivo', Arial, sans-serif`;
    while (ctx.measureText(words).width > room && (s -= 2) > 10);
    ctx.fillStyle = colour;
    ctx.fillText(words, x, y);
  };
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, look.top);
  g.addColorStop(1, look.bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    ctx.fillStyle = found ? metal.rays[i % metal.rays.length] : 'rgba(255,255,255,0.1)';
    ctx.beginPath();
    ctx.moveTo(mid, H / 2);
    ctx.lineTo(mid + Math.cos(a) * W, H / 2 + Math.sin(a) * W);
    ctx.lineTo(mid + Math.cos(a + 0.09) * W, H / 2 + Math.sin(a + 0.09) * W);
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // the bands at the shoulder and the foot, with their rims
  for (const [y, h] of [[34, 76], [H - 118, 84]]) {
    ctx.fillStyle = look.trim;
    ctx.fillRect(0, y, W, h);
    ctx.fillRect(0, y - 12, W, 5);
    ctx.fillRect(0, y + h + 7, W, 5);
  }
  const onTrim = found ? metal.rim : look.bottom;
  for (let k = 0; k < 4; k++) text(rack.band(), mid + (k - 2) * (W / 4) + (k === 2 ? 0 : 0), 73, 40, 330, onTrim);
  text(found ? rack.name(recipe).toUpperCase() : rack.takes(recipe.mix.length), mid, H - 75, 56, 500, onTrim);
  // the paper in the middle
  const pw = 560;
  const ph = 460;
  const py = 408;
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.roundRect(mid - pw / 2, py - ph / 2, pw, ph, 46);
  ctx.fill();
  for (let k = 0; k < 1500; k++) {
    ctx.fillStyle = `rgba(${rnd(k, 61) > 0.5 ? '110,80,40' : '255,248,228'},${0.05 + rnd(k, 62) * 0.12})`;
    ctx.fillRect(mid - pw / 2 + 8 + rnd(k, 63) * (pw - 16), py - ph / 2 + 8 + rnd(k, 64) * (ph - 16), 1 + rnd(k, 65) * 3, 1 + rnd(k, 66) * 2);
  }
  ctx.strokeStyle = look.bottom;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(mid - pw / 2 + 14, py - ph / 2 + 14, pw - 28, ph - 28, 34);
  ctx.stroke();
  const places = PLACES[recipe.mix.length] ?? PLACES[4];
  const pics = await Promise.all(recipe.mix.map((id) => loadImage(stickerOf(id).print)));
  pics.forEach((im, i) => {
    if (!im) return;
    const [dx, dy, size] = places[i];
    const k = size / Math.max(im.width, im.height);
    const w = im.width * k;
    const h = im.height * k;
    ctx.save();
    ctx.translate(mid + dx, py + dy);
    ctx.rotate((rnd(i + recipe.no * 7, 3) - 0.5) * 0.3);
    if (found) ctx.drawImage(im, -w / 2, -h / 2, w, h);
    else {
      // still a secret: the sticker as a dim print in one ink, with a question over it
      const [ghost, to] = canvas(Math.ceil(w), Math.ceil(h));
      to.drawImage(im, 0, 0, w, h);
      to.globalCompositeOperation = 'saturation';
      to.fillStyle = '#808080';
      to.fillRect(0, 0, w, h);
      to.globalCompositeOperation = 'multiply';
      to.fillStyle = look.top;
      to.fillRect(0, 0, w, h);
      to.globalCompositeOperation = 'source-atop';
      to.fillStyle = look.top;
      to.globalAlpha = 0.45;
      to.fillRect(0, 0, w, h);
      to.globalCompositeOperation = 'destination-in';
      to.globalAlpha = 1;
      to.drawImage(im, 0, 0, w, h);
      ctx.drawImage(ghost, -w / 2, -h / 2);
      text('?', 0, size * 0.03, size * 0.6, 200, PAPER);
    }
    ctx.restore();
  });
  if (recipe.mix.length === 2) text('+', mid, py, 62, 80, look.bottom);
  // its number, on a seal at the corner of the paper
  ctx.fillStyle = look.trim;
  ctx.beginPath();
  for (let k = 0; k <= 36; k++) {
    const a = (k / 36) * Math.PI * 2;
    const r = k % 2 ? 52 : 60;
    ctx.lineTo(mid - pw / 2 + 26 + Math.cos(a) * r, py - ph / 2 + 24 + Math.sin(a) * r);
  }
  ctx.fill();
  text(String(recipe.no), mid - pw / 2 + 26, py - ph / 2 + 28, 66, 80, onTrim);
  // the back, seen past the edge: bars and small print
  for (const at of [210, W - 210]) {
    ctx.fillStyle = PAPER;
    ctx.fillRect(at - 96, 320, 192, 150);
    ctx.fillStyle = '#1b1613';
    for (let k = 0, x = at - 80; x < at + 78; k++) {
      const w = 2 + Math.floor(rnd(k + recipe.no * 31, 8) * 4) * 2;
      if (k % 2 === 0) ctx.fillRect(x, 334, Math.min(w, at + 80 - x), 104);
      x += w;
    }
    text(`0${recipe.no}44${recipe.mix.length}`, at, 455, 24, 180, '#1b1613');
  }
  const wear = await loadImage(asset('img/wear/scratches.webp'));
  if (wear) {
    ctx.globalAlpha = 0.75;
    ctx.drawImage(wear, recipe.no * 120, 0, 1100, 660, 0, 0, W, H);
  }
  return tex(c);
}

/** The engraved plate on the front. */
function plate(found: number): Texture {
  const [c, ctx] = canvas(1024, 160);
  const g = ctx.createLinearGradient(0, 0, 1024, 160);
  ['#b98b3e', '#f0d28a', '#c79a4b', '#eccb80', '#a87c34'].forEach((col, i) => g.addColorStop(i / 4, col));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 160);
  ctx.strokeStyle = 'rgba(60,34,8,0.75)';
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 16, 992, 128);
  ctx.fillStyle = '#3a2208';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const words = `${rack.title()}   ${found}/${recipes.length}`;
  let size = 76;
  do ctx.font = `800 ${(size -= 2)}px 'Archivo', Arial, sans-serif`;
  while (ctx.measureText(words).width > 900);
  ctx.fillText(words, 512, 84);
  for (const x of [38, 986])
    for (const y of [38, 122]) {
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  return tex(c);
}

/** Wood wool, as delicate things are packed in: thin curls lying every way, up to a height, and none where a can stands. */
function woolOf(): Matrix4[] {
  const out: Matrix4[] = [];
  const turn = new Euler();
  const q = new Quaternion();
  for (let k = 0; out.length < WOOL; k++) {
    const x = (rnd(k, 31) - 0.5) * 2.3;
    const z = (rnd(k, 32) - 0.5) * 0.44;
    if (recipes.some((_, i) => Math.hypot(x - (i - 1) * APART, z) < 0.23)) continue;
    const size = 0.06 + rnd(k, 33) * 0.08;
    q.setFromEuler(turn.set(Math.PI / 2 + (rnd(k, 34) - 0.5) * 1.1, (rnd(k, 35) - 0.5) * 1.1, rnd(k, 36) * 6.28));
    out.push(new Matrix4().compose(new Vector3(x, 0.09 + rnd(k, 37) * 0.27, z), q, new Vector3(size, size * (0.6 + rnd(k, 38) * 0.6), size)));
  }
  return out;
}

interface Props {
  tRef: MutableRefObject<number>;
  shelf: string[];
  gold: Recipe | null;
  shadow: Material;
  /** The can that is pointed at: it is lifted out a little and shows its other side, and its tag is laid beside it. */
  picked: string | null;
  onPick: (id: string | null) => void;
  tagRef: RefObject<HTMLElement>;
  /** On a phone or an upright tablet: it hangs over the counter and does not stand on it. */
  hung: Held | null;
}

export function SecretShelf({ tRef, shelf, gold, shadow, picked, onPick, tagRef, hung }: Props) {
  const crate = useLoader(GLTFLoader, asset('models/juice/crate.glb'));
  const planks = useMemo(() => crateParts(crate.scene), [crate]);
  const wool = useMemo(woolOf, []);
  const lifted = useRef<number[]>(recipes.map(() => 0));
  const cans = useRef<Array<Group | null>>([]);
  const darkOnes = useRef<Array<Group | null>>([]);
  const goldOnes = useRef<Array<Group | null>>([]);
  const before = useRef<Mesh>(null);
  const after = useRef<Mesh>(null);
  const [skins, setSkins] = useState<Array<{ dark: Texture; gold: Texture }>>([]);
  useEffect(() => {
    let live = true;
    Promise.all(recipes.map(async (r) => ({ dark: await skinOf(r, false), gold: await skinOf(r, true) }))).then((list) => live && setSkins(list));
    return () => {
      live = false;
    };
  }, []);
  // found in this very film: until its moment nothing in the rack gives it away
  const fresh = gold && !shelf.includes(gold.id) ? gold.id : null;
  const known = shelf.length;
  const plates = useMemo(() => [plate(known), plate(known + (fresh ? 1 : 0))], [known, fresh]);
  const parts = useMemo(() => {
    const pts: Vector2[] = [];
    for (let i = 0; i < 28; i++) {
      const y = CAN_Y0 + ((CAN_Y1 - CAN_Y0) * i) / 27;
      pts.push(new Vector2(canRadius(y), y));
    }
    return {
      body: new LatheGeometry(pts, 48),
      // the foot and the neck, bare metal
      ends: [
        new LatheGeometry([new Vector2(0.001, 0.04), new Vector2(0.46, 0.04), new Vector2(0.48, 0), new Vector2(0.618, 0.1), new Vector2(0.616, 0.115)], 48),
        new LatheGeometry([new Vector2(0.6, 2.195), new Vector2(0.56, 2.3), new Vector2(0.56, 2.4), new Vector2(0.52, 2.41)], 48),
      ],
      lid: lidShape(),
      tab: tabShape(),
      score: new RingGeometry(0.125, 0.14, 32),
      curl: new TorusGeometry(1, 0.045, 3, 18, 4.4),
      tin: new MeshStandardMaterial({ color: '#c9ced4', metalness: 0.85, roughness: 0.34, envMapIntensity: 1.5, side: DoubleSide }),
      tinTab: new MeshStandardMaterial({ color: '#f2f4f6', metalness: 0.9, roughness: 0.25, envMapIntensity: 1.8 }),
      metals: recipes.map((r) => ({
        lid: new MeshStandardMaterial({ color: metalOf(r).body, metalness: 0.85, roughness: 0.3, envMapIntensity: 1.4, side: DoubleSide }),
        tab: new MeshStandardMaterial({ color: metalOf(r).tab, metalness: 0.9, roughness: 0.22, envMapIntensity: 1.7 }),
      })),
    };
  }, []);
  // back on the counter and to the right, as far as the window goes: it is found by who looks round, and leaves the can to itself
  const aspect = useThree((s) => s.size.width / s.size.height);
  const x = X_C + Math.min(3.55, 2.9 * aspect - 1.2);
  useFrame(({ camera, size }, dt) => {
    const t = tRef.current;
    const u = seg(t, T_RACK, T_RACK + 0.75);
    recipes.forEach((r, i) => {
      const g = cans.current[i];
      if (!g) return;
      // it hops, turns twice, and comes down in its metal
      const mine = r.id === fresh ? u : 0;
      // pointed at, it comes up out of the crate and leans its face towards us
      const want = t >= T_END && picked === r.id ? 1 : 0;
      lifted.current[i] += (want - lifted.current[i]) * (1 - Math.exp(-dt * 9));
      const up = lifted.current[i];
      g.rotation.x = 0.16 * up;
      g.position.z = 0.1 * up;
      if (want && tagRef.current) {
        g.getWorldPosition(spot).setY(FLOOR + STAND + 0.34 + 2.4 * SMALL).project(camera);
        tagRef.current.style.translate = `${Math.round(Math.min(size.width - 131, (spot.x * 0.5 + 0.5) * size.width))}px ${Math.round((0.5 - spot.y * 0.5) * size.height)}px`;
      }
      g.position.y = STAND + 0.34 * up + 0.42 * Math.sin(Math.PI * Math.min(1, mine / 0.8)) + 0.05 * Math.abs(Math.sin((Math.max(0, mine - 0.8) / 0.2) * Math.PI));
      g.rotation.y = Math.PI * 4 * easeInOut(Math.min(1, mine / 0.85)) + 0.2 * up;
      const isGold = shelf.includes(r.id) || mine > 0.42;
      const d = darkOnes.current[i];
      const o = goldOnes.current[i];
      if (d) d.visible = !isGold;
      if (o) o.visible = isGold;
    });
    const counted = u > 0.7;
    if (before.current) before.current.visible = !counted;
    if (after.current) after.current.visible = counted;
  });
  const lidOn = (metal: Material, tab: Material) => (
    <>
      <mesh geometry={parts.ends[0]} material={metal} />
      <mesh geometry={parts.ends[1]} material={metal} />
      <group position={[0, 2.4, 0]}>
        <mesh geometry={parts.lid} material={metal} />
        <mesh geometry={parts.score} position={[0.27, -0.045, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.15, 0.9, 1]}>
          <meshStandardMaterial color="#4c5157" roughness={0.5} />
        </mesh>
        <mesh geometry={parts.tab} material={tab} position={[0, -0.022, 0]} rotation={[Math.PI / 2, 0, 0]} />
        <mesh material={metal} position={[0, -0.018, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.02, 18]} />
        </mesh>
      </group>
    </>
  );
  return (
    <group position={hung ? [X_C + HUNG.x, HUNG.y, HUNG.z] : [x, FLOOR, -2.9]} rotation={[0, hung ? 0 : -0.28, 0]} scale={hung === 'pad' ? PAD_SIZE : hung ? HUNG.size : 1}>
      {hung && (
        <>
          <mesh position={[0, -0.06, 0.02]}>
            <boxGeometry args={[3.1, 0.1, 1.05]} />
            <meshStandardMaterial color="#6b4a33" roughness={0.7} />
          </mesh>
          {ROPES.map((at) => (
            <mesh key={at} position={[at, 2.4, 0]}>
              <cylinderGeometry args={[0.022, 0.022, 5, 8]} />
              <meshStandardMaterial color="#b99c6b" roughness={0.95} />
            </mesh>
          ))}
        </>
      )}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.05, 0.004, 0.02]} scale={[3.3, 1.4, 1]} material={shadow} renderOrder={1}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      {/* the same kind of crate as the strawberries', only small */}
      {planks.map((m, n) => (
        <mesh key={n} geometry={m.geo} material={m.mat} rotation={[0, Math.PI / 2, 0]} scale={[1.16, 1.12, 2.62]} />
      ))}
      <instancedMesh
        ref={(m) => {
          if (!m) return;
          const c = new Color();
          wool.forEach((w, i) => {
            m.setMatrixAt(i, w);
            m.setColorAt(i, c.set('#e9cf9a').multiplyScalar(0.62 + rnd(i, 39) * 0.5));
          });
          m.instanceMatrix.needsUpdate = true;
        }}
        args={[parts.curl, undefined, WOOL]}
        frustumCulled={false}
      >
        <meshStandardMaterial roughness={0.85} envMapIntensity={0.5} />
      </instancedMesh>
      {plates.map((map, i) => (
        <mesh key={i} ref={i ? after : before} visible={!i} position={[0, 0.222, 0.425]}>
          <boxGeometry args={[1.36, 0.212, 0.014]} />
          <meshStandardMaterial map={map} metalness={0.55} roughness={0.34} />
        </mesh>
      ))}
      {recipes.map((r, i) => (
        <group
          key={r.id}
          position={[(i - 1) * APART, 0, 0]}
          {...(hung
            ? { onClick: () => tRef.current >= T_END && onPick(picked === r.id ? null : r.id) }
            : { onPointerOver: () => tRef.current >= T_END && onPick(r.id), onPointerOut: () => onPick(null) })}
        >
          <group
            ref={(el) => {
              cans.current[i] = el;
            }}
            scale={SMALL}
          >
            {/* the seam of a turned shape is in front: half a turn puts the picture there */}
            <group
              ref={(el) => {
                darkOnes.current[i] = el;
              }}
            >
              {skins[i] && (
                <mesh geometry={parts.body} rotation={[0, Math.PI, 0]}>
                  <meshPhysicalMaterial map={skins[i].dark} metalness={0.3} roughness={0.46} clearcoat={0.45} clearcoatRoughness={0.3} />
                </mesh>
              )}
              {lidOn(parts.tin, parts.tinTab)}
            </group>
            <group
              ref={(el) => {
                goldOnes.current[i] = el;
              }}
              visible={false}
            >
              {skins[i] && (
                <mesh geometry={parts.body} rotation={[0, Math.PI, 0]}>
                  <meshStandardMaterial map={skins[i].gold} emissiveMap={skins[i].gold} emissive="#ffffff" emissiveIntensity={0.12} metalness={0.7} roughness={0.32} envMapIntensity={1.3} />
                </mesh>
              )}
              {lidOn(parts.metals[i].lid, parts.metals[i].tab)}
            </group>
          </group>
        </group>
      ))}
    </group>
  );
}
