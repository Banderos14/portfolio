import type { ReactElement } from 'react';
import type { FruitId } from '@/theme/fruits';

// Page-wipe decorations per fruit. The wipe is always the fruit's own juice: it carries the fruit's slices
// as loose drops, its seeds inside the running fingers, and a faint pattern of its flesh over the whole block.

const INK = '#141414';
const rad = (deg: number) => (deg * Math.PI) / 180;

/** A loose drop: a tiny slice of the fruit, centred on (cx, cy), r is the outer radius. */
export function DropGlyph({ fruit, cx, cy, r }: { fruit: FruitId; cx: number; cy: number; r: number }): ReactElement {
  const lines = (n: number, from: number, to: number, stroke: string, w: number) =>
    Array.from({ length: n }, (_, i) => {
      const a = rad((360 / n) * i);
      return <line key={i} x1={Math.cos(a) * from} y1={Math.sin(a) * from} x2={Math.cos(a) * to} y2={Math.sin(a) * to} stroke={stroke} strokeWidth={w} strokeLinecap="round" />;
    });

  let body: ReactElement;
  switch (fruit) {
    case 'orange':
      body = (
        <>
          <circle r={r} fill="#e8730a" />
          <circle r={r * 0.88} fill="#fff6e8" />
          <circle r={r * 0.8} fill="var(--accent)" />
          {lines(10, r * 0.08, r * 0.78, '#fff6e8', r * 0.06)}
          <circle r={r * 0.08} fill="#fff6e8" />
        </>
      );
      break;
    case 'watermelon':
      body = (
        <>
          <circle r={r} fill="#1f7a3f" />
          <circle r={r * 0.9} fill="#e9f4c2" />
          <circle r={r * 0.82} fill="var(--accent)" />
          {[
            [-0.3, -0.18, 20],
            [0.28, -0.1, -30],
            [-0.05, 0.3, 80],
            [0.2, 0.34, 10],
          ].map(([x, y, a], i) => (
            <ellipse key={i} cx={x * r} cy={y * r} rx={r * 0.07} ry={r * 0.13} fill={INK} transform={`rotate(${a} ${x * r} ${y * r})`} />
          ))}
        </>
      );
      break;
    default:
      body = (
        <>
          <circle r={r} fill="#6b4a2a" />
          <circle r={r * 0.9} fill="var(--accent)" />
          <ellipse rx={r * 0.26} ry={r * 0.3} fill="#f1f7c8" />
          {Array.from({ length: 12 }, (_, i) => {
            const a = rad(i * 30);
            return <ellipse key={i} cx={Math.cos(a) * r * 0.5} cy={Math.sin(a) * r * 0.5} rx={r * 0.04} ry={r * 0.075} fill={INK} transform={`rotate(${i * 30 + 90} ${Math.cos(a) * r * 0.5} ${Math.sin(a) * r * 0.5})`} />;
          })}
        </>
      );
  }
  return <g transform={`translate(${cx} ${cy})`}>{body}</g>;
}

/** A small mark of the fruit's flesh inside a running finger, centred on (x, y); w is the finger width. */
export function FingerMark({ fruit, x, y, w }: { fruit: FruitId; x: number; y: number; w: number }): ReactElement | null {
  const s = Math.max(w * 0.34, 5);
  switch (fruit) {
    case 'watermelon':
      return <ellipse cx={x} cy={y} rx={s * 0.5} ry={s} fill={INK} />;
    case 'kiwi':
      return (
        <>
          <ellipse cx={x} cy={y} rx={s * 0.55} ry={s * 0.8} fill="#f1f7c8" />
          <ellipse cx={x} cy={y - s * 1.05} rx={s * 0.22} ry={s * 0.34} fill={INK} />
          <ellipse cx={x} cy={y + s * 1.05} rx={s * 0.22} ry={s * 0.34} fill={INK} />
        </>
      );
    default:
      return <ellipse cx={x} cy={y} rx={s * 0.4} ry={s * 0.9} fill="#fff6e8" opacity="0.9" />;
  }
}

/** A tile of the fruit's flesh, repeated faintly over the whole block so the cover is never flat colour. */
export function BlockPattern({ fruit }: { fruit: FruitId }): ReactElement {
  const id = `wipe-${fruit}`;
  let size = 120;
  let tile: ReactElement;
  const slice = (cx: number, cy: number, r: number, rot: number, key: string) => (
    <g key={key} transform={`translate(${cx} ${cy}) rotate(${rot})`}>
      <circle r={r} fill="none" stroke="#fff6e8" strokeOpacity="0.45" strokeWidth="3" />
      <circle r={r * 0.2} fill="none" stroke="#fff6e8" strokeOpacity="0.45" strokeWidth="3" />
      {Array.from({ length: 8 }, (_, i) => (
        <line key={i} x1="0" y1="0" x2={Math.cos(rad(i * 45)) * r} y2={Math.sin(rad(i * 45)) * r} stroke="#fff6e8" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />
      ))}
    </g>
  );
  // Few marks, scattered unevenly, so the cover reads as juice with bits in it rather than wallpaper.
  switch (fruit) {
    case 'watermelon':
      size = 380;
      tile = (
        <g fill={INK} fillOpacity="0.5">
          {[
            [40, 60, -20],
            [210, 40, 35],
            [300, 190, 70],
            [120, 250, -50],
            [330, 330, 10],
            [60, 340, 80],
          ].map(([x, y, a], i) => (
            <ellipse key={i} cx={x} cy={y} rx="7" ry="14" transform={`rotate(${a} ${x} ${y})`} />
          ))}
        </g>
      );
      break;
    case 'orange':
      size = 420;
      tile = (
        <g>
          {slice(90, 100, 46, 12, 'a')}
          {slice(300, 230, 30, 40, 'b')}
          {slice(150, 340, 56, -20, 'c')}
        </g>
      );
      break;
    default:
      size = 400;
      tile = (
        <g>
          {[
            [100, 110, 44],
            [300, 280, 56],
          ].map(([x, y, r]) => (
            <g key={`${x}`}>
              <ellipse cx={x} cy={y} rx={r * 0.24} ry={r * 0.3} fill="#f1f7c8" fillOpacity="0.5" />
              {Array.from({ length: 12 }, (_, i) => {
                const an = rad(i * 30);
                return <ellipse key={i} cx={x + Math.cos(an) * r * 0.62} cy={y + Math.sin(an) * r * 0.62} rx={r * 0.05} ry={r * 0.09} fill={INK} fillOpacity="0.45" transform={`rotate(${i * 30 + 90} ${x + Math.cos(an) * r * 0.62} ${y + Math.sin(an) * r * 0.62})`} />;
              })}
            </g>
          ))}
          <ellipse cx="330" cy="60" rx="4" ry="8" fill={INK} fillOpacity="0.4" />
          <ellipse cx="40" cy="330" rx="4" ry="8" fill={INK} fillOpacity="0.4" />
        </g>
      );
  }
  return (
    <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0 }} aria-hidden="true">
      <defs>
        <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse">
          {tile}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
