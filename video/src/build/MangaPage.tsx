import React from 'react';
import { Img, spring, staticFile } from 'remotion';
import type { SceneArt } from './types';

// Manga page layouts. Each panel is a convex polygon in fractions of the page; neighbours share
// edges, and the gutters come from insetting every panel by half the gutter width.
type Pt = [number, number];
export const PAGES: Record<string, Pt[][]> = {
  '1': [[[0, 0], [1, 0], [1, 1], [0, 1]]],
  '2h': [[[0, 0], [0.6, 0], [0.5, 1], [0, 1]], [[0.6, 0], [1, 0], [1, 1], [0.5, 1]]],
  '2v': [[[0, 0], [1, 0], [1, 0.45], [0, 0.55]], [[0, 0.55], [1, 0.45], [1, 1], [0, 1]]],
  '3L': [
    [[0, 0], [0.55, 0], [0.5, 1], [0, 1]],
    [[0.55, 0], [1, 0], [1, 0.5], [0.525, 0.5]],
    [[0.525, 0.5], [1, 0.5], [1, 1], [0.5, 1]]
  ],
  '3T': [
    [[0, 0], [1, 0], [1, 0.5], [0, 0.56]],
    [[0, 0.56], [0.45, 0.533], [0.4, 1], [0, 1]],
    [[0.45, 0.533], [1, 0.5], [1, 1], [0.4, 1]]
  ],
  '3v': [
    [[0, 0], [1, 0], [1, 0.3], [0, 0.36]],
    [[0, 0.36], [1, 0.3], [1, 0.64], [0, 0.7]],
    [[0, 0.7], [1, 0.64], [1, 1], [0, 1]]
  ]
};

// Moves every edge of a convex polygon inward by d and re-intersects neighbouring edges.
function inset(poly: Pt[], d: number): Pt[] {
  const n = poly.length;
  const cx = poly.reduce((s, p) => s + p[0], 0) / n, cy = poly.reduce((s, p) => s + p[1], 0) / n;
  const lines = poly.map((a, i) => {
    const b = poly[(i + 1) % n];
    let nx = -(b[1] - a[1]), ny = b[0] - a[0];
    const len = Math.hypot(nx, ny) || 1;
    nx /= len; ny /= len;
    if ((cx - a[0]) * nx + (cy - a[1]) * ny < 0) { nx = -nx; ny = -ny; }
    return { p: [a[0] + nx * d, a[1] + ny * d] as Pt, dir: [b[0] - a[0], b[1] - a[1]] as Pt };
  });
  return lines.map((l1, i) => {
    const l0 = lines[(i - 1 + n) % n];
    const [x1, y1] = l0.p, [dx1, dy1] = l0.dir, [x2, y2] = l1.p, [dx2, dy2] = l1.dir;
    const den = dx1 * dy2 - dy1 * dx2;
    if (Math.abs(den) < 1e-9) return l1.p;
    const t = ((x2 - x1) * dy2 - (y2 - y1) * dx2) / den;
    return [x1 + dx1 * t, y1 + dy1 * t] as Pt;
  });
}

const GUTTER = 18;
const INK = '#16181F';

export const MangaPage: React.FC<{
  width: number; height: number; page: string; panels: string[]; scenes: Record<string, SceneArt>;
  frame: number; fps: number; appearAt: number[]; // frames since the page started, per panel
}> = ({ width, height, page, panels, scenes, frame, fps, appearAt }) => {
  const shapes = PAGES[page] ?? PAGES['1'];
  const polys = shapes.slice(0, panels.length).map(s =>
    inset(s.map(([x, y]) => [GUTTER / 2 + x * (width - GUTTER), GUTTER / 2 + y * (height - GUTTER)] as Pt), GUTTER / 2));
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#FBF8F1' }}>
      {polys.map((poly, i) => {
        const since = frame - (appearAt[i] ?? 0);
        if (since < 0) return null;
        const p = spring({ frame: since, fps, config: { damping: 15, stiffness: 190, mass: 0.6 } });
        const xs = poly.map(q => q[0]), ys = poly.map(q => q[1]);
        const x0 = Math.min(...xs), y0 = Math.min(...ys), bw = Math.max(...xs) - x0, bh = Math.max(...ys) - y0;
        const art = scenes[panels[i]];
        const zoom = 1.04 + Math.min(since / fps, 10) * 0.012;
        const dir = i % 2 ? 1 : -1;
        const clip = `polygon(${poly.map(q => `${q[0]}px ${q[1]}px`).join(',')})`;
        return (
          <div key={i} style={{ position: 'absolute', inset: 0, opacity: Math.min(1, since / 4), transform: `translate(${(1 - p) * 40 * dir}px, ${(1 - p) * 18}px)` }}>
            <div style={{ position: 'absolute', inset: 0, clipPath: clip, overflow: 'hidden' }}>
              {art?.image && (
                <Img src={staticFile(art.image)} style={{
                  position: 'absolute', left: x0, top: y0, width: bw, height: bh, objectFit: 'cover',
                  objectPosition: art.focus ?? '50% 40%', transform: `scale(${zoom}) translateX(${dir * Math.min(since / fps, 10) * 2}px)`
                }} />
              )}
            </div>
            <svg width={width} height={height} style={{ position: 'absolute', inset: 0 }}>
              <polygon points={poly.map(q => q.join(',')).join(' ')} fill="none" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
            </svg>
          </div>
        );
      })}
    </div>
  );
};
