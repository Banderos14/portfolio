import { useEffect, type RefObject } from 'react';

/** Marks an element with data-off while it is out of sight, so its endless CSS animations can rest (see the styles that read it). */
export function useOnScreen(ref: RefObject<HTMLElement>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute('data-off', !e.isIntersecting), { rootMargin: '100px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
}
