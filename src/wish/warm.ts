import type { FruitId } from '@/theme/fruits';

// Everything the Wish page needs before it can show a fruit: its code (three.js and the scene) and the fruit's model.
// It is warmed while the visitor is still on another page, or while the juice covers the screen, so Wish opens ready.

let code: Promise<typeof import('@/wish/FruitScene')> | null = null;
const models = new Map<FruitId, Promise<void>>();

export function warmWish(fruit: FruitId): Promise<unknown> {
  code ??= Promise.all([import('@/pages/Wish'), import('@/wish/FruitScene')]).then(([, scene]) => scene);
  let model = models.get(fruit);
  if (!model) {
    model = code.then(async (scene) => {
      const [{ modelUrl }, { Cache, FileLoader }] = await Promise.all([import('@/wish/fruits/build'), import('three')]);
      // three's own cache keeps the downloaded bytes, so the scene's loader reuses them: one request, not two
      Cache.enabled = true;
      await new FileLoader().setResponseType('arraybuffer').loadAsync(modelUrl(fruit));
      scene.preloadFruitModels([fruit]);
    });
    models.set(fruit, model);
  }
  return Promise.all([code, model, import('@/wish/stickers').then((m) => m.loadAllStickerTextures())]);
}

/** Warm when the browser is idle, so a click on Wish finds it already loaded. */
export function warmWishWhenIdle(fruit: FruitId) {
  const run = () => void warmWish(fruit).catch(() => undefined);
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(run, { timeout: 4000 });
  else window.setTimeout(run, 2500);
}

// The Wish page tells the juice when its first real frame is on screen under the cover, so the juice only leaves once
// the page is ready and nothing is built while it runs off.
let readyResolve: () => void = () => undefined;
let ready: Promise<void> = new Promise<void>((r) => {
  readyResolve = r;
});
export const wishReady = () => ready;
export const signalWishReady = () => readyResolve();
