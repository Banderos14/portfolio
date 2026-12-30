import {
  Color,
  CustomBlending,
  DoubleSide,
  Matrix4,
  Mesh,
  MinEquation,
  NormalBlending,
  OneFactor,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type Object3D,
  type WebGLRenderer,
} from 'three';
import type { FruitId } from '@/theme/fruits';

// The shadow under the page's fruit, worked out from the fruit's own shape instead of painted.
//
// 1. The fruit is looked at from below: for every point of the floor, how high its underside and its top are.
// 2. From every point of the floor rays go up, to the whole white room and to the lamp overhead. The more of them the fruit
//    stops, the darker the point. So it is black where the fruit touches, soft where it curves away, it reaches out under the
//    leaf, and it is different for every fruit and every turn of it.
// 3. It is recalculated only while the fruit moves. Once it is still, a few more rounds of rays are averaged in, and then it rests.

const SIZE = 192;
const ROUNDS = 10;

/** The dark of the shadow takes a little of the fruit's own colour, as light that has bounced off its skin does. */
const TINT: Record<FruitId, string> = { orange: '#6b2f08', watermelon: '#22331a', kiwi: '#3d2f16' };

const quadVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }
`;

const heightVertex = /* glsl */ `
  uniform vec2 uCentre; uniform float uReach; uniform float uFloor; uniform float uTall;
  varying float vH;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vH = clamp((w.y - uFloor) / uTall, 0.0, 1.0);
    gl_Position = vec4((w.xz - uCentre) / uReach, 0.0, 1.0);
  }
`;
// the smallest of each is kept: the lowest underside, and (turned over) the highest top. The root keeps fine steps near the floor.
const heightFragment = /* glsl */ `
  varying float vH;
  void main() { gl_FragColor = vec4(sqrt(vH), 1.0 - vH, 1.0, 1.0); }
`;

const lightFragment = /* glsl */ `
  uniform sampler2D uHeights; uniform float uReach; uniform float uTall; uniform float uRound; uniform float uMix; uniform vec3 uLamp;
  varying vec2 vUv;
  float noise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  float stopped(vec3 dir, float jitter) {
    vec2 slope = dir.xz / max(dir.y, 0.05);
    for (int i = 0; i < 13; i++) {
      float k = (float(i) + jitter) / 13.0;
      float y = k * k * uTall;
      vec2 at = vUv + slope * y / (2.0 * uReach);
      if (at.x < 0.0 || at.x > 1.0 || at.y < 0.0 || at.y > 1.0) return 0.0;
      vec2 h = texture2D(uHeights, at).rg;
      if (h.r * h.r * uTall <= y && y <= (1.0 - h.g) * uTall) return 1.0;
    }
    return 0.0;
  }
  void main() {
    float n = noise(gl_FragCoord.xy + uRound * 5.588);
    float room = 0.0;
    for (int i = 0; i < 26; i++) {
      float r2 = (float(i) + n) / 26.0;
      float a = 2.39996 * float(i) + 6.2832 * n;
      float r = sqrt(r2);
      room += stopped(vec3(cos(a) * r, sqrt(1.0 - r2), sin(a) * r), fract(n + float(i) * 0.618));
    }
    float lamp = 0.0;
    for (int i = 0; i < 12; i++) {
      float r = 0.34 * sqrt((float(i) + n) / 12.0);
      float a = 2.39996 * float(i) + 6.2832 * n;
      lamp += stopped(normalize(uLamp + vec3(cos(a) * r, 0.0, sin(a) * r)), fract(n + float(i) * 0.618));
    }
    gl_FragColor = vec4(room / 26.0, lamp / 12.0, 0.0, uMix);
  }
`;

const floorVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const floorFragment = /* glsl */ `
  uniform sampler2D uLight; uniform vec3 uTint; uniform float uStrength;
  varying vec2 vUv;
  void main() {
    // the plane lies on its back: its v runs away from the viewer, the picture's towards them
    vec2 at = vec2(vUv.x, 1.0 - vUv.y);
    vec2 s = vec2(0.0);
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) s += texture2D(uLight, at + vec2(float(x), float(y)) * 1.1 / ${SIZE.toFixed(1)}).rg;
    s /= 9.0;
    float dark = clamp((0.62 * s.r + 0.42 * s.g - 0.05) * 1.08, 0.0, 1.0);
    vec2 edge = abs(vUv - 0.5) * 2.0;
    dark *= smoothstep(1.0, 0.72, max(edge.x, edge.y));
    vec3 col = mix(uTint, vec3(0.03, 0.02, 0.015), smoothstep(0.1, 0.6, dark));
    gl_FragColor = vec4(col, dark * 0.94 * uStrength);
  }
`;

export class FloorShadow {
  /** Put this in the scene. */
  readonly floor: Mesh<PlaneGeometry, ShaderMaterial>;

  private readonly heights = new WebGLRenderTarget(SIZE, SIZE, { depthBuffer: false });
  private readonly light = new WebGLRenderTarget(SIZE, SIZE, { depthBuffer: false });
  private readonly shape = new Scene();
  private readonly pass = new Scene();
  private readonly camera = new OrthographicCamera();
  private readonly heightMat: ShaderMaterial;
  private readonly lightMat: ShaderMaterial;
  private readonly copies: Array<{ from: Mesh; to: Mesh }> = [];
  /** The outermost points of the fruit: enough to know its lowest point at any turn. */
  private readonly hull: Array<{ mesh: Mesh; points: Vector3[] }> = [];
  private readonly last = new Matrix4().makeScale(0, 0, 0);
  private round = 0;

  constructor(model: Object3D, fruit: FruitId) {
    this.heightMat = new ShaderMaterial({
      vertexShader: heightVertex,
      fragmentShader: heightFragment,
      uniforms: { uCentre: { value: new Vector2() }, uReach: { value: 1 }, uFloor: { value: 0 }, uTall: { value: 1 } },
      side: DoubleSide,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: CustomBlending,
      blendEquation: MinEquation,
      blendSrc: OneFactor,
      blendDst: OneFactor,
    });
    this.lightMat = new ShaderMaterial({
      vertexShader: quadVertex,
      fragmentShader: lightFragment,
      uniforms: {
        uHeights: { value: this.heights.texture },
        uReach: { value: 1 },
        uTall: { value: 1 },
        uRound: { value: 0 },
        uMix: { value: 1 },
        uLamp: { value: new Vector3(0.5, 7, 2.5).normalize() }, // the key light of FruitScene
      },
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: NormalBlending,
    });
    const quad = new Mesh(new PlaneGeometry(1, 1), this.lightMat);
    quad.frustumCulled = false;
    this.pass.add(quad);

    model.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const to = new Mesh(o.geometry, this.heightMat);
      to.matrixAutoUpdate = false;
      to.matrixWorldAutoUpdate = false;
      to.frustumCulled = false;
      this.shape.add(to);
      this.copies.push({ from: o, to });
      this.hull.push({ mesh: o, points: outermost(o) });
    });

    this.floor = new Mesh(
      new PlaneGeometry(1, 1),
      new ShaderMaterial({
        vertexShader: floorVertex,
        fragmentShader: floorFragment,
        uniforms: { uLight: { value: this.light.texture }, uTint: { value: new Color(TINT[fruit]).convertLinearToSRGB() }, uStrength: { value: 1 } },
        transparent: true,
        depthWrite: false,
      }),
    );
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.renderOrder = -1;
  }

  /** Every round of rays has been counted: the shadow is finished until the fruit moves. */
  get settled() {
    return this.round >= ROUNDS;
  }

  /** Call every frame. `body` is the group that turns, `scale` how big the fruit stands, `strength` how much of the shadow is left. */
  update(gl: WebGLRenderer, body: Object3D, scale: number, strength: number) {
    this.floor.material.uniforms.uStrength.value = strength;
    body.updateWorldMatrix(true, true);
    if (!body.matrixWorld.equals(this.last)) {
      this.last.copy(body.matrixWorld);
      this.round = 0;
    }
    if (this.round >= ROUNDS) return;

    const wasTarget = gl.getRenderTarget();
    const wasColour = gl.getClearColor(new Color());
    const wasAlpha = gl.getClearAlpha();
    const wasAuto = gl.autoClear;
    gl.autoClear = false;
    if (this.round === 0) {
      const low = this.lowest();
      const reach = 2.3 * scale;
      const tall = 2.6 * scale;
      this.floor.position.set(body.matrixWorld.elements[12], low - 0.004, body.matrixWorld.elements[14]);
      this.floor.scale.set(reach * 2, reach * 2, 1);
      const u = this.heightMat.uniforms;
      u.uCentre.value.set(this.floor.position.x, this.floor.position.z);
      u.uReach.value = reach;
      u.uFloor.value = low - 0.004;
      u.uTall.value = tall;
      this.lightMat.uniforms.uReach.value = reach;
      this.lightMat.uniforms.uTall.value = tall;
      this.copies.forEach(({ from, to }) => to.matrixWorld.copy(from.matrixWorld));
      gl.setRenderTarget(this.heights);
      gl.setClearColor('#ffffff', 1);
      gl.clear();
      gl.render(this.shape, this.camera);
    }
    this.lightMat.uniforms.uRound.value = this.round;
    this.lightMat.uniforms.uMix.value = 1 / (this.round + 1);
    gl.setRenderTarget(this.light);
    gl.render(this.pass, this.camera);
    this.round += 1;

    gl.setRenderTarget(wasTarget);
    gl.setClearColor(wasColour, wasAlpha);
    gl.autoClear = wasAuto;
  }

  private lowest() {
    let low = Infinity;
    this.hull.forEach(({ mesh, points }) => {
      const e = mesh.matrixWorld.elements;
      points.forEach((p) => {
        low = Math.min(low, e[1] * p.x + e[5] * p.y + e[9] * p.z + e[13]);
      });
    });
    return low;
  }

  dispose() {
    this.heights.dispose();
    this.light.dispose();
    this.heightMat.dispose();
    this.lightMat.dispose();
    this.floor.geometry.dispose();
    this.floor.material.dispose();
  }
}

/** The points of a mesh that stick out furthest, one for each of 400 directions spread evenly over a ball. */
function outermost(mesh: Mesh): Vector3[] {
  const pos = mesh.geometry.getAttribute('position');
  const step = Math.max(1, Math.floor(pos.count / 5000));
  const pts: Vector3[] = [];
  for (let i = 0; i < pos.count; i += step) pts.push(new Vector3().fromBufferAttribute(pos, i));
  const found = new Set<Vector3>();
  const dir = new Vector3();
  const N = 400;
  for (let k = 0; k < N; k++) {
    const y = 1 - (2 * (k + 0.5)) / N;
    const r = Math.sqrt(1 - y * y);
    dir.set(Math.cos(k * 2.39996) * r, y, Math.sin(k * 2.39996) * r);
    let best = pts[0];
    let far = -Infinity;
    for (const p of pts) {
      const d = p.dot(dir);
      if (d > far) {
        far = d;
        best = p;
      }
    }
    found.add(best);
  }
  return [...found];
}
