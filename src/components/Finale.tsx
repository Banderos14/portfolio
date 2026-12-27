import { useEffect, useRef, useState, type ReactNode } from 'react';
import styles from './Finale.module.scss';

type Tone = 'paper' | 'accent' | 'dark';

/**
 * One stage behind Ask and Contact. Like the reference, it does not fade with scroll: it flips to the fruit colour as
 * soon as the question box comes into view, and flips to dark when the consent line of the form is reached.
 * The change itself is a short transition, and it works in both scroll directions.
 */
export function Finale({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [tone, setTone] = useState<Tone>('paper');

  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const vh = window.innerHeight;
      const box = document.getElementById('ask-box')?.getBoundingClientRect();
      const consent = document.getElementById('contact-consent')?.getBoundingClientRect();
      // on a phone the form is taller than the screen: there it is dark as soon as the form itself has arrived
      const contact = document.getElementById('contact-title')?.getBoundingClientRect();
      if ((consent && consent.top < vh * 1.1) || (contact && contact.top < vh * 0.4)) setTone('dark');
      else if (box && box.top < vh * 0.95) setTone('accent');
      else setTone('paper');
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} className={styles.stage} data-tone={tone} data-accent={tone === 'accent' ? '' : undefined}>
      {children}
    </div>
  );
}
