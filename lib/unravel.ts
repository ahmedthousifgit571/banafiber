import * as THREE from "three";
import { tale } from "@/content/tale";
import { COVER, photoTexture, THREADS, type Tex } from "./textures";
import { LIGHT, Yard } from "./yard";

/** The bag picture, measured in its own pixels. One cloth unit is half the width of the bag. */
const BAG = { w: 455, h: 821, x: 227, y: 603.5, unit: 224, rim: 389 };
const HX = 0.985, HY = 0.953, M = 44;
const TOP = (BAG.y - 10) / BAG.unit;
const VIEW = 1 / Math.tan((15 * Math.PI) / 180);
const PX = `vec2(${BAG.x}.+p.x*${BAG.unit}.,${BAG.y}-p.y*${BAG.unit}.)`;

export type Tale = {
  /** 0 shows the whole bag, 1 is close enough to count threads. */ zoom: number; tilt: number; tint: number; free: number;
  body: number; random: number; handle: number; back: number; stitch: number; follow: number; side: number; lift: number;
  pull: number; rows: number; cloth: number; part: number; gather: number; twist: number;
  farm: number; hung: number; gone: number; near: number;
  /** 1 while the bag lies on the sunlit floor. */ yard: number; /** 1 once it hangs from its thread. */ hang: number;
};
export const start = (): Tale => ({ zoom: 0, tilt: 0, tint: 0, free: 1, body: 1, random: 1, handle: 1, back: 1, stitch: 1, follow: 0, side: 0, lift: 0, pull: 0, rows: 1, cloth: 1, part: 0, gather: 0, twist: 0, farm: 0, hung: 0, gone: 0, near: 0, yard: 1, hang: 0 });

/**
 * A bag taken apart and made again. The same strands play every part:
 * woven cloth, loose fibre, a curtain, a rope, and the threads on the loom.
 */
export class Unravel {
  state = start();
  /** The arrival, played once: threads fly in and weave the bag. All 0 to 1. */
  play = { warp: 1, rows: 1, body: 1, handle: 1, stitch: 1, dolly: 1 };
  yard!: Yard;
  pointer = new THREE.Vector2();
  private r: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(30, 1, 0.8, 12);
  private photo!: THREE.ShaderMaterial; private yarn!: THREE.ShaderMaterial; private seam!: THREE.ShaderMaterial; private needle!: THREE.ShaderMaterial; private tail!: THREE.ShaderMaterial;
  private parts: THREE.ShaderMaterial[] = []; private strands!: THREE.Mesh; private half = 0; private quad!: THREE.Mesh; private stitches!: THREE.Mesh; private pin!: THREE.Mesh; private thread!: THREE.Mesh; private pieces: THREE.Mesh[] = [];
  private path: { x: number; y: number; a: number }[] = [];
  private a?: Tex; private b?: Tex; private bag?: Tex; private props: Tex[] = []; private dead = false;
  private raf = 0; private last = 0; private w = 1; private h = 1; private dpr = 1; private slow = 0; private T = 0;
  private p = new THREE.Vector2(); private m = { value: new THREE.Matrix4() }; private swing = 0; private speed = 0; private px = 0;

  constructor(canvas: HTMLCanvasElement, private low: boolean) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.r.setClearColor(0, 0); this.yard = new Yard(this.scene, this.m, low); this.build();
  }
  async load() {
    const alive = () => !this.dead;
    const names = ["floor", "leaf", "hank", "twine", "shuttle", "bag", "gobo"] as const, got = await Promise.all(names.map((n) => photoTexture({ file: `/story/${n === "floor" ? "floor.jpg" : `${n}.webp`}`, alt: "" }, this.r, alive)));
    this.props = got; this.bag = got[5]; got[6].t.colorSpace = THREE.NoColorSpace; got[6].t.needsUpdate = true; this.yard.maps(Object.fromEntries(names.map((n, i) => [n, got[i].t])) as Parameters<Yard["maps"]>[0]);
    for (const m of [...this.parts, this.yarn]) m.uniforms.uBag.value = this.bag.t;
    await this.r.compileAsync(this.scene, this.cam);
  }
  /** The photos come later in the story, so they load after the opening is on screen. */
  async more() {
    const alive = () => !this.dead;
    [this.a, this.b] = await Promise.all([photoTexture(tale.photos.farm, this.r, alive), photoTexture(this.low ? { ...tale.photos.hung, file: tale.photos.hung.small } : tale.photos.hung, this.r, alive)]);
    this.photo.uniforms.uA.value = this.a.t; this.photo.uniforms.uB.value = this.b.t; this.photo.uniforms.uRa.value = this.a.ratio; this.photo.uniforms.uRb.value = this.b.ratio;
  }
  private build() {
    const blend = { transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide } as const;
    const add = (g: THREE.BufferGeometry, m: THREE.Material, order: number) => { const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.renderOrder = order; this.scene.add(x); return x; };
    const OUT = `gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      gl_FragColor=vec4(gl_FragColor.rgb*a,a);`;

    // Photos, revealed and drawn away in strands
    this.photo = new THREE.ShaderMaterial({ ...blend,
      uniforms: { uA: { value: null }, uB: { value: null }, uRa: { value: 0.7 }, uRb: { value: 1.15 }, uScreen: { value: 1 }, uN: { value: 60 }, uFarm: { value: 0 }, uHung: { value: 0 }, uGone: { value: 0 }, uNear: { value: 0 }, uP: { value: this.p } },
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,1.,1.); }`,
      fragmentShader: /* glsl */ `varying vec2 vUv; uniform sampler2D uA,uB; uniform float uRa,uRb,uScreen,uN,uFarm,uHung,uGone,uNear; uniform vec2 uP; ${COVER} ${THREADS}
        void main(){ vec3 c=vec3(0.); float a=0.,e; vec3 t;
          if(uFarm>0.){ t=threads(vUv,uFarm,uN,e); if(t.x>.5){ vec2 q=cover(t.yz,uScreen,uRa); q=(q-vec2(.5,.62))*mix(1.,.8,uNear)+vec2(.5,.62)+uP*.007; if(uScreen>uRa) q.y+=.1; c=texture2D(uA,q).rgb*e; a=1.; } }
          if(uHung>0.){ t=threads(vUv,uHung,uN,e); if(t.x>.5){ vec2 q=cover(t.yz,uScreen,uRb); q=(q-vec2(.5,.7))*mix(.97,.86,uNear*uNear)+vec2(.5,.7)+uP*.01; if(uScreen>uRb) q.y+=.07; c=texture2D(uB,q).rgb*e; a=1.; } }
          if(uGone>0.){ t=threads(vUv,uGone,uN,e); if(t.x>.5) a=0.; else c*=e; }
          if(a<.5) discard; ${OUT} }`,
    });
    this.quad = add(new THREE.PlaneGeometry(2, 2), this.photo, 0);

    // Strands
    const F = this.low ? 6 : 9, S = this.low ? 240 : 340, N = M * 2 * F, g = new THREE.InstancedBufferGeometry(), pos = new Float32Array((S + 1) * 9), idx: number[] = [];
    // Three points across, the middle one raised, so strands cross like round things rather than flat tape
    for (let i = 0; i <= S; i++) { pos.set([i / S, -1, 0, i / S, 0, 1, i / S, 1, 0], i * 9); if (i < S) { const k = i * 3; idx.push(k, k + 1, k + 3, k + 1, k + 4, k + 3, k + 1, k + 2, k + 4, k + 2, k + 5, k + 4); } }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.instanceCount = N; this.half = N / 2;
    const id = new Float32Array(N * 4), sd = new Float32Array(N * 4); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < N; i++) { const y = Math.floor(i / F), k = y % M; id.set([y < M ? 0 : 1, (2 * k + 1) / M - 1, k, (i % F) / F], i * 4); sd.set([rnd(), rnd(), rnd(), rnd()], i * 4); }
    g.setAttribute("aId", new THREE.InstancedBufferAttribute(id, 4)); g.setAttribute("aSd", new THREE.InstancedBufferAttribute(sd, 4));
    this.yarn = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, blending: THREE.NoBlending, // drawn in order with the photos behind it
      uniforms: { uBag: { value: null }, uM: this.m, uAsp: { value: 1 }, uZ: { value: 1 }, uPull: { value: 0 }, uRows: { value: 1 }, uCloth: { value: 1 }, uPart: { value: 0 }, uGather: { value: 0 }, uTwist: { value: 0 }, uTint: { value: 0 }, uThick: { value: this.low ? 1.1 : 1 }, uRope: { value: 0 }, uWove: { value: 0 }, uWarp: { value: 1 }, uRun: { value: 4 }, uYard: { value: 1 }, ...this.yard.light },
      vertexShader: /* glsl */ `
        attribute vec4 aId,aSd; uniform sampler2D uBag; uniform mat4 uM; uniform float uT,uAsp,uZ,uPull,uRows,uCloth,uPart,uGather,uTwist,uTint,uThick,uRope,uWarp,uRun;
        varying vec3 vS,vF,vD; varying vec3 vC; varying float vV,vAO,vL,vG,vRow; varying vec2 vF2;
        const float M=${M}.,HX=${HX},HY=${HY},PI=3.14159265; const float R=.0182;
        float ss(float x){ x=clamp(x,0.,1.); return x*x*(3.-2.*x); }
        vec2 flat2; float slid;
        float taper(float y){ float k=smoothstep(-.80,-.955,y); return mix(.885,.978,(y/HY+1.)*.5)-.09*k*k; }
        vec3 cloth(float t, out float ao){
          float u=2.*t-1.; vec3 p; float ang=aId.w*6.28318+u*13.+aSd.y*.5+aId.z*1.7, A=R*.92;
          if(aId.x<.5){ float y=u*HY, j=((u+1.)*M-1.)*.5; float held=ss((uRows*(M+uRun)-j)/uRun)*(1.-ss(uPull*1.4)); float w=cos(PI*(j+aId.z))*held; p=vec3(aId.y*HX*taper(y),y+(1.-ss(uWarp*1.7-abs(aId.y)*.45-fract(aId.z*.618)*.25))*7.,w*A); ao=mix(.72,.5+.5*w,held); flat2=p.xy; p+=vec3(cos(ang),0.,sin(ang)*.6)*R*.74; slid=1.; }
          else { float d=mod(aId.z,2.)<.5?1.:-1.; slid=ss((uRows*(M+uRun)-aId.z)/uRun)*(1.-ss(uPull*1.7-fract(aId.z*.618)*.7)); float tp=HX*taper(aId.y*HY), x=u*tp+d*(1.-slid)*(2.1+uAsp/uZ); float i=((x/tp+1.)*M-1.)*.5; float w=-cos(PI*(i+aId.z))*step(abs(x),tp+.02); p=vec3(x,aId.y*HY+(1.-slid)*.05,w*A); ao=.5+.5*w; flat2=vec2(u*tp,p.y); p+=vec3(0.,cos(ang),sin(ang)*.6)*R*.74; }
          ao*=.7+.3*sin(ang); return p; }
        vec3 loose(float t){
          float fx=aId.y+(aId.w-.45)*2./M+(aSd.x-.5)*.05, y=(2.*t-1.)*1.95; float wv=sin(y*1.15+aSd.y*1.8+fx*2.+uT*.34)*.055+sin(y*2.4+aSd.z*9.-uT*.27)*.014+sin(y*.7+fx*3.+uT*.22)*.05;
          float k=ss(uPart*1.75-abs(fx)*.3-(1.-t)*.3-aSd.w*.1); float sg=fx<0.?-1.:1.;
          float x=mix(fx*uAsp*1.16+wv, sg*(uAsp*(.93+.5*abs(fx))+.03)+wv*.8, k); return vec3(x,y,(aSd.z-.5)*1.05); }
        vec3 rope(float t, out float ao){
          float y=(2.*t-1.)*1.95; float s=ss(uTwist*1.7-(1.-t)*.7); float ply=mod(aId.z,3.), r=mix(.34,.115,s); r*=1.+.05*sin(y*2.+uT*.4)*(1.-s);
          float th=ply*2.0944+y*7.*s+uT*.12+uTwist*4.; vec2 c=r*.56*vec2(cos(th),sin(th)); float ph=aSd.y*6.28318-y*11.*s; float hair=step(.965,aSd.w); float hv=.5+.5*sin(y*4.+aSd.x*40.);
          float rr=r*.54*pow(aSd.x,.36)+hair*(.008+.05*hv*hv); vec2 o=rr*vec2(cos(ph),sin(ph)); ao=mix(1.,smoothstep(.3,1.05,length(c+o)/r),s)*mix(.45,1.,smoothstep(-r,r,c.y+o.y));
          return vec3(uRope+c.x+o.x+sin(y*1.3+uT*.3)*.02*(1.-s),y,c.y+o.y); }
        vec3 P(float t, out float ao, out float cl){ float a1=1.,a2=1.; vec3 c=vec3(0.); if(uCloth>0.) c=(uM*vec4(cloth(t,a1),1.)).xyz; if(aId.x>.5||uCloth>=1.){ ao=a1; cl=1.; return c; }
          vec3 l=loose(t); float g=ss(uGather*1.5-aSd.x*.5); if(g>0.) l=mix(l,rope(t,a2),g); a2=mix(mix(.3,1.,smoothstep(-.55,.4,l.z)),a2,g);
          cl=ss(uCloth*1.5-abs(aId.y)*.35-aSd.w*.15); ao=mix(a2,a1,cl); return mix(l,c,cl); }
        void main(){ float ao,cl,b1,b2; float t=position.x; vec3 p=P(t,ao,cl); vec2 f=flat2; float sl=slid; vec3 q=P(t+.0025,b1,b2); vec3 D=normalize(q-p);
          vec4 mv=viewMatrix*vec4(p,1.); vec3 Dv=normalize(mat3(viewMatrix)*D), V=normalize(-mv.xyz), side=normalize(cross(Dv,V));
          float wL=.0056*(.55+.9*aSd.z)*mix(1.,1.45,uGather), wC=R*mix(.36,.5,aSd.z)*uZ*(uThick>1.?1.3:1.); float w=mix(wL*uThick,wC,cl); if(aId.x>.5&&sl<.002) w=0.;
          mv.xyz+=side*position.y*w+V*position.z*w*.95; gl_Position=projectionMatrix*mv;
          vec2 px=clamp(vec2(${BAG.x}.+f.x*${BAG.unit}.,${BAG.y}-f.y*${BAG.unit}.),vec2(16.,406.),vec2(438.,804.)); vec3 tex=texture2D(uBag,vec2(px.x/${BAG.w}.,1.-px.y/${BAG.h}.)).rgb;
          vec3 gold=mix(vec3(.36,.205,.075),vec3(.80,.60,.31),aSd.y*aSd.y*.7+aSd.x*.3); gold=mix(gold,vec3(.93,.80,.55),step(.9,aSd.z)*.6);
          vC=mix(gold,mix(tex*1.1,mix(gold,tex*1.7,.25),uTint),cl); vS=side; vF=V; vD=Dv; vV=position.y; vAO=ao; vL=t*mix(60.,220.,cl)+aSd.x*50.; vG=cl; vRow=(f.y/HY+1.)*.5; vF2=f; }`,
      fragmentShader: /* glsl */ `
        varying vec3 vS,vF,vD,vC; varying float vV,vAO,vL,vG,vRow; varying vec2 vF2; uniform float uWove,uYard; ${LIGHT}
        void main(){ if(uWove>0.&&vRow<uWove*1.06-.07) discard; // the finished cloth has taken over here
          vec3 V=normalize(vF), N=normalize(normalize(vS)*vV+V*sqrt(max(0.,1.-vV*vV))), D=normalize(vD), K=normalize(vec3(-.5,.62,.62));
          float d=max(dot(N,K),0.); vec3 H=normalize(K+V); float th=dot(D,H), sp=pow(sqrt(max(0.,1.-th*th)),60.)*(.35+.65*d);
          float grain=.86+.10*sin(vV*13.+sin(vL*.21)*1.6)+.05*sin(vV*29.+vL*.5); vec3 c=vC*vec3(1.1,1.,.82)*(d*1.2+.17)*grain; c+=vec3(1.,.78,.46)*sp*.13; c*=mix(.10,1.12,vAO); if(uYard>0.){ float g; vec3 L=sunlight(vF2,g); c*=mix(vec3(1.),L*1.15,uYard); }
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    });
    this.strands = add(g, this.yarn, 2);

    // The bag, in three pieces: back panel, front panel, handles. All share the cloth's own coordinates.
    const x0 = -BAG.x / BAG.unit, x1 = (BAG.w - BAG.x) / BAG.unit, y1 = BAG.y / BAG.unit, y0 = (BAG.y - BAG.h) / BAG.unit;
    const plane = () => { const p = new THREE.PlaneGeometry(x1 - x0, y1 - y0, 12, 24); p.translate((x0 + x1) / 2, (y0 + y1) / 2, 0); return p; };
    [1, 3, 5].forEach((order, i) => {
      const m = new THREE.ShaderMaterial({ ...blend,
        uniforms: { uBag: { value: null }, uM: this.m, uK: { value: 1 }, uRandom: { value: 1 }, uSwing: { value: 0 }, uPin: { value: TOP }, uYard: { value: 1 }, ...this.yard.light },
        vertexShader: /* glsl */ `uniform mat4 uM; uniform float uK,uSwing,uPin; varying vec2 vP;
          void main(){ vec3 p=position; vP=p.xy; ${["float e=1.-uK; float c=cos(e*.5),s=sin(e*.5); p.xy=mat2(c,s,-s,c)*p.xy; p.xy+=vec2(.035+e*3.6,.03+e*.7); p.z-=.03;", "p.z+=.05*(1.-p.x*p.x);", "float e=1.-uK; p.y+=e*4.6; p.x+=sin(e*5.)*.12;"][i]} float w=uPin>2.?p.y-uPin:max(p.y-uPin,0.); p.x+=uSwing*.05*w*w; gl_Position=projectionMatrix*viewMatrix*uM*vec4(p,1.); }`,
        fragmentShader: /* glsl */ `uniform sampler2D uBag; uniform float uK,uRandom,uYard; varying vec2 vP; ${LIGHT} float hash(float n){ return fract(sin(n*127.1)*43758.5453); }
          void main(){ vec2 p=vP, px=${PX}; vec4 t=texture2D(uBag,vec2(px.x/${BAG.w}.,1.-px.y/${BAG.h}.)); float a=t.a, rim=smoothstep(${BAG.rim - 1}.,${BAG.rim + 1}.,px.y); vec3 c=t.rgb;
          ${["a*=rim; c*=.4;", `a*=rim; float row=(p.y/${HY}+1.)*${M / 2}., id=floor(row); float th=mix(id/${M}.,hash(id)*.45,uRandom); a*=smoothstep(0.,mix(.05,.55,uRandom),uK*1.06-th);`, "a*=1.-rim; "][i]}
          float lit=.92+.22*smoothstep(1.1,-1.1,p.x*.8-p.y*.35-uP.x*.5); float g; vec3 L=sunlight(p,g); c*=mix(vec3(lit),L*1.06,uYard); if(a<.004) discard; ${OUT} }`,
      });
      this.parts.push(m); this.pieces.push(add(plane(), m, order));
    });
    // The thread it hangs from
    const line = new THREE.PlaneGeometry(0.03, 14); line.translate(1 / BAG.unit, TOP + 6.98, 0);
    const cord = new THREE.ShaderMaterial({ ...blend, uniforms: { uM: this.m, uK: { value: 1 }, uA: { value: 1 } }, vertexShader: `uniform mat4 uM; uniform float uK; varying vec3 vP; void main(){ vP=vec3(uv.x,position.y,0.); vec3 p=position; p.y+=(1.-uK)*4.6; gl_Position=projectionMatrix*viewMatrix*uM*vec4(p,1.); }`,
      fragmentShader: `varying vec3 vP; uniform float uA; void main(){ float v=vP.x*2.-1.; float s=.5+.5*sin(vP.y*110.+v*1.6); vec3 c=mix(vec3(.30,.18,.07),vec3(.80,.62,.34),s)*(1.-.5*v*v); float a=smoothstep(1.,.6,abs(v))*uA; ${OUT} }` });
    this.parts.push(cord); cord.uniforms.uBag = { value: null }; this.pieces.push(add(line, cord, 5));

    // The seam
    const at = (x: number, y: number) => [(x - BAG.x) / BAG.unit, (BAG.y - y) / BAG.unit], pts: number[][] = [], bend = (cx: number, cy: number, a: number, b: number) => { for (let i = 0; i <= 8; i++) { const k = a + ((b - a) * i) / 8; pts.push(at(cx + Math.cos(k) * 22, cy + Math.sin(k) * 22)); } };
    pts.push(at(13, 404), at(22, 560)); bend(56, 782, Math.PI, Math.PI / 2); bend(393, 782, Math.PI / 2, 0); pts.push(at(431, 560), at(441, 404), at(300, 401), at(150, 401), at(18, 402));
    const len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), total = len.reduce((a, b) => a + b, 0), count = Math.round(total / 0.054);
    for (let i = 0, k = 0, done = 0; i < count; i++) { const d = ((i + 0.5) / count) * total; while (k < len.length - 1 && d > done + len[k]) done += len[k++]; const f = (d - done) / len[k], A = pts[k], B = pts[k + 1]; this.path.push({ x: A[0] + (B[0] - A[0]) * f, y: A[1] + (B[1] - A[1]) * f, a: Math.atan2(B[1] - A[1], B[0] - A[0]) }); }
    const sg = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1) as unknown as THREE.InstancedBufferGeometry), sp = new Float32Array(count * 4); this.path.forEach((p, i) => sp.set([p.x, p.y, p.a + 0.16, i], i * 4));
    sg.setAttribute("aS", new THREE.InstancedBufferAttribute(sp, 4)); sg.instanceCount = count;
    this.seam = new THREE.ShaderMaterial({ ...blend, uniforms: { uM: this.m, uK: { value: 0 }, uYard: { value: 1 }, ...this.yard.light },
      vertexShader: `attribute vec4 aS; uniform mat4 uM; uniform float uK; varying vec2 vQ,vC; varying float vOn; void main(){ vC=aS.xy; vOn=clamp(uK-aS.w,0.,1.); vQ=position.xy*vec2(.05,.03); vec2 q=vQ; float c=cos(aS.z),s=sin(aS.z); q=mat2(c,s,-s,c)*q; gl_Position=projectionMatrix*viewMatrix*uM*vec4(aS.xy+q,.055,1.); if(vOn<=0.) gl_Position=vec4(2.); }`,
      fragmentShader: `varying vec2 vQ,vC; varying float vOn; uniform float uYard; ${LIGHT} float cap(vec2 p,float l,float r){ p.x-=clamp(p.x,-l,l); return length(p)-r; }
        void main(){ float w=fwidth(vQ.y)+.0002, l=.0155*vOn; float d=cap(vQ,l,.0062), sh=cap(vQ-vec2(.001,-.0032),l,.0068); float a1=smoothstep(w,-w,d), a2=smoothstep(.004+w,-.003,sh)*.62; vec3 t=mix(vec3(.55,.42,.24),vec3(1.,.93,.76),smoothstep(-.006,.004,vQ.y)); t*=.86+.14*sin(vQ.x*700.+vQ.y*500.); float a=a1+a2*(1.-a1); float g; vec3 L=sunlight(vC,g); vec3 c=t*mix(vec3(1.),L*.9,uYard)*a1/max(a,.001); ${OUT} }` });
    this.stitches = add(sg, this.seam, 4);
    const ng = new THREE.PlaneGeometry(0.62, 0.06);
    this.needle = new THREE.ShaderMaterial({ ...blend, uniforms: { uM: this.m, uN: { value: new THREE.Vector4() } },
      vertexShader: `uniform mat4 uM; uniform vec4 uN; varying vec2 vQ; void main(){ vQ=position.xy; float c=cos(uN.z),s=sin(uN.z); vec2 q=mat2(c,s,-s,c)*(vQ+vec2(.24,0.)); gl_Position=projectionMatrix*viewMatrix*uM*vec4(uN.xy+q,.09+uN.w,1.); }`,
      fragmentShader: `varying vec2 vQ; void main(){ float x=(vQ.x+.29)/.58; float r=.0105*smoothstep(-.02,.06,x)*smoothstep(1.0,.72,x); float w=fwidth(vQ.y)+.0002; float a=smoothstep(w,-w,abs(vQ.y)-r)*step(0.,x)*step(x,1.); float eye=smoothstep(-w,w,max(abs(vQ.x+.255)-.02,abs(vQ.y)-.0035)); a*=eye; float v=vQ.y/max(r,.001); vec3 c=mix(vec3(.16,.2,.22),vec3(.95,.98,1.),smoothstep(-.7,.55,v)*smoothstep(1.2,.5,v)); ${OUT} }` });
    this.pin = add(ng, this.needle, 7);
    const tg = new THREE.PlaneGeometry(1, 2, 40, 1); tg.translate(0.5, 0, 0);
    this.tail = new THREE.ShaderMaterial({ ...blend, uniforms: { uM: this.m, uA: { value: new THREE.Vector2() }, uB: { value: new THREE.Vector2() }, uC: { value: new THREE.Vector2() } },
      vertexShader: `uniform mat4 uM; uniform vec2 uA,uB,uC; varying vec2 vQ; void main(){ float t=position.x; vec2 p=mix(mix(uA,uC,t),mix(uC,uB,t),t), d=normalize(mix(uC-uA,uB-uC,t)+1e-5); p+=vec2(-d.y,d.x)*position.y*.0075; vQ=vec2(t,position.y); gl_Position=projectionMatrix*viewMatrix*uM*vec4(p,.08,1.); }`,
      fragmentShader: `varying vec2 vQ; void main(){ vec3 c=vec3(1.,.92,.74)*(1.-.5*vQ.y*vQ.y)*(.85+.15*sin(vQ.x*160.+vQ.y*2.)); float a=smoothstep(1.,.7,abs(vQ.y)); ${OUT} }` });
    this.thread = add(tg, this.tail, 6);
  }

  resize(w: number, h: number) { if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.dpr = Math.min(devicePixelRatio || 1, this.low ? 1.5 : 1.75); this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  /** Where the whole bag sits: lying on the floor first, hanging from a thread at the end. Upright screens keep it below the words. */
  private fit(hang: boolean) {
    const asp = this.w / this.h, short = this.h < 560;
    if (asp < 0.9) { const z = hang ? Math.min(0.6 * asp, 0.27) : Math.min(0.64 * asp, 0.29); return { z, x: 0, y: hang ? -0.65 + 0.955 * z : -0.14 }; }
    return hang ? { z: short ? 0.4 : 0.44, x: 0, y: (short ? 0.66 : 0.8) - TOP * (short ? 0.4 : 0.44) } : { z: 0.4, x: 0, y: -0.02 };
  }

  render(dt: number) {
    const s = this.state, I = this.play, asp = this.w / this.h, wide = asp >= 0.9, hung = s.hang > 0.5, f = this.fit(hung), y = this.yarn.uniforms, q = this.photo.uniforms;
    const e0 = { rows: Math.min(s.rows, I.rows), body: Math.min(s.body, I.body), handle: Math.min(s.handle, I.handle), stitch: Math.min(s.stitch, I.stitch), random: I.body < 1 ? 0 : s.random };
    this.T += dt; this.p.lerp(this.pointer, 1 - Math.exp(-dt * 3));
    // The bag hangs, so it swings like something with weight
    const push = (this.p.x - this.px) * 2.2; this.px = this.p.x; this.speed += (-this.swing * 14 - this.speed * 1.5) * dt - push * 0.6; this.swing += this.speed * dt; this.swing = Math.max(-0.5, Math.min(0.5, this.swing));
    const hang = (this.swing * 0.55 + Math.sin(this.T * 0.9) * 0.018) * s.free * s.hang;
    const z = f.z * Math.pow((wide ? 4.7 : 3.9) / f.z, s.zoom) * (1 + 0.42 * (1 - I.dolly)), M4 = this.m.value, A = new THREE.Matrix4();
    const n = Math.min(this.path.length - 1, Math.max(0, e0.stitch * this.path.length)), i = Math.floor(n), k = n - i, P = this.path[i], Q = this.path[Math.min(i + 1, this.path.length - 1)], e = k * k * (3 - 2 * k), nx = P.x + (Q.x - P.x) * e, ny = P.y + (Q.y - P.y) * e;
    const away = Math.min(1, s.zoom * 6), flat = hung ? 0 : 1 - Math.min(1, s.zoom * 1.6), turn = -0.13 * flat * (wide ? 1 : 0.6) + (hung ? 0 : (1 - I.dolly) * -0.16);
    // On the floor the middle of the whole bag, handles and all, sits in the middle of the screen
    const mid = 0.88 * z, bx0 = f.x + Math.sin(turn) * mid, by0 = f.y - Math.cos(turn) * mid;
    const cx = (hung ? f.x : bx0 * flat) + s.side * (wide ? asp * 0.4 : 0), cy = (hung ? f.y * (1 - away) : by0 * flat) + (wide ? 0 : 0.18 * Math.min(1, (1 - s.zoom) * 2)) * (hung ? away : 1 - flat) + s.side * (wide ? 0.06 : 0.2 + s.free * 0.26);
    const fx = (wide ? asp * 0.24 : 0) - nx * z, fy = (wide ? 0.04 : 0.24) - ny * z;
    M4.makeTranslation(cx + (fx - cx) * s.follow, cy + (fy - cy) * s.follow + s.lift * 2.4, 0);
    if (hung) { A.makeTranslation(0, TOP * z, 0); M4.multiply(A); A.makeRotationZ(hang); M4.multiply(A); A.makeRotationY(this.p.x * 0.16 * s.free); M4.multiply(A); A.makeTranslation(0, -TOP * z, 0); M4.multiply(A); }
    else { A.makeRotationFromEuler(new THREE.Euler(-this.p.y * 0.07 * flat - (1 - I.dolly) * 0.3, this.p.x * 0.085 * flat, turn)); M4.multiply(A); }
    A.makeRotationFromEuler(new THREE.Euler(-0.62 * s.tilt, 0.12 * s.tilt, 0.34 * s.tilt)); M4.multiply(A); A.makeScale(z, z, z); M4.multiply(A);
    const yard = this.yard; yard.visible = s.yard > 0; if (yard.visible) { yard.alpha = s.yard; yard.body = e0.body; yard.handle = e0.handle; yard.dive = Math.min(1, s.zoom * 1.7); yard.update(dt, this.T, this.p, wide, this.dpr); }

    this.cam.position.set(this.p.x * 0.16 * (hung ? 1 - s.free : 1 - flat), this.p.y * 0.1 * (hung ? 1 - s.free : 1 - flat), VIEW); this.cam.lookAt(0, 0, 0);
    y.uT.value = this.T; y.uWarp.value = I.warp; y.uRun.value = hung ? 4 : 13; // on arrival many threads fly in at once
    y.uYard.value = this.seam.uniforms.uYard.value = s.yard; y.uAsp.value = asp; y.uZ.value = z; y.uPull.value = s.pull; y.uRows.value = e0.rows; y.uCloth.value = s.cloth; y.uPart.value = s.part; y.uGather.value = s.gather; y.uTwist.value = s.twist; y.uTint.value = s.tint; y.uRope.value = wide ? asp * 0.24 : 0; y.uWove.value = e0.random > 0.5 ? 0 : e0.body;
    q.uScreen.value = asp; q.uN.value = Math.max(16, Math.round(this.w / 13)); q.uFarm.value = s.farm; q.uHung.value = s.hung; q.uGone.value = s.gone; q.uNear.value = s.near;
    const [back, front, top, cord] = this.parts; back.uniforms.uK.value = s.back; front.uniforms.uK.value = e0.body; front.uniforms.uRandom.value = e0.random; top.uniforms.uK.value = cord.uniforms.uK.value = e0.handle; cord.uniforms.uA.value = wide && this.h >= 560 ? 1 : 0.35; for (const m of [back, front, top]) { m.uniforms.uYard.value = s.yard; m.uniforms.uPin.value = hung ? TOP : 1; m.uniforms.uSwing.value = hung ? -this.speed * 0.22 * s.free : (this.swing * 1.5 + Math.sin(this.T * 0.8) * 0.03) * flat; }
    this.seam.uniforms.uK.value = e0.stitch * this.path.length;
    this.quad.visible = s.farm > 0 && s.gone < 1 && !!this.b; this.strands.visible = e0.body < 0.999; (this.strands.geometry as THREE.InstancedBufferGeometry).instanceCount = s.pull >= 1 || e0.rows <= 0 || s.cloth <= 0 ? this.half : this.half * 2; // cross threads only while there are any
    this.pieces[0].visible = s.back > 0.001 && e0.body > (hung ? 0.2 : 0.995); this.pieces[1].visible = e0.body > 0.001; this.pieces[2].visible = e0.handle > 0.001 && s.zoom < 0.9; this.pieces[3].visible = this.pieces[2].visible && hung; this.stitches.visible = e0.stitch > 0 && e0.body > 0.85;
    const sewing = e0.stitch > 0.002 && e0.stitch < 0.998; this.pin.visible = this.thread.visible = sewing && e0.body > 0.9;
    if (sewing) { let turn = Q.a - P.a; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); const a = P.a + turn * e + 0.2 + Math.sin(k * Math.PI) * 0.22, c = Math.cos(a), d = Math.sin(a); this.needle.uniforms.uN.value.set(nx, ny, a, Math.sin(k * Math.PI) * 0.03);
      const bx = nx - c * 0.015, by = ny - d * 0.015, L = this.path[Math.max(0, i - 1)]; this.tail.uniforms.uA.value.set(L.x, L.y); this.tail.uniforms.uB.value.set(bx, by); this.tail.uniforms.uC.value.set((L.x + bx) / 2 - Math.sin(P.a) * (0.16 + 0.1 * (1 - e)), (L.y + by) / 2 + Math.cos(P.a) * (0.16 + 0.1 * (1 - e))); }
    this.r.render(this.scene, this.cam);
  }
  start() {
    if (this.raf) return; this.last = performance.now();
    const loop = (now: number) => { this.raf = requestAnimationFrame(loop); const dt = Math.min((now - this.last) / 1000, 0.05); this.last = now;
      this.slow = this.slow * 0.96 + (dt > 0.026 ? 0.04 : 0); if (this.slow > 0.75 && this.dpr > 0.8) { this.dpr = Math.max(0.8, this.dpr * 0.82); this.slow = 0.2; this.r.setPixelRatio(this.dpr); this.r.setSize(this.w, this.h, false); }
      this.render(dt); };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  dispose() { this.dead = true; this.stop(); this.scene.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); for (const x of [this.a, this.b, ...this.props]) x?.t.dispose(); this.r.dispose(); }
}
