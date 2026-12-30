import {
  HalfFloatType,
  Matrix4,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  type Camera,
  type Light,
  type Object3D,
  type WebGLRenderer,
} from 'three';

// The film's focus. What stands under an object named "far" (the back wall and its shelves) is drawn into a small picture and
// softened, as a lens focused on the counter would show it; everything else goes over it, sharp. "near" inside "far" opts out.

const NEAR_LAYER = 0;
const FAR_LAYER = 1;
// a phone's screen shows no more of it than this, and its graphics card has less to do
const PHONE = window.matchMedia('(hover: none) and (max-width: 700px)').matches;
const LINES = PHONE ? 600 : 900; // always as many, whatever the screen, so the softness is the same on all of them
const SOFT = (0.8 * LINES) / 900; // step of the blur, in its own pixels

const FLAT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const BLUR = `uniform sampler2D map; uniform vec2 d; varying vec2 vUv;
void main() {
  vec4 c = texture2D(map, vUv) * 0.227;
  c += (texture2D(map, vUv + d * 1.385) + texture2D(map, vUv - d * 1.385)) * 0.316;
  c += (texture2D(map, vUv + d * 3.231) + texture2D(map, vUv - d * 3.231)) * 0.0705;
  gl_FragColor = c;
}`;

// the picture is kept in linear light, so the film's tone and colour are applied here, on the way to the screen
const SHOW = `uniform sampler2D map; varying vec2 vUv;
void main() {
  vec4 c = texture2D(map, vUv);
  gl_FragColor = vec4(c.rgb / max(c.a, 0.001), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * c.a, c.a);
}`;

export type FarFocus = ReturnType<typeof createFarFocus>;

export function createFarFocus() {
  const flat = { depthTest: false, depthWrite: false, vertexShader: FLAT };
  const blur = new ShaderMaterial({ ...flat, fragmentShader: BLUR, uniforms: { map: { value: null }, d: { value: new Vector2() } } });
  const show = new ShaderMaterial({ ...flat, fragmentShader: SHOW, uniforms: { map: { value: null } }, transparent: true, premultipliedAlpha: true });
  const quad = new Mesh(new PlaneGeometry(2, 2), blur);
  quad.frustumCulled = false;
  const screen = new Scene();
  screen.add(quad);
  const eye = new OrthographicCamera();
  const a = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: PHONE ? 2 : 4 });
  const b = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  const size = new Vector2();
  // where the wall was last painted from
  const last = { place: new Matrix4(), lens: new Matrix4(), good: false };
  const same = (a: Matrix4, b: Matrix4) => a.elements.every((v, i) => Math.abs(v - b.elements[i]) < 2e-5);

  const pass = (gl: WebGLRenderer, from: WebGLRenderTarget, to: WebGLRenderTarget, x: number, y: number) => {
    blur.uniforms.map.value = from.texture;
    blur.uniforms.d.value.set(x, y);
    gl.setRenderTarget(to);
    gl.render(screen, eye);
  };

  return {
    /** Sorts the scene into the two layers. The lights shine on both. */
    split(scene: Object3D) {
      const walk = (o: Object3D, far: boolean) => {
        const here = o.name === 'far' || (far && o.name !== 'near');
        o.layers.set(here ? FAR_LAYER : NEAR_LAYER);
        if ((o as Light).isLight) o.layers.enableAll();
        o.children.forEach((c) => walk(c, here));
      };
      walk(scene, false);
    },

    /** Builds the shaders ahead of time. What goes into the small picture needs other ones than what goes to the screen. */
    async compile(gl: WebGLRenderer, scene: Scene, camera: Camera) {
      const jobs: Array<Promise<unknown>> = [gl.compileAsync(scene, camera)];
      gl.setRenderTarget(a);
      scene.traverse((o) => {
        if (o.name === 'far') jobs.push(gl.compileAsync(o, camera, scene));
      });
      gl.setRenderTarget(null);
      quad.material = show;
      jobs.push(gl.compileAsync(screen, eye));
      await Promise.all(jobs);
    },

    /**
     * One picture of the film. `probe` draws a single pixel of it, only to have everything sent to the graphics card. `settled`: the wall itself does
     * not change, so while the camera stands still too, the soft picture of it is kept and only what stands in front is painted anew.
     */
    paint(gl: WebGLRenderer, scene: Scene, camera: Camera, { probe = false, settled = false } = {}) {
      gl.getDrawingBufferSize(size);
      const w = Math.max(1, Math.round((size.x * LINES) / Math.max(1, size.y)));
      if (a.width !== w || a.height !== LINES) {
        a.setSize(w, LINES);
        b.setSize(w, LINES);
        last.good = false;
      }
      a.scissorTest = b.scissorTest = probe;
      if (probe) {
        a.scissor.set(0, 0, 1, 1);
        b.scissor.set(0, 0, 1, 1);
      }

      camera.updateMatrixWorld();
      if (!settled || !last.good || !same(last.place, camera.matrixWorld) || !same(last.lens, camera.projectionMatrix)) {
        camera.layers.set(FAR_LAYER);
        gl.setRenderTarget(a);
        gl.render(scene, camera);
        quad.material = blur;
        pass(gl, a, b, SOFT / w, 0);
        pass(gl, b, a, 0, SOFT / LINES);
        last.place.copy(camera.matrixWorld);
        last.lens.copy(camera.projectionMatrix);
        last.good = settled;
      }

      gl.setRenderTarget(null);
      quad.material = show;
      show.uniforms.map.value = a.texture;
      gl.render(screen, eye);

      const clears = gl.autoClear;
      gl.autoClear = false;
      camera.layers.set(NEAR_LAYER);
      gl.render(scene, camera);
      gl.autoClear = clears;
    },

    dispose() {
      a.dispose();
      b.dispose();
      blur.dispose();
      show.dispose();
      quad.geometry.dispose();
    },
  };
}
