type Rgb = [number, number, number];

const known = new Map<string, number[]>();
let pen: CanvasRenderingContext2D | null = null;

/** A colour as the page writes it (rgb, color(srgb ...), oklch ...) as red, green, blue and opacity. */
function parse(colour: string): number[] {
  let rgba = known.get(colour);
  if (rgba) return rgba;
  pen ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  if (!pen) return [0, 0, 0, 0];
  pen.clearRect(0, 0, 1, 1);
  pen.fillStyle = colour;
  pen.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
  rgba = [r, g, b, a / 255];
  known.set(colour, rgba);
  return rgba;
}

/** The colour a page has along its top edge now: its header, a menu, a window opened over it. A photograph or a table of cards passing by does not
 *  count: only what goes from side to side does. Through a header of tinted glass a wide card is seen too, and so is taken with it.
 *  `under`: what to take where the page itself has only a picture there. */
export function topColour(doc: Document, under: Rgb = [255, 255, 255]): Rgb {
  const inside = doc.defaultView;
  const across = doc.documentElement.clientWidth;
  const layers: number[][] = [];
  let wide = 0.985;
  const seen = new Set<Element>();
  const add = (e: Element) => {
    if (!inside || seen.has(e)) return false;
    seen.add(e);
    if (e.getBoundingClientRect().width < across * wide) return false;
    const style = inside.getComputedStyle(e);
    const sheen = wide < 0.9 && style.backgroundImage.match(/^linear-gradient\([^,(]*,? ?(rgba?\([^)]*\))/)?.[1];
    const c = parse(sheen || style.backgroundColor);
    if (c[3] > 0) layers.push(c);
    if (c[3] > 0 && c[3] <= 0.99 && /fixed|sticky/.test(style.position)) wide = 0.85;
    return c[3] > 0.99;
  };
  // what lies there from the top down, each with what it stands in
  search: for (const top of doc.elementsFromPoint(across * 0.35, 4)) {
    for (let e: Element | null = top; e; e = wide < 0.9 ? null : e.parentElement) if (add(e)) break search;
  }
  // from the lowest layer up
  return layers.reduceRight<Rgb>((low, [r, g, b, a]) => [r * a + low[0] * (1 - a), g * a + low[1] * (1 - a), b * a + low[2] * (1 - a)], under);
}
