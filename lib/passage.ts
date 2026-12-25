import * as THREE from "three";
import { photos } from "@/content/photos";
import { COVER, photoTexture, THREADS, type Tex } from "./textures";

/**
 * The opening scene. A photo of a ship is overrun by thousands of fibres,
 * which spin into rope, then part to show the palms they came from.
 */
export class Passage {
  /** Driven by scroll. Each runs 0 to 1. */
  state = { zoom: 0, dark: 0, grow: 0, spin: 0, open: 0, reveal: 0, drift: 0 };
  intro = 1;
  pointer = new THREE.Vector2();
  private r: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  private bg!: THREE.ShaderMaterial;
  private rope!: THREE.ShaderMaterial;
  private mesh!: THREE.Mesh;
  private dead = false; private a?: Tex; private b?: Tex;
  private raf = 0; private last = 0; private w = 1; private h = 1; private dpr = 1; private slow = 0; private p = new THREE.Vector2();

  constructor(canvas: HTMLCanvasElement, private low: boolean) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.r.setClearColor("#071c24");
    this.build();
  }
  async load(progress: (p: number) => void) {
    this.a = await photoTexture(photos.wake, this.r, () => !this.dead); progress(0.45);
    this.b = await photoTexture(photos.palms, this.r, () => !this.dead); progress(0.8);
    this.bg.uniforms.uA.value = this.a.t; this.bg.uniforms.uB.value = this.b.t;
    await this.r.compileAsync(this.scene, this.cam);
    this.render(0.016); progress(1);
  }
  private build() {
    this.bg = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { uA: { value: null }, uB: { value: null }, uRa: { value: 1.9 }, uRb: { value: 1.9 }, uScreen: { value: 1 }, uT: { value: 0 }, uZoom: { value: 0 }, uDark: { value: 0 }, uReveal: { value: 0 }, uDrift: { value: 0 }, uN: { value: 60 }, uP: { value: this.p }, uIntro: { value: 1 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,1.,1.); }`,
      fragmentShader: /* glsl */ `varying vec2 vUv; uniform sampler2D uA,uB; uniform float uRa,uRb,uScreen,uT,uZoom,uDark,uReveal,uDrift,uN,uIntro; uniform vec2 uP; ${COVER} ${THREADS}
        float sn(vec2 p){ return sin(p.x+uT*.9)*sin(p.y*1.3-uT*.7)+.5*sin(p.x*2.3-uT*1.1+p.y*1.7); }
        vec3 sea(vec2 uv){
          float s=uScreen; if(uScreen<1.){ uv=vec2(1.-uv.y,uv.x); s=1./uScreen; }   // stand the ship upright on phones
          vec2 q=cover(uv,s,uRa); q=(q-vec2(.5,.5))*mix(1.,.6,uZoom)*mix(.86,1.,uIntro)+vec2(.5,.5)+uP*.008;
          float hull=smoothstep(.0,.03,min(min(q.x-.18,.83-q.x),min(q.y-.4,.605-q.y)));
          float wake=smoothstep(.35,.8,q.x)*smoothstep(.34,.0,abs(q.y-.5));
          vec2 d=vec2(sn(q*vec2(38.,60.)),sn(q.yx*vec2(52.,44.)+4.))*(.0011+.0016*wake)*(1.-hull); d.x+=wake*(1.-hull)*.0025*sin(q.x*46.-uT*3.4+q.y*30.);
          return texture2D(uA,q+d).rgb; }
        void main(){
          vec3 c=sea(vUv); vec3 deep=mix(vec3(.004,.018,.026),vec3(.02,.058,.07),smoothstep(1.,.0,length(vUv-vec2(.62,.62))));
          c*=mix(.62,1.,smoothstep(0.,.62,vUv.y)); c=mix(c,deep,uDark);
          float e; vec3 t=threads(vUv,uReveal,uN,e);
          if(t.x>.5){ vec2 q=cover(t.yz,uScreen,uRb); q=(q-.5)*mix(.82,.98,uDrift)+.5+uP*.006; vec3 p=texture2D(uB,q).rgb*1.12; p*=mix(.42,1.,smoothstep(0.,.75,vUv.y)); c=p*e; }
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.bg); quad.frustumCulled = false; quad.renderOrder = -1; this.scene.add(quad);

    const N = this.low ? 2600 : 6400, S = this.low ? 96 : 150;
    const g = new THREE.InstancedBufferGeometry(), pos = new Float32Array((S + 1) * 6), idx: number[] = [];
    for (let i = 0; i <= S; i++) { pos.set([i / S, -1, 0, i / S, 1, 0], i * 6); if (i < S) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.instanceCount = N;
    const seed = new Float32Array(N * 4), lay = new Float32Array(N * 3); let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < N; i++) { seed.set([rnd(), rnd(), rnd(), rnd()], i * 4); lay.set([i % 3, rnd() * 6.2832, Math.pow(rnd(), 0.32)], i * 3); }
    g.setAttribute("seed", new THREE.InstancedBufferAttribute(seed, 4)); g.setAttribute("lay", new THREE.InstancedBufferAttribute(lay, 3));
    this.rope = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { uT: { value: 0 }, uGrow: { value: 0 }, uSpin: { value: 0 }, uOpen: { value: 0 }, uW: { value: this.low ? 0.0125 : 0.0078 } },
      vertexShader: /* glsl */ `
        attribute vec4 seed; attribute vec3 lay; uniform float uT,uGrow,uSpin,uOpen,uW; varying vec3 vT,vN,vP; varying float vC,vTone,vAO,vCut,vSide,vSp;
        const float L=13.5;
        vec3 P(float t, out vec3 n, out float ao, out float spun){
          float x=(t-.5)*L; float s=clamp(uSpin*1.9-(x/L+.5)*.9,0.,1.); s=s*s*(3.-2.*s); spun=s;
          float th=x*1.02+lay.x*2.0944-uT*.05; vec2 C=.55*vec2(cos(th),sin(th));
          float ph=lay.y-x*1.18; float hair=step(.955,seed.w); float hv=.5+.5*sin(x*1.25+seed.x*40.); float rr=lay.z*.54+hair*(.03+.26*hv*hv*hv*hv); vec2 o=rr*vec2(cos(ph),sin(ph))+.014*vec2(sin(x*3.1+seed.y*40.),cos(x*2.7+seed.z*40.));
          vec3 rope=vec3(x,C+o); 
          vec3 loose=vec3(x+seed.z*1.5,(seed.x-.5)*8.5+sin(x*.42+seed.y*4.4+uT*.2)*1.35+sin(x*1.15+seed.z*9.+uT*.33)*.3+sin(x*2.3+seed.w*20.)*.07,(seed.y-.5)*6.5+cos(x*.41+seed.x*6.28+uT*.18)*1.1);
          loose.yz*=1.-.45*uSpin;
          vec3 p=mix(loose,rope,s);
          float side=seed.x>.5?1.:-1.; p.y+=side*uOpen*uOpen*(5.+seed.z*7.); p.z+=uOpen*(seed.y-.4)*5.; p.y+=sin(x*.6+seed.w*20.)*uOpen*1.2;
          n=normalize(mix(vec3(0.,.25,1.),vec3(0.,normalize(o+C*.35)),s)); ao=mix(1.,smoothstep(.34,1.02,length(C+o)),s); return p; }
        void main(){ vec3 n,n2; float ao,a2,sp,s2; float t=position.x; vec3 p=P(t,n,ao,sp), q=P(t+.004,n2,a2,s2); vec3 T=normalize(q-p);
          vec4 mv=viewMatrix*modelMatrix*vec4(p,1.); vec3 Tv=normalize((viewMatrix*modelMatrix*vec4(T,0.)).xyz); vec3 side=normalize(cross(Tv,normalize(-mv.xyz)));
          float taper=smoothstep(0.,.03,t)*smoothstep(1.,.97,t); mv.xyz+=side*position.y*uW*(.55+.9*seed.z)*taper*(1.+.35*sp);
          vT=Tv; vN=normalize((viewMatrix*modelMatrix*vec4(n,0.)).xyz); vP=mv.xyz; vTone=seed.y; vAO=ao; vC=t; vSide=position.y; vSp=sp; vCut=uGrow*1.5-seed.w*.5-t; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: /* glsl */ `
        varying vec3 vT,vN,vP; varying float vC,vTone,vAO,vCut,vSide,vSp;
        void main(){ if(vCut<0.) discard; vec3 T=normalize(vT),V=normalize(-vP),N=normalize(vN); vec3 K=normalize(vec3(-.45,.8,.55)),R=normalize(vec3(.8,.15,-.5));
          vec3 H=normalize(K+V); float th=dot(T,H); float sp=pow(sqrt(max(0.,1.-th*th)),70.); vec3 H2=normalize(R+V); float t2=dot(T,H2); float rim=pow(sqrt(max(0.,1.-t2*t2)),28.);
          float d=max(dot(N,K),0.)*.85+.15*sqrt(max(0.,1.-dot(T,K)*dot(T,K))); float edge=1.-.45*vSide*vSide;
          vec3 base=mix(vec3(.13,.05,.018),vec3(.50,.27,.095),vTone*vTone); base=mix(base,vec3(.74,.50,.24),step(.93,vTone)*.7);
          vec3 c=base*(d*2.1+.09)*edge; c+=vec3(1.,.8,.52)*sp*.5*(.3+d)+vec3(.18,.42,.5)*rim*.16; c*=mix(.09,1.,vAO);
          float pool=smoothstep(-3.2,2.4,vP.y+vP.x*.35); c*=mix(mix(.05,1.05,pool*pool)*mix(.10,1.,smoothstep(11.6,6.2,-vP.z)),mix(.42,1.,pool),vSp);
          c=c/(1.+c*.3); gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(g, this.rope); this.mesh.frustumCulled = false; this.scene.add(this.mesh);
  }
  resize(w: number, h: number) { if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.dpr = Math.min(devicePixelRatio || 1, this.low ? 1.5 : 1.75); this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; }
  render(dt: number) {
    const s = this.state, u = this.bg.uniforms, f = this.rope.uniforms; this.p.lerp(this.pointer, 1 - Math.exp(-dt * 3));
    u.uT.value += dt; f.uT.value += dt; u.uScreen.value = this.w / this.h; u.uN.value = Math.max(16, Math.round(this.w / 26));
    if (this.a) { u.uA.value = this.a.t; u.uRa.value = this.a.ratio; } if (this.b) { u.uB.value = this.b.t; u.uRb.value = this.b.ratio; }
    u.uZoom.value = s.zoom; u.uDark.value = s.dark; u.uReveal.value = s.reveal; u.uDrift.value = s.drift; u.uIntro.value = this.intro;
    f.uGrow.value = s.grow; f.uSpin.value = s.spin; f.uOpen.value = s.open;
    this.mesh.visible = s.grow > 0.001 && s.open < 0.995;
    const narrow = Math.max(0, 1.4 - this.cam.aspect);
    this.cam.position.set(-1.2 + s.spin * 2.4 + this.p.x * 0.35, this.p.y * 0.25, 8.6 - s.spin * 2.7 + narrow * 1.6);
    this.cam.up.set(-0.34 * s.spin - narrow * 0.5 * s.spin, 1, 0); this.cam.lookAt(0.4 + s.spin * 1.6, 0, 0); this.cam.updateProjectionMatrix();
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
  dispose() { this.dead = true; this.stop(); this.mesh.geometry.dispose(); this.rope.dispose(); this.bg.dispose(); this.a?.t.dispose(); this.b?.t.dispose(); this.r.dispose(); }
}
