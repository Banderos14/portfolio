import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Group, LatheGeometry, Mesh, MeshStandardMaterial, RingGeometry, Vector2, type Material, type Texture } from 'three';
import { asset } from '@/data/projects';
import { canvas, loadImage, tex } from './canvas';
import { lidShape, tabShape } from './canParts';
import { CAN_Y0, CAN_Y1, canRadius, easeInOut, FLOOR, rnd, seg, T_RACK, X_C } from './film';
import { recipes, type Recipe } from './recipes';
import { rack } from './sceneText';
import { stickerOf } from './stickerData';

// The rack beside the can: three secret recipes, of two, three and four stickers. A can still to be found shows, like a tool board, the
// outlines of the stickers it takes. Found, it turns round and is gold, wearing the stickers themselves and its name, and only then
// does the plate count it.

const SMALL = 0.42; // against the real can
/** Each has a look of its own while it is a secret: the colour of its tin, and of its trimmings. */
const LOOKS = [
  { top: '#2c417f', bottom: '#141f47', trim: '#f0b93a' },
  { top: '#8c2438', bottom: '#430f1c', trim: '#f3c6a0' },
  { top: '#1f6a4c', bottom: '#0b3324', trim: '#efd27a' },
];
const GOLDEN = { top: '#ffb92e', bottom: '#f28f0c', trim: '#7a4405' };
const PAPER = '#f3e6c8';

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
  const look = found ? GOLDEN : LOOKS[(recipe.no - 1) % LOOKS.length];
  const [c, ctx] = canvas(W, H);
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
  ctx.fillStyle = found ? 'rgba(255,250,215,0.38)' : 'rgba(255,255,255,0.1)';
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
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
  const onTrim = found ? '#ffe9ad' : look.bottom;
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
      // only its shape, as if cut out of the paper
      const shape = (colour: string, grow: number) => {
        const [s, to] = canvas(Math.ceil(w), Math.ceil(h));
        to.drawImage(im, 0, 0, w, h);
        to.globalCompositeOperation = 'source-in';
        to.fillStyle = colour;
        to.fillRect(0, 0, w, h);
        ctx.drawImage(s, -w / 2 - grow, -h / 2 - grow, w + grow * 2, h + grow * 2);
      };
      shape(look.bottom, 0);
      shape(look.top, -6);
      text('?', 0, 4, size * 0.42, 200, PAPER);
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

/** Oak, its grain along the board. */
function oakTexture(): Texture {
  const [c, ctx] = canvas(512, 256);
  ctx.fillStyle = '#b98654';
  ctx.fillRect(0, 0, 512, 256);
  for (let k = 0; k < 150; k++) {
    const y = rnd(k, 1) * 256;
    ctx.strokeStyle = rnd(k, 2) > 0.4 ? `rgba(84,48,20,${0.05 + rnd(k, 3) * 0.2})` : `rgba(255,220,165,${0.05 + rnd(k, 3) * 0.14})`;
    ctx.lineWidth = 0.6 + rnd(k, 4) * 2.6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + (rnd(k, 5) - 0.5) * 22, 340, y + (rnd(k, 6) - 0.5) * 22, 512, y + (rnd(k, 7) - 0.5) * 8);
    ctx.stroke();
  }
  return tex(c, true);
}

const box = (w: number, h: number, d: number) => new RoundedBoxGeometry(w, h, d, 3, 0.03);

export function SecretShelf({ tRef, shelf, gold, shadow }: { tRef: MutableRefObject<number>; shelf: string[]; gold: Recipe | null; shadow: Material }) {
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
  const plates = useMemo(() => [plate(shelf.length), plate(shelf.length + (fresh ? 1 : 0))], [shelf, fresh]);
  const wood = useMemo(oakTexture, []);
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
      floor: box(2.5, 0.1, 0.74),
      lip: box(2.5, 0.34, 0.07),
      back: box(2.5, 0.62, 0.07),
      side: box(0.07, 0.5, 0.74),
      collar: new LatheGeometry([new Vector2(0.272, 0), new Vector2(0.29, 0.014), new Vector2(0.31, 0.014), new Vector2(0.322, 0)], 40),
      tin: new MeshStandardMaterial({ color: '#c9ced4', metalness: 0.85, roughness: 0.34, envMapIntensity: 1.5 }),
      tinTab: new MeshStandardMaterial({ color: '#f2f4f6', metalness: 0.9, roughness: 0.25, envMapIntensity: 1.8 }),
      gold: new MeshStandardMaterial({ color: '#f2c045', metalness: 0.85, roughness: 0.3, envMapIntensity: 1.4 }),
      goldTab: new MeshStandardMaterial({ color: '#ffe09a', metalness: 0.9, roughness: 0.22, envMapIntensity: 1.7 }),
    };
  }, []);
  useFrame(() => {
    const t = tRef.current;
    const u = seg(t, T_RACK, T_RACK + 0.75);
    recipes.forEach((r, i) => {
      const g = cans.current[i];
      if (!g) return;
      // it hops, turns twice, and comes down gold
      const mine = r.id === fresh ? u : 0;
      g.position.y = 0.1 + 0.42 * Math.sin(Math.PI * Math.min(1, mine / 0.8)) + 0.05 * Math.abs(Math.sin((Math.max(0, mine - 0.8) / 0.2) * Math.PI));
      g.rotation.y = Math.PI * 4 * easeInOut(Math.min(1, mine / 0.85));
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
  const oak = <meshStandardMaterial map={wood} roughness={0.6} envMapIntensity={0.6} />;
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
    <group position={[X_C + 2.4, FLOOR, -1.45]} rotation={[0, -0.2, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.05, 0.004, 0.02]} scale={[3.3, 1.4, 1]} material={shadow} renderOrder={1}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      <mesh geometry={parts.floor} position={[0, 0.05, 0]}>
        {oak}
      </mesh>
      <mesh geometry={parts.back} position={[0, 0.31, -0.37]}>
        {oak}
      </mesh>
      <mesh geometry={parts.lip} position={[0, 0.17, 0.37]}>
        {oak}
      </mesh>
      {[-1.235, 1.235].map((x) => (
        <mesh key={x} geometry={parts.side} position={[x, 0.25, 0]}>
          {oak}
        </mesh>
      ))}
      {plates.map((map, i) => (
        <mesh key={i} ref={i ? after : before} visible={!i} position={[0, 0.175, 0.4085]}>
          <planeGeometry args={[1.5, 0.234]} />
          <meshStandardMaterial map={map} metalness={0.55} roughness={0.34} />
        </mesh>
      ))}
      {recipes.map((r, i) => (
        <group key={r.id} position={[(i - 1) * 0.76, 0, 0]}>
          <mesh geometry={parts.collar} position={[0, 0.1, 0]} material={parts.gold} />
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
                  <meshStandardMaterial map={skins[i].dark} metalness={0.22} roughness={0.42} />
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
              {lidOn(parts.gold, parts.goldTab)}
            </group>
          </group>
        </group>
      ))}
    </group>
  );
}
