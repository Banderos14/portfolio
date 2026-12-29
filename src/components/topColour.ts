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
 *  count: only what goes from side to side does. `under`: what to take where the page itself has only a picture there. */
export function topColour(doc: Document, under: Rgb = [255, 255, 255]): Rgb {
  const inside = doc.defaultView;
  const wide = doc.documentElement.clientWidth * 0.985;
  const layers: number[][] = [];
  for (let e = doc.elementFromPoint(doc.documentElement.clientWidth * 0.35, 4); e && inside; e = e.parentElement) {
    if (e.getBoundingClientRect().width < wide) continue;
    const c = parse(inside.getComputedStyle(e).backgroundColor);
    if (c[3] > 0) layers.push(c);
    if (c[3] > 0.99) break;
  }
  // from the lowest layer up
  return layers.reduceRight<Rgb>((low, [r, g, b, a]) => [r * a + low[0] * (1 - a), g * a + low[1] * (1 - a), b * a + low[2] * (1 - a)], under);
}
