import type { FruitId } from '@/theme/fruits';

// The film behind the button is got ready under the loading bar as well: built any later, it would stop the page just after it opened.
const films = new Map<FruitId, { done: Promise<void>; signal: () => void }>();
const filmOf = (fruit: FruitId) => {
  let f = films.get(fruit);
  if (!f) {
    let signal: () => void = () => undefined;
    const done = new Promise<void>((r) => {
      signal = r;
    });
    f = { done, signal };
    films.set(fruit, f);
  }
  return f;
};
export const filmReady = (fruit: FruitId) => filmOf(fruit).done;
export const signalFilmReady = (fruit: FruitId) => filmOf(fruit).signal();

// On a phone the other two fruits are made ready there as well (FruitScene): a phone is touched the moment the page is seen, and sending their skins to
// the graphics card then would hold up the first sticker.
let signalOthers: () => void = () => undefined;
export const othersReady = new Promise<void>((r) => {
  signalOthers = r;
});
export const signalOthersReady = () => signalOthers();
