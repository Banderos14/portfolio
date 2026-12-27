import type { RootState } from '@react-three/fiber';

/** Three asks the graphics card for a report on every shader, which stops the page until that shader is built. Ours are known to work. */
export const trustShaders = ({ gl }: RootState) => {
  gl.debug.checkShaderErrors = false;
};
