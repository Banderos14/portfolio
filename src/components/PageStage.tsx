import { useLayoutEffect, useRef, type ReactNode } from 'react';
import styles from './PageStage.module.scss';

export type Tone = 'paper' | 'dark' | 'accent';

/** What the landing page is about at this point of the scroll: dark over the projects, the fruit's colour at the question box, dark at the form, else white.
 *  It goes back to the colour before (`was`: the one it has now) only a little further than where it came from: a hand resting on the very edge does not make it blink. */
export function homeTone(was?: Tone): Tone {
  const vh = window.innerHeight;
  const at = (id: string) => document.getElementById(id)?.getBoundingClientRect();
  const sentence = at('manifesto');
  const consent = at('contact-consent');
  const contact = at('contact-title');
  // on a phone the form is taller than the screen: there it is dark as soon as the form itself has arrived; on a computer by the time its heading is read
  if ((consent && consent.top < vh * 1.1) || (contact && contact.top < vh * ((window.innerWidth >= 1200 ? 0.72 : 0.4) + (was === 'dark' ? 0.1 : 0)))) return 'dark';
  const box = at('ask-box');
  if (box && box.top < vh * (was === 'accent' ? 1.05 : 0.95)) return 'accent';
  const list = at('work-list');
  const dark = was === 'dark';
  return list && sentence && list.top < vh * (dark ? 0.75 : 0.6) && sentence.top >= vh * (dark ? 0.75 : 0.88) ? 'dark' : 'paper';
}

// The colour each page asks for the ground under it (see html in global.scss). A page that is hidden asks for none.
const asked = new Map<symbol, Tone>();
function ground(who: symbol, tone: Tone | null) {
  if (tone) asked.set(who, tone);
  else asked.delete(who);
  const root = document.documentElement;
  const [next = 'paper'] = [...asked.values()].reverse();
  if (root.dataset.ground === next) return;
  root.dataset.ground = next;
  // the bars of a phone's browser go with the page (Chrome on Android, and Safari before it began to look at the page itself)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(root).getPropertyValue(`--${next}`).trim());
}

/**
 * The one background of a page: on the landing page of everything from the projects to the form, on Work of the whole list. No section has a colour of its own: the whole page is always in the same
 * one and fades to the next as a whole, so however fast it is scrolled there is no edge between two of them anywhere.
 * `tone` says which colour it is now, from where things are on the screen.
 */
export function PageStage({ tone: toneNow, children, className = '' }: { tone: (was?: Tone) => Tone; children: ReactNode; className?: string }) {
  const stage = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const me = Symbol('stage');
    let raf = 0;
    const check = () => {
      raf = 0;
      const e = stage.current;
      if (!e) return;
      // zero height: the page is hidden behind another one
      if (!e.offsetHeight) return ground(me, null);
      const tone = toneNow(e.dataset.tone as Tone | undefined);
      // white again over the footer
      ground(me, e.getBoundingClientRect().bottom > window.innerHeight * 0.5 ? tone : 'paper');
      // the coloured part is still under the window: what shows past the top edge there is white like the first screen, at once and not in a second
      document.documentElement.toggleAttribute('data-still', e.getBoundingClientRect().top >= window.innerHeight);
      if (e.dataset.tone === tone) return;
      e.dataset.tone = tone;
      e.toggleAttribute('data-accent', tone === 'accent');
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    // also told when the page is hidden behind another one, or comes back
    const shown = new ResizeObserver(onScroll);
    if (stage.current) shown.observe(stage.current);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      shown.disconnect();
      ground(me, null);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [toneNow]);

  return (
    <div ref={stage} className={`${styles.stage} ${className}`}>
      {/* a phone: the colour itself, one screen of it that stays in the window */}
      <span className={styles.ground} aria-hidden="true">
        <i>
          <b />
          <b />
        </i>
      </span>
      {children}
    </div>
  );
}
