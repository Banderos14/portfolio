import { useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Color, DoubleSide, Group, LatheGeometry, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, RingGeometry, Vector2, Vector3, type BufferGeometry, type Texture } from 'three';
import { asset } from '@/data/projects';
import { lidShape, openTop, tabShape, turned } from './canParts';
import { PAPER, type Print } from './canPrint';
import { CAN_BORE, CAN_Y0, CAN_Y1, canLevel, canRadius, canTurn, easeInOut, easeOut, FLOOR, seg, T_CAN_IN, T_DRESS, T_END, T_GOLD, T_LABEL, T_POUR0, T_POUR1, T_SEAL, T_STRAW, X_C } from './film';
import type { FruitExport } from './FruitScene';
import { cloneModel, useFootShadow } from './kit';
import { bendSheet, CanLabels } from './Labels';

// The can. It comes in as bare tin, gets a sleeve in the colour of the fruit, then the paper label with the recipe, then the
// visitor's stickers; it is filled and shut, and gets its straw. If the stickers are a secret recipe, only now does it show: the can
// turns round once and is gold all over.

export interface Drag {
  active: boolean;
  x: number;
  pending: number;
  v: number;
  idle: number;
}

/** The straw's model comes with flat facets: its corners are joined, and it is lit as the round thing it is. */
function rounded(g: BufferGeometry) {
  const bare = g.clone();
  bare.deleteAttribute('normal');
  const joined = mergeVertices(bare, 1e-4);
  joined.computeVertexNormals();
  return joined;
}

/** Each metal part, as aluminium and as gold. */
const TIN = {
  body: [new Color('#d7dbe0'), new Color('#f2c045')],
  lid: [new Color('#c3c8cd'), new Color('#eebf55')],
  tab: [new Color('#f4f6f8'), new Color('#ffe09a')],
  bore: [new Color('#8d9298'), new Color('#b98a2c')],
};
const WHITE = new Color('#ffffff');
const STRAW_GOLD = new Color('#f2a51e');
/** The paper label's size on the can and the height of its middle: the sleeve's print, measured round the can. */
const ROUND = Math.PI * 2 * (canRadius(1) + 0.011);
const PAPER_W = ((PAPER.w + PAPER.margin * 2) / PAPER.W) * ROUND;
const PAPER_H = ((PAPER.h + PAPER.margin * 2) / PAPER.H) * (CAN_Y1 - CAN_Y0);
const PAPER_Y = CAN_Y0 + (1 - PAPER.middle / PAPER.H) * (CAN_Y1 - CAN_Y0);

/** How far up the can the gold has come, from 0 at its foot to 1 at its shoulder. */
const golden = { uGold: { value: -0.1 } };
/** A print that has a golden one under it. `from` and `to`: which part of the can's height it covers. */
function goldable(m: MeshStandardMaterial, under: Texture, from: number, to: number, shine: number) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, golden, { uUnder: { value: under }, uSpan: { value: new Vector2(from, to) }, uShine: { value: shine } });
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGold;\nuniform sampler2D uUnder;\nuniform vec2 uSpan;\nuniform float uShine;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float high = mix(uSpan.x, uSpan.y, vMapUv.y) + 0.012 * sin(vMapUv.x * 50.0);
        float isGold = 1.0 - smoothstep(uGold - 0.012, uGold + 0.012, high);
        diffuseColor = mix(diffuseColor, texture2D(uUnder, vMapUv), isGold);
        if (!gl_FrontFacing) diffuseColor.rgb = vec3(0.62, 0.61, 0.58);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, uShine, isGold);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.26 + 0.5 * step(uShine, 0.3), isGold);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n// upright, it would only mirror the dark room: it is given the tall lights of a studio, as gold foil is photographed\nfloat side = normalize(normal).x;\nfloat foil = 0.1 + 0.5 * exp(-pow((side + 0.42) / 0.2, 2.0)) + 0.26 * exp(-pow((side - 0.5) / 0.13, 2.0));\ntotalEmissiveRadiance += mix(diffuseColor.rgb, vec3(1.0, 0.8, 0.42), foil * 0.5) * foil * isGold * step(0.3, uShine);\ntotalEmissiveRadiance += vec3(1.0, 0.82, 0.42) * 1.6 * exp(-pow((high - uGold) / 0.035, 2.0));');
  };
  m.customProgramCacheKey = () => 'goldable';
  return m;
}

export function Can({ tRef, data, print, dragRef, accent }: { tRef: MutableRefObject<number>; data: FruitExport; print: { plain: Print; golden: Print | null }; dragRef: MutableRefObject<Drag>; accent: string }) {
  const gold = !!print.golden;
  const sleeve = useRef<Mesh>(null);
  const paper = useRef<Mesh>(null);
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
  const shadowMat = useFootShadow();
  const juice = useMemo(() => new Color(accent), [accent]);
  const strawGltf = useLoader(GLTFLoader, asset('models/juice/straw.glb'));
  const strawModel = useMemo(() => {
    const m = cloneModel(strawGltf.scene);
    m.traverse((o) => {
      if (o instanceof Mesh) {
        const mat = o.material as MeshStandardMaterial;
        o.geometry = rounded(o.geometry);
        mat.roughness = 0.32;
        mat.envMapIntensity = 1.2;
      }
    });
    // its foot on the axis, so that it goes where it is put: into the opening of the lid
    const foot = new Vector3();
    let n = 0;
    const p = new Vector3();
    m.updateMatrixWorld(true);
    m.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const pos = o.geometry.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        if (p.y < 0.05) {
          foot.add(p);
          n += 1;
        }
      }
    });
    if (n) m.position.sub(foot.divideScalar(n).setY(0));
    return m;
  }, [strawGltf]);
  const strawInk = useMemo(() => {
    const list: MeshStandardMaterial[] = [];
    strawModel.traverse((o) => o instanceof Mesh && list.push(o.material as MeshStandardMaterial));
    return list;
  }, [strawModel]);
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
  const lidGeo = useMemo(lidShape, []);
  const tabGeo = useMemo(tabShape, []);
  const scoreGeo = useMemo(() => new RingGeometry(0.125, 0.14, 40), []);
  // the bare metal of the can, its lid and its tab: aluminium, until the can turns out to be golden
  const metal = useMemo(
    () => ({
      body: new MeshStandardMaterial({ metalness: 0.92, roughness: 0.26 }),
      lid: new MeshStandardMaterial({ metalness: 0.95, roughness: 0.3, envMapIntensity: 1.2, side: DoubleSide }),
      tab: new MeshStandardMaterial({ metalness: 1, roughness: 0.2, envMapIntensity: 1.7 }),
      bore: new MeshStandardMaterial({ metalness: 0.7, roughness: 0.45, side: DoubleSide }),
    }),
    [],
  );
  const body = useMemo(() => {
    const g = gltf.scene.clone(true);
    g.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.geometry = openTop(o.geometry);
      o.material = metal.body;
    });
    return g;
  }, [gltf, metal]);
  const prints = useMemo(() => {
    const { plain, golden } = print;
    const low = (y: number) => 1 - (PAPER.middle + y) / PAPER.H;
    const half = PAPER.h / 2 + PAPER.margin;
    return {
      sleeve: goldable(new MeshStandardMaterial({ map: plain.sleeve, side: DoubleSide, metalness: 0.32, roughness: 0.38 }), golden?.sleeve ?? plain.sleeve, 0, 1, 0.82),
      paper: goldable(new MeshStandardMaterial({ map: plain.paper, transparent: true, alphaTest: 0.3, side: DoubleSide, metalness: 0, roughness: 0.72 }), golden?.paper ?? plain.paper, low(half), low(-half), 0.12),
    };
  }, [print]);
  const paperSheet = useMemo(() => new PlaneGeometry(1, 1, 40, 8), []);

  useFrame(() => {
    const t = tRef.current;
    // the gold runs up the can from its foot
    const run = gold ? easeInOut(seg(t, T_GOLD + 0.12, T_GOLD + 0.95)) : 0;
    golden.uGold.value = MathUtils.lerp(-0.1, 1.12, run);
    const g = gold ? MathUtils.smoothstep(run, 0.15, 0.85) : 0;
    (Object.keys(TIN) as Array<keyof typeof TIN>).forEach((k) => metal[k].color.lerpColors(TIN[k][0], TIN[k][1], g));
    // even the straw
    strawInk.forEach((m) => m.color.lerpColors(WHITE, STRAW_GOLD, g));
    if (sleeve.current) {
      // the sleeve drops over the bare can, a little wide, and shrinks tight
      const u = seg(t, T_DRESS, T_DRESS + 0.46);
      const tight = seg(t, T_DRESS + 0.43, T_DRESS + 0.62);
      const wide = 1 + 0.085 * (1 - tight) - 0.014 * Math.sin(Math.PI * tight);
      sleeve.current.visible = u > 0;
      sleeve.current.position.y = 4.4 * (1 - u * u);
      sleeve.current.scale.set(wide, 1, wide);
    }
    if (paper.current) {
      // the label comes from the front, flat, and is wrapped onto the can as it touches it
      const u = seg(t, T_LABEL, T_LABEL + 0.4);
      const go = u * u * (2.2 - 1.2 * u);
      const r = canRadius(1) + 0.011;
      paper.current.visible = u > 0;
      paper.current.position.set(0.5 * (1 - go), PAPER_Y + 0.5 * (1 - go), r + 2.3 * (1 - go));
      paper.current.rotation.set(-0.5 * (1 - go), 0.25 * (1 - go), 0.12 * (1 - go));
      bendSheet(paperSheet, PAPER_W, PAPER_H, go / r, 0, 0.7 * Math.sin(Math.PI * u), t);
    }
    const inT = seg(t, T_CAN_IN, T_CAN_IN + 1.3);
    const up = easeInOut(inT);
    if (root.current) {
      root.current.visible = t > T_CAN_IN - 0.05;
      root.current.position.set(X_C + (1 - up) * 15, FLOOR, 0);
    }
    if (shadow.current) {
      shadow.current.visible = t > T_CAN_IN;
      shadow.current.position.set(X_C + (1 - up) * 15 + 0.08, FLOOR + 0.004, -0.06);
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
      faced.current = false;
      s.rotation.y = canTurn(t) + (gold ? Math.PI * 2 * easeInOut(seg(t, T_GOLD, T_GOLD + 1.1)) : 0);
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
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} scale={[2.0, 1.9, 1]} material={shadowMat} renderOrder={1}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      <group ref={root}>
        <group ref={spin}>
          <primitive object={body} />
          <mesh ref={sleeve} geometry={skin} rotation={[0, Math.PI, 0]} material={prints.sleeve} visible={false} />
          <mesh ref={paper} geometry={paperSheet} material={prints.paper} frustumCulled={false} renderOrder={5} visible={false} />
          <CanLabels data={data} tRef={tRef} />
          {/* the opening and the juice in it; then a lid closes it, the tab is pulled and the straw goes in. All of it turns with the can. */}
          <mesh geometry={bore} material={metal.bore} />
          <mesh ref={surface} visible={false}>
            <circleGeometry args={[CAN_BORE - 0.002, 56]} />
            <meshPhysicalMaterial color={juice} roughness={0.14} emissive={juice} emissiveIntensity={0.06} />
          </mesh>
          <group ref={lidGroup} position={[0, 2.4, 0]} visible={false}>
            <mesh geometry={lidGeo} material={metal.lid} />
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
              <mesh geometry={tabGeo} material={metal.tab} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.018, 0]} />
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
