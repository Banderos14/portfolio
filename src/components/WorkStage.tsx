import { useEffect, useRef, useState, type ReactNode } from 'react';
import styles from './WorkStage.module.scss';

/**
 * One background behind "Selected work" and the sentence after it, so the two can never fade out of step (a fast scroll used to
 * leave a white list over a still-dark sentence). White under the heading, dark while the projects are looked at, white again
 * as soon as the sentence shows, and the same in reverse on the way up.
 */
export function WorkStage({ children }: { children: ReactNode }) {
  const [tone, setTone] = useState<'paper' | 'dark'>('paper');

  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const vh = window.innerHeight;
      const list = document.getElementById('work-list')?.getBoundingClientRect();
      const sentence = document.getElementById('manifesto')?.getBoundingClientRect();
      if (!list || !sentence) return;
      // zero height: the landing page is hidden behind another one
      if (!sentence.height) return;
      const next = sentence.top >= vh * 0.75 && list.top < vh * 0.6 ? 'dark' : 'paper';
      // on the element at once, so not even one frame is painted behind the scroll
      if (stage.current) stage.current.dataset.tone = next;
      setTone(next);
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
    <div ref={stage} className={styles.stage} data-tone={tone}>
      {children}
    </div>
  );
}
