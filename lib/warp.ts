import * as THREE from "three";
import type { Photo } from "@/content/photos";
import { COVER, photoTexture, type Tex } from "./textures";

/**
 * A strip of full-screen photos. `pos` is where you are along it: 0 is the first photo, 1 the second,
 * and anything between is part-way through the weave. It has no timers, so it can be scrubbed,
 * reversed or stopped anywhere without a jump.
 */
export class WarpStage {
  private r: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.Camera(); private m: THREE.ShaderMaterial; private tex: Tex[] = [];
  private to = new THREE.Vector2(); private p = new THREE.Vector2(); private w = 0; private h = 0; private dead = false;
  constructor(canvas: HTMLCanvasElement) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    this.m = new THREE.ShaderMaterial({ depthTest: false, uniforms: { uA: { value: null }, uB: { value: null }, uRa: { value: 1.9 }, uRb: { value: 1.9 }, uK: { value: 0 }, uS: { value: 1 }, uN: { value: 40 }, uH: { value: 800 }, uP: { value: this.p }, uT: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
      fragmentShader: /* glsl */ `varying vec2 vUv; uniform sampler2D uA,uB; uniform float uRa,uRb,uK,uS,uN,uH,uT; uniform vec2 uP; ${COVER}
        vec3 pic(sampler2D t, vec2 uv, float r, float z){ vec2 q=cover(uv,uS,r); q=(q-.5)*z+.5+uP*.016+vec2(0.,.004*sin(uT*.25)); return texture2D(t,q).rgb; }
        void main(){
          if(uK<=0.){ gl_FragColor=vec4(pic(uA,vUv,uRa,.9),1.); }
          else {
            float id=floor(vUv.x*uN), fx=fract(vUv.x*uN);
            // neighbours follow one another in a wave, with a little irregularity, spreading from the middle
            float late=.15*(.5+.5*sin(id*.62))+.07*hash(id+3.)+.22*abs(vUv.x-.5)*2.;
            float p=clamp(uK*1.44-late,0.,1.); p=p*p*(3.-2.*p);
            float dir=mod(id,2.)<.5?1.:-1., cut=dir>0.?vUv.y:1.-vUv.y, aa=1.2/uH;
            float isNew=smoothstep(cut-aa,cut+aa,p*(1.+2.*aa)-aa), moving=4.*p*(1.-p);
            float sx=vUv.x+(fx-.5)*moving*.008;
            vec3 a=pic(uA,vec2(sx,vUv.y-dir*p*.26),uRa,.9-.08*uK), b=pic(uB,vec2(sx,vUv.y+dir*(1.-p)*.26),uRb,.98-.08*uK);
            vec3 c=mix(a,b,isNew); c*=mix(1.,.7+.3*sin(fx*3.14159),moving); c*=1.-.38*moving*exp(-abs(cut-p)*26.);
            gl_FragColor=vec4(c,1.); }
          #include <colorspace_fragment>
        }` });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m); q.frustumCulled = false; this.scene.add(q);
  }
  async load(list: Photo[]) { this.tex = await Promise.all(list.map((p) => photoTexture(p, this.r, () => !this.dead))); }
  point(x: number, y: number) { this.to.set(x, y); }
  resize(w: number, h: number) { if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.r.setPixelRatio(Math.min(devicePixelRatio, 1.5)); this.r.setSize(w, h, false); }
  render(pos: number, dt: number) {
    if (!this.tex.length) return;
    const n = this.tex.length, x = Math.min(Math.max(pos, 0), n - 1), i = Math.min(Math.floor(x), n - 1), A = this.tex[i], B = this.tex[Math.min(i + 1, n - 1)], u = this.m.uniforms;
    this.p.lerp(this.to, 1 - Math.exp(-dt * 3));
    u.uA.value = A.t; u.uB.value = B.t; u.uRa.value = A.ratio; u.uRb.value = B.ratio; u.uK.value = x - i; u.uT.value += dt; u.uS.value = this.w / this.h; u.uH.value = this.h; u.uN.value = Math.max(12, Math.round(this.w / 44));
    this.r.render(this.scene, this.cam);
  }
  dispose() { this.dead = true; this.tex.forEach((t) => t.t.dispose()); this.m.dispose(); this.r.dispose(); }
}
