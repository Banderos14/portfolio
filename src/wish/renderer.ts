import type { RootState } from '@react-three/fiber';
import type { WebGLRenderer } from 'three';

/** Three asks the graphics card for a report on every shader, which stops the page until that shader is built. Ours are known to work. */
export const trustShaders = ({ gl }: RootState) => {
  gl.debug.checkShaderErrors = false;
};

const kept = new WeakSet<object>();
/**
 * A shader goes when the last thing that wears it does, and choosing another fruit builds most of the scene anew: the same shaders would be thrown
 * away and built again, a tenth of a second each in Safari. Whatever has been built once is kept.
 */
export function keepShaders(gl: WebGLRenderer) {
  gl.info.programs?.forEach((p) => {
    if (kept.has(p)) return;
    kept.add(p);
    p.usedTimes += 1;
  });
}
