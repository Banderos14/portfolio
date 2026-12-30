// With two or more films playing, Chrome draws the whole page at their own rate, 30 frames a second, and the site scrolls in steps.
// So the films of a site shown in a block are drawn on canvases over them, which leaves the page its full rate. They play as before.

import { isPassing } from './arrival';
import { isViewing } from './siteReach';

/** For as long as the site is there. Returns the way to stop it; the canvases stay, for even one frame with the films back would slow the page. */
export function filmsOnCanvas(page: Document) {
  const inside = page.defaultView;
  if (!inside) return () => undefined;
  const sheets = new Map<HTMLVideoElement, { canvas: HTMLCanvasElement; pen: CanvasRenderingContext2D; at: number }>();
  let id = 0;
  let looked = 0;

  const cover = (film: HTMLVideoElement) => {
    const canvas = page.createElement('canvas');
    const pen = canvas.getContext('2d', { alpha: false });
    if (!pen || !film.parentElement) return;
    const s = inside.getComputedStyle(film);
    canvas.className = film.className;
    // over the film in the very same place; a film in the flow keeps holding it
    if (s.position === 'absolute') film.after(canvas);
    else {
      if (inside.getComputedStyle(film.parentElement).position === 'static') return;
      film.after(canvas);
      Object.assign(canvas.style, { position: 'absolute', left: `${film.offsetLeft}px`, top: `${film.offsetTop}px`, width: `${film.offsetWidth}px`, height: `${film.offsetHeight}px` });
    }
    Object.assign(canvas.style, { objectFit: s.objectFit, objectPosition: s.objectPosition, visibility: 'hidden' });
    canvas.setAttribute('aria-hidden', 'true');
    canvas.addEventListener('click', (e) => {
      e.stopPropagation();
      film.click();
    });
    sheets.set(film, { canvas, pen, at: -1 });
  };
  const uncover = (film: HTMLVideoElement) => {
    sheets.get(film)?.canvas.remove();
    sheets.delete(film);
    film.style.visibility = '';
  };
  const step = (now: number) => {
    id = inside.requestAnimationFrame(step);
    if (isViewing() || isPassing()) return;
    if (now - looked > 700) {
      looked = now;
      // a film opened in a window of its own is left as it is
      const films = [...page.querySelectorAll('video')].filter((f) => !f.controls && !f.closest('[role="dialog"], dialog'));
      for (const film of sheets.keys()) if (!films.includes(film)) uncover(film);
      for (const film of films) if (!sheets.has(film) && !film.paused && film.videoWidth) cover(film);
    }
    for (const [film, sheet] of sheets) {
      if (film.paused || film.readyState < 2 || film.currentTime === sheet.at) continue;
      const r = film.getBoundingClientRect();
      if (r.bottom < 0 || r.top > inside.innerHeight) continue;
      // no more often than the film has frames
      if (sheet.at >= 0 && Math.abs(film.currentTime - sheet.at) < 0.03) continue;
      sheet.at = film.currentTime;
      if (sheet.canvas.width !== film.videoWidth) Object.assign(sheet.canvas, { width: film.videoWidth, height: film.videoHeight });
      sheet.pen.drawImage(film, 0, 0);
      if (film.style.visibility !== 'hidden') {
        sheet.canvas.style.visibility = '';
        film.style.visibility = 'hidden';
      }
    }
  };
  id = inside.requestAnimationFrame(step);
  return () => inside.cancelAnimationFrame(id);
}
