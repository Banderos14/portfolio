// A finger has no hover, and a tap is over before a slow fill has begun. So a tap plays the whole of it: the button that is touched is marked
// data-lit, which the styles read as they read :hover (WipeButton, Header), and the mark stays for a moment after the finger has gone.
const STAYS_MS = 420;
// a finger that sets out to scroll lands on a button just as one that presses it: for so long it is not said which of the two it is
const SURE_MS = 90;

export function answerPresses() {
  let lit: Element | null = null;
  let timer = 0;
  let soon = 0;
  let under: Element | null = null;
  const light = () => {
    window.clearTimeout(soon);
    lit = under;
    lit?.setAttribute('data-lit', '');
  };
  const off = () => {
    lit?.removeAttribute('data-lit');
    lit = null;
  };
  const down = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') return;
    window.clearTimeout(timer);
    off();
    under = (e.target as Element).closest?.('a, button') ?? null;
    window.clearTimeout(soon);
    soon = window.setTimeout(light, SURE_MS);
  };
  const up = () => {
    window.clearTimeout(timer);
    if (under && !lit) light();
    under = null;
    timer = window.setTimeout(off, STAYS_MS);
  };
  // the page took the finger over: it was a scroll and no press
  const gone = () => {
    window.clearTimeout(timer);
    window.clearTimeout(soon);
    under = null;
    off();
  };
  document.addEventListener('pointerdown', down, { passive: true });
  document.addEventListener('pointerup', up, { passive: true });
  document.addEventListener('pointercancel', gone, { passive: true });
  return () => {
    gone();
    document.removeEventListener('pointerdown', down);
    document.removeEventListener('pointerup', up);
    document.removeEventListener('pointercancel', gone);
  };
}
