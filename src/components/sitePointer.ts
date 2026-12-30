// A frame keeps every move of the pointer over it to itself. The sites in the blocks are on this host, so they are asked to pass it on:
// the circle that goes after the pointer (Cursor.tsx) goes on over them.

export interface Inside {
  x: number;
  y: number;
  /** Over something that can be pressed; null: over a map in use, a page of another host, where nothing more is heard of it. */
  over: boolean | null;
}
export const INSIDE = 'pointer-inside';

const PRESSED = 'a, button, input, textarea, select, label, summary, [role="button"], [role="tab"], [onclick]';
const followed = new WeakSet<Document>();

/** `own`: a pointer the site draws itself, put away here so that there are not two. */
export function followPointer(page: Document, own?: string) {
  if (followed.has(page) || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  followed.add(page);
  if (own) {
    const style = page.createElement('style');
    style.textContent = `${own}{display:none!important}*{cursor:auto!important}:is(${PRESSED}),:is(${PRESSED}) *{cursor:pointer!important}`;
    page.head.append(style);
  }
  let at: [number, number] | null = null;
  const tell = (x: number, y: number, target: Element | null) => {
    const frame = page.defaultView?.frameElement as HTMLIFrameElement | null | undefined;
    if (!frame) return;
    const r = frame.getBoundingClientRect();
    const k = r.width / frame.offsetWidth;
    const over = target?.localName === 'iframe' ? null : !!target?.closest?.(PRESSED);
    window.dispatchEvent(new CustomEvent<Inside>(INSIDE, { detail: { x: r.left + x * k, y: r.top + y * k, over } }));
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    at = [e.clientX, e.clientY];
    tell(e.clientX, e.clientY, e.target as Element);
  };
  // (taken before the site itself hears of it: some keep it from going further)
  page.addEventListener('pointermove', move, { capture: true, passive: true });
  page.addEventListener('pointerover', move, { capture: true, passive: true });
  page.documentElement.addEventListener('pointerleave', () => (at = null));
  // a site that scrolls by itself passes under a still pointer
  let looked = 0;
  page.addEventListener(
    'scroll',
    () => {
      const now = performance.now();
      if (!at || now - looked < 120) return;
      looked = now;
      tell(...at, page.elementFromPoint(...at));
    },
    { capture: true, passive: true },
  );
}
