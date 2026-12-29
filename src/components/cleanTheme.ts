import { speedOf } from './autoScroll';

// A site changes its theme by letting every word and every sign change its colour in its own time, one inside another: titles and icons go out
// and light up again. In a block the whole page fades from the one theme to the other at once instead.
const SWITCH = /theme|contrast|тем(а|у|ы|ная|ную)|контраст|thème|contraste/i;
const FADE_MS = 320;

/** The button of a site that changes its theme. */
const isSwitch = (b: Element) => SWITCH.test(`${b.getAttribute('aria-label')} ${(b as HTMLElement).title}`);

/** Puts a site back into the theme it opens with. */
export function setTheme(doc: Document, theme: string) {
  // a page that is just coming or going has no root yet
  const now = (doc.documentElement as HTMLElement | null)?.dataset.theme;
  if (!now || now === theme) return;
  [...doc.querySelectorAll('button')].find(isSwitch)?.click();
}

type Fading = Document & { startViewTransition?: (change: () => Promise<void>) => { finished: Promise<void> } };

export function cleanTheme(doc: Document) {
  const page = doc as Fading;
  const inside = doc.defaultView;
  if (!page.startViewTransition || !inside) return;
  const style = doc.createElement('style');
  style.textContent = `html[data-changing] *,html[data-changing] *::before,html[data-changing] *::after{transition:none!important}::view-transition-group(site-head){animation:none}::view-transition-new(root),::view-transition-old(site-head),::view-transition-new(site-head){animation-duration:${FADE_MS}ms;animation-timing-function:ease}::view-transition-old(root){animation:theme-out ${FADE_MS}ms ease both,theme-slide ${FADE_MS}ms linear both}@keyframes theme-out{to{opacity:0}}@keyframes theme-slide{from{transform:translateY(calc(var(--theme-slide,0px)*.09))}to{transform:translateY(calc(var(--theme-slide,0px)*1.09))}}`;
  doc.head.append(style);
  doc.addEventListener(
    'click',
    (e) => {
      // the press made below, inside the change, is not a hand's
      const button = (e.target as Element).closest?.('button');
      if (!e.isTrusted || !button || !isSwitch(button)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      doc.documentElement.dataset.changing = '';
      // the old picture goes on with the page as it fades, else the two would part
      doc.documentElement.style.setProperty('--theme-slide', `${(-speedOf(doc) * FADE_MS) / 1000}px`);
      // its header stands still over the page, so it fades by itself
      const head = [...doc.querySelectorAll<HTMLElement>('header, header *, nav')].find((e) => /fixed|sticky/.test(inside.getComputedStyle(e).position) && e.getBoundingClientRect().top < 2 && e.offsetWidth > inside.innerWidth / 2);
      head?.style.setProperty('view-transition-name', 'site-head');
      const done = () => {
        delete doc.documentElement.dataset.changing;
        head?.style.removeProperty('view-transition-name');
      };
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
