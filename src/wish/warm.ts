import type { FruitId } from '@/theme/fruits';
import { quickLine, setQuickLine } from './quiet';

// Everything the Wish page needs before it can show a fruit: its code (three.js and the scene) and the fruit's model.
// It is warmed while the visitor is still on another page, or while the juice covers the screen, so Wish opens ready.

let code: Promise<typeof import('@/wish/FruitScene')> | null = null;
function loadCode() {
  if (code) return code;
  const from = performance.now();
  code = Promise.all([import('@/pages/Wish'), import('@/wish/FruitScene')]).then(([, scene]) => {
    setQuickLine(performance.now() - from < 900);
    return scene;
  });
  // a failed download may be tried again
  code.catch(() => (code = null));
  return code;
}
const models = new Map<FruitId, Promise<void>>();

let expected = false;
/** The pointer has come to the button that leads to Wish: its code and the fruit set out already, quietly, so that less is left for the bar. */
export function expectWish(fruit: FruitId) {
  const line = (navigator as { connection?: { saveData?: boolean } }).connection;
  if (expected || line?.saveData) return;
  expected = true;
  const start = () => {
    void loadCode().catch(() => undefined);
    // (into the browser's own store: the loader finds it there)
    void import('@/wish/fruits/build').then(({ modelUrl }) => fetch(modelUrl(fruit))).then((r) => r.arrayBuffer()).catch(() => undefined);
  };
  // the button's own movement comes first
  if ('requestIdleCallback' in window) window.requestIdleCallback(start, { timeout: 400 });
  else setTimeout(start, 200);
}

/** The code, the model and the stickers. */
export function warmWish(fruit: FruitId): Promise<unknown> {
  const code = loadCode();
  // On a good line the film behind the button is fetched beside the fruit; on a slow one the fruit goes first, and the film comes after it (Wish.tsx).
  void code
    .then(async () => {
      if (!quickLine()) return;
      const [film, { Cache }] = await Promise.all([import('@/wish/JuiceScene'), import('three')]);
      Cache.enabled = true;
      film.preloadJuice(fruit);
    })
    .catch(() => undefined);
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
    // a failed download may be tried again with the next click
    model.catch(() => models.delete(fruit));
  }
  const stickers = import('@/wish/stickers').then((m) => m.loadAllStickerTextures());
  return Promise.all([code, model, stickers]);
}

// Asking App to build the Wish page, hidden, while the loading bar is still on screen.
let wanted = false;
const listeners = new Set<() => void>();
export const requestWishBuild = () => {
  wanted = true;
  listeners.forEach((l) => l());
};
export const onWishWanted = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const wishWanted = () => wanted;

// The Wish page tells the juice when its first real frame is on screen under the cover, so the juice only leaves once
// the page is ready and nothing is built while it runs off.
let readyResolve: () => void = () => undefined;
let ready: Promise<void> = new Promise<void>((r) => {
  readyResolve = r;
});
export const wishReady = () => ready;
export const signalWishReady = () => readyResolve();
