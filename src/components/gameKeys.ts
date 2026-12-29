// Between the game in its frame and the keys drawn beside it.
type Told = { key: string; down: boolean };

const TOLD = 'game-key';
const PRESSED = 'game-press';

/** The game has got an arrow, or it was let go. */
export const tell = (key: string, down: boolean) => window.dispatchEvent(new CustomEvent<Told>(TOLD, { detail: { key, down } }));
/** A drawn key was pressed. */
export const press = (key: string) => window.dispatchEvent(new CustomEvent<string>(PRESSED, { detail: key }));

function listen<T>(name: string, then: (detail: T) => void) {
  const hear = (e: Event) => then((e as CustomEvent<T>).detail);
  window.addEventListener(name, hear);
  return () => window.removeEventListener(name, hear);
}
export const onTold = (then: (told: Told) => void) => listen(TOLD, then);
export const onPress = (then: (key: string) => void) => listen(PRESSED, then);
