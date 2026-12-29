// A site changes its theme by letting every word and every sign change its colour in its own time, one inside another: titles and icons go out
// and light up again. In a block the whole page fades from the one theme to the other at once instead.
const SWITCH = /theme|contrast|тем(а|у|ы|ная|ную)|контраст|thème|contraste/i;
const FADE_MS = 320;

type Fading = Document & { startViewTransition?: (change: () => Promise<void>) => { finished: Promise<void> } };

export function cleanTheme(doc: Document) {
  const page = doc as Fading;
  const inside = doc.defaultView;
  if (!page.startViewTransition || !inside) return;
  const style = doc.createElement('style');
  style.textContent = `html[data-changing] *,html[data-changing] *::before,html[data-changing] *::after{transition:none!important}::view-transition-old(root),::view-transition-new(root){animation-duration:${FADE_MS}ms;animation-timing-function:ease}`;
  doc.head.append(style);
  doc.addEventListener(
    'click',
    (e) => {
      // the press made below, inside the change, is not a hand's
      const button = (e.target as Element).closest?.('button');
      if (!e.isTrusted || !button || !SWITCH.test(`${button.getAttribute('aria-label')} ${button.title}`)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      doc.documentElement.dataset.changing = '';
      const done = () => delete doc.documentElement.dataset.changing;
      page
        .startViewTransition?.(async () => {
          button.click();
          await new Promise((ok) => inside.setTimeout(ok, 0));
        })
        .finished.then(done, done);
    },
    { capture: true },
  );
}
