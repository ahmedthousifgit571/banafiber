/** Shape of the hill. Downhill is +z. All units are metres. */
export type Plot = { id: number; x: number; z: number; rot: number };

export const PLOTS: Plot[] = [
  { id: 1, x: -34, z: 74, rot: 0.1 },
  { id: 2, x: 14, z: 70, rot: -0.08 },
  { id: 3, x: 56, z: 62, rot: -0.22 },
  { id: 4, x: -66, z: 42, rot: 0.24 },
  { id: 5, x: -20, z: 36, rot: 0.05 },
  { id: 6, x: 33, z: 31, rot: -0.12 },
  { id: 7, x: 78, z: 20, rot: -0.28 },
  { id: 8, x: 0, z: 0, rot: 0 },
  { id: 9, x: -52, z: 2, rot: 0.2 },
  { id: 10, x: 47, z: -12, rot: -0.16 },
  { id: 11, x: -18, z: -36, rot: 0.08 },
];

export const STEP = 1.15;
const sm = (a: number, b: number, v: number) => {
  const t = Math.min(Math.max((v - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

/** Smooth slope before terracing. Always falls as z grows. */
export function slope(x: number, z: number) {
  return (
    -0.215 * z +
    3.4 * Math.sin(x * 0.026 + 0.9) +
    1.5 * Math.sin(x * 0.061 + z * 0.018 + 2.1) +
    0.7 * Math.sin(x * 0.12 - z * 0.03) -
    Math.pow(Math.max(z - 95, 0), 1.35) * 0.16
  );
}

export function terrace(r: number) {
  const t = r / STEP;
  const f = Math.floor(t);
  return (f + sm(0.74, 1, t - f)) * STEP;
}

const padY = PLOTS.map((p) => terrace(slope(p.x, p.z)) + 0.05);
export const plotY = (id: number) => padY[PLOTS.findIndex((p) => p.id === id)];

/** Estate path: snakes from the stream to the ridge. */
export const pathX = (z: number) => 17 * Math.sin(z * 0.052 + 1.2) + 14 + z * 0.06;
export const onPath = (x: number, z: number) => Math.abs(x - pathX(z)) / Math.hypot(1, 17 * 0.052 * Math.cos(z * 0.052 + 1.2) + 0.06);

export function padDistance(x: number, z: number) {
  let best = 1e9, idx = 0;
  for (let i = 0; i < PLOTS.length; i++) {
    const p = PLOTS[i], c = Math.cos(p.rot), s = Math.sin(p.rot);
    const dx = x - p.x, dz = z - p.z;
    const lx = Math.abs(dx * c - dz * s), lz = Math.abs(dx * s + dz * c);
    const d = Math.hypot(Math.max(lx - 10.5, 0), Math.max(lz - 9, 0));
    if (d < best) { best = d; idx = i; }
  }
  return { d: best, i: idx };
}

export function height(x: number, z: number) {
  const base = terrace(slope(x, z));
  const { d, i } = padDistance(x, z);
  if (d > 5) return base;
  return padY[i] + (base - padY[i]) * sm(0.6, 5, d);
}

/** z where the smooth slope reaches height r at this x. */
export function solveZ(x: number, r: number) {
  let lo = -230, hi = 150;
  for (let i = 0; i < 26; i++) {
    const m = (lo + hi) / 2;
    if (slope(x, m) > r) lo = m; else hi = m;
  }
  return (lo + hi) / 2;
}

export function mulberry(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
