import type { Texture } from 'three';
import { asset } from '@/data/projects';
import type { FruitId } from '@/theme/fruits';
import { canvas, loadImage, tex } from './canvas';
import { rnd } from './film';
import { metalOf, type Metal } from './metals';
import type { Recipe } from './recipes';
import { can } from './sceneText';

// What is printed for the can: the sleeve in the fruit's colour, the paper label with the wish, and both again in
// the metal of a secret recipe.

/** The sleeve goes once round the can and from its foot to its shoulder. */
const W = 2048;
const H = 1060;
/** The paper label on it, and where it lies: its middle, counted from the top of the sleeve. */
export const PAPER = { w: 830, h: 480, middle: 752, margin: 26, W, H };

export interface Print {
  sleeve: Texture;
  paper: Texture;
}
/** The same two in the metal of a secret recipe. */
export interface MetalPrint extends Print {
  metal: Metal;
}

async function sleeveOf(top: string, bottom: string, metal: Metal | null): Promise<Texture> {
  const [c, ctx] = canvas(W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // rays from behind the paper label, as on the stickers, once on the front and once on the back
  for (const mid of [W / 2, 0, W])
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      ctx.fillStyle = metal ? metal.rays[i % metal.rays.length] : 'rgba(255,255,255,0.17)';
      ctx.save();
      ctx.beginPath();
      ctx.rect(mid - W / 4, 0, W / 2, H);
      ctx.clip();
      ctx.beginPath();
      ctx.moveTo(mid, 640);
      ctx.lineTo(mid + Math.cos(a) * 1200, 640 + Math.sin(a) * 1200);
      ctx.lineTo(mid + Math.cos(a + 0.078) * 1200, 640 + Math.sin(a + 0.078) * 1200);
      ctx.fill();
      ctx.restore();
    }
  ctx.fillStyle = metal?.band ?? '#141414';
  ctx.fillRect(0, 0, W, 40);
  ctx.fillRect(0, H - 40, W, 40);
  ctx.fillStyle = metal?.rim ?? 'rgba(255,255,255,0.75)';
  ctx.fillRect(0, 50, W, 5);
  ctx.fillRect(0, H - 55, W, 5);
  // it has been handled, like everything here
  const wear = await loadImage(asset('img/wear/scratches.webp'));
  if (wear) {
    ctx.globalAlpha = metal ? 0.35 : 0.55;
    ctx.drawImage(wear, 0, 0, W, H);
  }
  return tex(c);
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

async function paperOf(line: string, wish: string, fruit: FruitId, gold: Recipe | null): Promise<Texture> {
  const { w: lw, h: lh, margin } = PAPER;
  const [c, ctx] = canvas(lw + margin * 2, lh + margin * 2);
  const lx = margin;
  const ly = margin;
  const mid = lx + lw / 2;
  // only what lies well inside the front half of the can can be read at once: the words keep to 116 degrees of it
  const words = 660;
  const brown = '#3a2a1c';
  ctx.beginPath();
  // torn a little at the edges
  const step = 14;
  const edge = (k: number) => (rnd(k, 57) - 0.5) * 5 + (rnd(k, 58) > 0.93 ? 7 * rnd(k, 59) : 0);
  for (let x = 24; x <= lw - 24; x += step) ctx.lineTo(lx + x, ly + edge(x));
  for (let y = 24; y <= lh - 24; y += step) ctx.lineTo(lx + lw - edge(y + 900), ly + y);
  for (let x = lw - 24; x >= 24; x -= step) ctx.lineTo(lx + x, ly + lh - edge(x + 1700));
  for (let y = lh - 24; y >= 24; y -= step) ctx.lineTo(lx + edge(y + 2600), ly + y);
  ctx.closePath();
  ctx.fillStyle = gold ? metalOf(gold).paper : '#dcc7a2';
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (let k = 0; k < 2600; k++) {
    ctx.fillStyle = `rgba(${rnd(k, 51) > 0.5 ? '110,80,40' : '255,244,220'},${0.04 + rnd(k, 52) * 0.1})`;
    ctx.fillRect(lx + rnd(k, 53) * lw, ly + rnd(k, 54) * lh, 1 + rnd(k, 55) * 3, 1 + rnd(k, 56) * 2);
  }
  // a thin double frame in the colour of the can
  ctx.strokeStyle = line;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(lx + 20, ly + 20, lw - 40, lh - 40, 22);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(lx + 32, ly + 32, lw - 64, lh - 64, 14);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = brown;
  const title = can.title(gold);
  let ts = 74;
  do ctx.font = `italic 400 ${ts}px 'Snell Roundhand', 'Segoe Script', 'Brush Script MT', 'Apple Chancery', cursive`;
  while (ctx.measureText(title).width > 500 && (ts -= 2) > 40); // clear of the stamp in the corner
  ctx.fillText(title, mid, ly + 98);
  ctx.strokeStyle = 'rgba(58,42,28,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(mid - 200, ly + 122);
  ctx.quadraticCurveTo(mid, ly + 138, mid + 200, ly + 122);
  ctx.stroke();
  let fs = 80;
  let lines: string[] = [];
  do {
    ctx.font = `800 ${fs}px 'Archivo', 'Arial Black', sans-serif`;
    lines = wrapText(ctx, wish, words);
    fs -= 2;
  } while (lines.length * (fs + 2) * 1.16 > lh - 226 && fs > 30);
  const lineH = (fs + 2) * 1.16;
  const top = ly + 148 + (lh - 226 - lines.length * lineH) / 2 + fs * 0.86;
  lines.forEach((l, i) => ctx.fillText(l, mid, top + i * lineH));
  // the small print: batch number, fruit and date
  const now = new Date();
  const dayOfYear = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000);
  ctx.fillStyle = 'rgba(58,42,28,0.8)';
  ctx.font = "700 28px 'Schibsted Grotesk', Arial, sans-serif";
  ctx.fillText(gold ? can.goldPrint(gold) : can.print(fruit, dayOfYear, now), mid, ly + lh - 48, words);
  // a round stamp in the corner, seen as the can is turned
  ctx.save();
  ctx.translate(lx + lw - 92, ly + 88);
  ctx.rotate(-0.22);
  ctx.strokeStyle = line;
  ctx.fillStyle = line;
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 48, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = "900 15px 'Archivo', Arial, sans-serif";
  const [stampTop, stampBottom] = gold ? can.goldStamp() : can.stamp();
  ctx.fillText(stampTop, 0, -4, 82);
  ctx.fillText(stampBottom, 0, 18);
  ctx.restore();
  const wear = await loadImage(asset('img/wear/scratches.webp'));
  if (wear) {
    ctx.globalAlpha = 0.7;
    ctx.drawImage(wear, 200, 100, 1200, 760, lx, ly, lw, lh);
  }
  ctx.restore();
  return tex(c);
}

/** The can as it is made, and as it turns out to be if the stickers are a secret recipe. */
export async function printCan(accent: string, deep: string, wish: string, fruit: FruitId, gold: Recipe | null, words: string): Promise<{ plain: Print; golden: MetalPrint | null }> {
  // the words are set in the site's own type: wait for it, or the can is printed in another
  await document.fonts?.load("800 80px 'Archivo'", wish).catch(() => undefined);
  const [sleeve, paper] = await Promise.all([sleeveOf(accent, deep, null), paperOf(accent, wish, fruit, null)]);
  if (!gold) return { plain: { sleeve, paper }, golden: null };
  const metal = metalOf(gold);
  const [s, p] = await Promise.all([sleeveOf(metal.top, metal.bottom, metal), paperOf(metal.line, words, fruit, gold)]);
  return { plain: { sleeve, paper }, golden: { sleeve: s, paper: p, metal } };
}
