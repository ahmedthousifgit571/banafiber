import * as THREE from "three";

/** Light keyed by hour of day. Values between keys are interpolated. */
type Key = {
  h: number; top: string; mid: string; low: string; fog: string; glow: string;
  sun: string; sunI: number; hemi: string; ground: string; hemiI: number;
  mist: number; lamp: number; star: number; exp: number;
};

const KEYS: Key[] = [
  { h: 5.2, top: "#16243f", mid: "#4a5578", low: "#a58a9c", fog: "#6a7390", glow: "#d79a92", sun: "#ff9d78", sunI: 0.0, hemi: "#8493bd", ground: "#26343a", hemiI: 1.15, mist: 1, lamp: 1, star: 0.5, exp: 1.05 },
  { h: 6.4, top: "#2f528c", mid: "#7d93ba", low: "#ffae78", fog: "#8f9fb5", glow: "#ffb072", sun: "#ffa463", sunI: 3.6, hemi: "#a9bfe0", ground: "#4a4f45", hemiI: 1.35, mist: 1, lamp: 0.55, star: 0, exp: 1.02 },
  { h: 8, top: "#3d78b8", mid: "#a3c6dd", low: "#eee5d3", fog: "#a9bfcc", glow: "#ffe9c2", sun: "#ffdfb4", sunI: 3.6, hemi: "#c2d9ee", ground: "#5a6248", hemiI: 1.45, mist: 0.65, lamp: 0, star: 0, exp: 1 },
  { h: 12, top: "#2a6db3", mid: "#8fbfe0", low: "#dbe8ec", fog: "#a8c4d4", glow: "#ffffff", sun: "#fff6e6", sunI: 4.1, hemi: "#cfe4f5", ground: "#69734f", hemiI: 1.4, mist: 0.25, lamp: 0, star: 0, exp: 0.96 },
  { h: 16, top: "#366fac", mid: "#a4c0d2", low: "#f0dcb8", fog: "#cdd3cf", glow: "#ffe4ad", sun: "#ffdca0", sunI: 3.8, hemi: "#c4d3e6", ground: "#676848", hemiI: 1.35, mist: 0.3, lamp: 0, star: 0, exp: 1 },
  { h: 17.8, top: "#40598f", mid: "#b89fae", low: "#ffb56e", fog: "#c9aba0", glow: "#ff9d4d", sun: "#ff9850", sunI: 3.2, hemi: "#a7a9d0", ground: "#5c4a40", hemiI: 1.25, mist: 0.45, lamp: 0.55, star: 0, exp: 1.03 },
  { h: 18.8, top: "#1f2f5c", mid: "#6c5f8c", low: "#d98a7a", fog: "#77708f", glow: "#e07f66", sun: "#ff7f55", sunI: 0.0, hemi: "#8a8fc4", ground: "#33333d", hemiI: 1.15, mist: 0.65, lamp: 1, star: 0.25, exp: 1.08 },
  { h: 20.2, top: "#0b1428", mid: "#1f2c45", low: "#43536b", fog: "#2f3d50", glow: "#5a6b84", sun: "#a9c1f0", sunI: 0.85, hemi: "#6f8ac2", ground: "#141c22", hemiI: 0.72, mist: 0.75, lamp: 1, star: 1, exp: 1.15 },
];

const COLORS = ["top", "mid", "low", "fog", "glow", "sun", "hemi", "ground"] as const;
const NUMS = ["sunI", "hemiI", "mist", "lamp", "star", "exp"] as const;
type C = (typeof COLORS)[number];
type N = (typeof NUMS)[number];

const parsed = KEYS.map((k) => ({
  ...k,
  c: Object.fromEntries(COLORS.map((n) => [n, new THREE.Color(k[n])])) as Record<C, THREE.Color>,
}));

export type Light = Record<C, THREE.Color> & Record<N, number> & { dir: THREE.Vector3; disc: THREE.Vector3 };

export const makeLight = (): Light =>
  ({
    ...Object.fromEntries(COLORS.map((n) => [n, new THREE.Color()])),
    ...Object.fromEntries(NUMS.map((n) => [n, 0])),
    dir: new THREE.Vector3(), disc: new THREE.Vector3(),
  }) as unknown as Light;

export function sampleHour(hour: number, rain: number, out: Light) {
  const h = Math.min(Math.max(hour, KEYS[0].h), KEYS[KEYS.length - 1].h);
  let i = 0;
  while (i < parsed.length - 2 && h > parsed[i + 1].h) i++;
  const a = parsed[i], b = parsed[i + 1];
  let t = (h - a.h) / (b.h - a.h);
  t = t * t * (3 - 2 * t);
  for (const n of COLORS) out[n].copy(a.c[n]).lerp(b.c[n], t);
  for (const n of NUMS) out[n] = a[n] + (b[n] - a[n]) * t;

  // Sun rises over the valley on the left and sets over it on the right.
  const day = (h - 6) / 12.4;
  const ang = Math.PI * day;
  out.disc.set(Math.cos(ang) * 0.75, Math.sin(ang) * 0.86, 0.62).normalize();
  if (h > 18.8) out.dir.set(-0.55, 0.7, 0.35).normalize();
  else out.dir.copy(out.disc).setY(Math.max(out.disc.y, 0.13)).normalize();

  if (rain > 0) {
    const grey = new THREE.Color("#5e6f7c");
    out.top.lerp(new THREE.Color("#46555f"), rain * 0.85);
    out.mid.lerp(grey, rain * 0.8);
    out.low.lerp(new THREE.Color("#8796a0"), rain * 0.75);
    out.fog.lerp(new THREE.Color("#74858f"), rain * 0.75);
    out.glow.lerp(grey, rain * 0.9);
    out.sunI *= 1 - rain * 0.85;
    out.star *= 1 - rain;
    out.mist = Math.max(out.mist, rain);
  }
}
