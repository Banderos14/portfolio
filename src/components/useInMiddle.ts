import { useEffect, useState, type RefObject } from 'react';

// px in EVERY ms: slower than that the page is being read, faster it is being flicked past
const EVERY = 120;
const SLOW = 90;

/** Getting a film going costs a phone a few frames: it waits until the page has slowed down, so that they are not taken from the scroll. */
function whenSlow(then: () => void) {
  let y = window.scrollY;
  const id = window.setInterval(() => {
    const slow = Math.abs(window.scrollY - y) < SLOW;
    y = window.scrollY;
    if (!slow) return;
    window.clearInterval(id);
    then();
  }, EVERY);
  return () => window.clearInterval(id);
}

/**
 * What the pointer does on a computer, the scroll does under a finger: the thing in the middle of the window is the one being looked at.
 * `near`: it is about to come (time to fetch what it needs); `here`: it lies across the middle now.
 */
export function useInMiddle(box: RefObject<HTMLElement>, on: boolean) {
  const [near, setNear] = useState(false);
  const [here, setHere] = useState(false);
  useEffect(() => {
    const e = box.current;
    if (!e || !on) return;
    let stop = () => undefined as void;
    const coming = new IntersectionObserver((all) => {
      stop();
      if (all[all.length - 1].isIntersecting) stop = whenSlow(() => setNear(true));
    }, { rootMargin: '60% 0px' });
    const middle = new IntersectionObserver((all) => setHere(all[all.length - 1].isIntersecting), { rootMargin: '-42% 0px -42% 0px' });
    coming.observe(e);
    middle.observe(e);
    return () => {
      stop();
      coming.disconnect();
      middle.disconnect();
      setHere(false);
    };
  }, [box, on]);
  return { near, here };
}
