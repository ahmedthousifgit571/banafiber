import * as THREE from "three";
import type { Photo } from "@/content/photos";

export type Tex = { t: THREE.Texture; ratio: number };
const idle = () => new Promise<void>((ok) => { if ("requestIdleCallback" in window) requestIdleCallback(() => ok(), { timeout: 1500 }); else setTimeout(ok, 60); });

/** Decodes off the main thread where the browser can, so scrolling never waits for a photo. */
async function fetchTexture(src: string) {
  const res = await fetch(src); if (!res.ok) throw new Error(`${res.status} ${src}`);
  const blob = await res.blob(), t = new THREE.Texture(); let size: { width: number; height: number };
  try { const b = await createImageBitmap(blob, { imageOrientation: "flipY" }); t.image = b; t.flipY = false; size = b; }
  catch { const i = new Image(), url = URL.createObjectURL(blob); i.src = url; await i.decode(); URL.revokeObjectURL(url); t.image = i; size = i; }
  t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = 4; t.needsUpdate = true;
  return { t, ratio: size.width / size.height };
}

/**
 * Loads the local copy first, then swaps in the full-size photo when it arrives.
 * Both are sent to the graphics card ahead of time, during a quiet moment, so the first use causes no stutter.
 */
export async function photoTexture(p: Photo, r: THREE.WebGLRenderer, alive: () => boolean = () => true): Promise<Tex> {
  const out: Tex = await fetchTexture(p.file); r.initTexture(out.t);
  if (p.remote) {
    // A tall screen crops a wide photo hard, so size by height as well as width
    const need = Math.max(innerWidth, innerHeight * 1.9) * Math.min(devicePixelRatio, 1.75), touch = matchMedia("(pointer: coarse)").matches;
    const w = need < 1250 ? 1200 : need < 2000 || touch ? 1920 : 2560;
    fetchTexture(`/_next/image?url=${encodeURIComponent(p.remote)}&w=${w}&q=85`).then(async (big) => {
      await idle(); if (!alive()) { big.t.dispose(); return; }
      r.initTexture(big.t); const old = out.t; out.t = big.t; out.ratio = big.ratio; setTimeout(() => old.dispose(), 500);
    }).catch(() => {});
  }
  return out;
}
export const COVER = /* glsl */ `
vec2 cover(vec2 uv, float screen, float img){ vec2 s = screen > img ? vec2(1., img/screen) : vec2(screen/img, 1.); return (uv-.5)*s+.5; }
float hash(float n){ return fract(sin(n*127.1)*43758.5453); }
`;
/** Threads: the screen is split into vertical warps that slide up or down, each on its own beat. */
export const THREADS = /* glsl */ `
vec3 threads(vec2 uv, float k, float n, out float edge){
  float id=floor(uv.x*n), fx=fract(uv.x*n); float d=hash(id+3.)*.38+abs(uv.x-.5)*.34; float p=clamp((k*1.72-d)/1.,0.,1.); p=p*p*(3.-2.*p); p=p*p*(3.-2.*p);
  float dir=mod(id,2.)<.5?1.:-1.; float cut=dir>0.?uv.y:1.-uv.y; float isNew=step(cut,p);
  float moving=4.*p*(1.-p); edge=mix(1.,.45+.55*sin(fx*3.1416),moving); edge*=1.-.5*moving*smoothstep(.05,0.,abs(cut-p));
  float shift=isNew>.5?(1.-p)*.22:-p*.22; return vec3(isNew, uv.x+(fx-.5)*moving*.012, uv.y+dir*shift); }
`;
