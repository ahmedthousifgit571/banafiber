import * as THREE from "three";

const rnd = (() => { let s = 77; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
type Tuft = { p: THREE.Vector3; v: THREE.Vector3; h: THREE.Vector3; q: THREE.Quaternion; w: THREE.Vector3; s: number; seed: number; coil: number; flex: number; tone: number };

/**
 * Tufts and small coils of fibre adrift in the dark. Every strand is drawn, lit by one warm lamp.
 * The pointer carries the lamp and stirs the air. Scrolling sends a draught through.
 */
export class Floss {
  /** Where the pointer is, -1 to 1 on each axis, and whether anyone is using it. */
  pointer = { x: 0.2, y: 0.25, on: false };
  /** A steady lean from tilting the phone. */
  lean = { x: 0, y: 0 };
  private r: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(35, 1, 0.1, 40);
  private mesh: THREE.InstancedMesh; private mat: THREE.ShaderMaterial; private look: THREE.InstancedBufferAttribute; private tufts: Tuft[] = [];
  private t = 0; private age = 99; private w = 1; private h = 1; private dpr = 1; private half = { x: 5, y: 3.2 }; private lamp = new THREE.Vector3(1, 1, 2.4); private last = { x: 0, y: 0 }; private wind = { x: 0, y: 0 }; private slow = 0;
  private m = new THREE.Matrix4(); private sc = new THREE.Vector3(); private dq = new THREE.Quaternion(); private ax = new THREE.Vector3();

  private over: CanvasRenderingContext2D | null;

  /** `front` is a second canvas for the nearest tufts, so words can sit between the two. */
  constructor(private canvas: HTMLCanvasElement, private front: HTMLCanvasElement, private low: boolean) {
    this.over = front.getContext("2d");
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" }); this.r.setClearColor(0, 0);
    const T = low ? 120 : 230, N = low ? 30 : 40, S = low ? 14 : 20;
    // One tuft: N strands, each a ribbon that always faces the viewer
    const pos: number[] = [], strand: number[] = [], idx: number[] = [];
    for (let i = 0; i < N; i++) {
      const a = rnd() * 6.2832, rad = Math.sqrt(rnd()), ph = rnd() * 6.2832, len = 0.62 + rnd() * 0.42;
      for (let j = 0; j <= S; j++) { const k = pos.length / 3; for (const side of [-1, 1]) { pos.push((j / S) * 2 - 1, side, len); strand.push(a, rad, ph, rnd()); } strand[strand.length - 1] = strand[strand.length - 5]; if (j < S) idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("strand", new THREE.Float32BufferAttribute(strand, 4)); g.setIndex(idx);
    this.look = new THREE.InstancedBufferAttribute(new Float32Array(T * 4), 4); this.look.setUsage(THREE.DynamicDrawUsage); g.setAttribute("look", this.look);
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uLamp: { value: this.lamp }, uPx: { value: 0.004 } },
      vertexShader: /* glsl */ `
        attribute vec4 strand, look; uniform float uT,uPx; varying vec3 vT,vP; varying float vSide,vA,vTone,vDeep,vSoft;
        vec3 at(float t,float len){
          float seed=look.x, a=strand.x, r=strand.y, ph=strand.z, u=abs(t);
          // a loose lock: pinched in the middle, frayed at both ends
          float x=t*len; float bend=(fract(seed*7.3)-.5)*1.5+look.y;
          vec3 c=vec3(x*.56, .56*bend*(x*x-.25)+.05*sin(x*3.+seed*30.), .16*sin(x*2.2+seed*17.));
          float fan=.022+(.09+.2*fract(seed*3.7))*pow(u,1.7); float th=a+x*(1.5+2.5*fract(seed*5.1));
          vec3 lock=c+vec3(0.,cos(th),sin(th))*r*fan+u*.03*vec3(0.,sin(x*8.+ph),cos(x*6.+ph*1.7))+u*u*.035*vec3(0.,sin(uT*1.1+ph+x*2.),cos(uT*.9+ph));
          // a small coil, like a hank off the reel
          float k=t*3.1416*(.86+.2*len)+ph*.35; float w=.045+.022*sin(k*2.+seed*9.); vec3 d=vec3(sin(k)*.8,-cos(k),0.);
          vec3 coil=d*(.34+.035*sin(k*3.+ph)+cos(a+k*2.)*r*w)+vec3(0.,0.,sin(a+k*2.)*r*w*1.6+.05*sin(k*2.+seed*6.)); coil+=smoothstep(.93,1.,u)*d*.16*sin(ph*3.);
          return mix(lock,coil,look.z); }
        void main(){
          float t=position.x,len=position.z; vec3 p=at(t,len),q=at(t+.02,len);
          mat4 M=modelViewMatrix*instanceMatrix; vec4 mv=M*vec4(p,1.); vec3 T=normalize((M*vec4(q-p,0.)).xyz); vec3 S=normalize(cross(T,normalize(-mv.xyz)));
          float d=-mv.z, size=length(instanceMatrix[0].xyz), taper=mix(smoothstep(1.,.72,abs(t)),1.,look.z*.6);
          float w=.0066*size*(.55+.8*strand.w)*(.3+.7*taper), px=uPx*d, blur=min(abs(d-9.6)*.0058*step(.6,abs(d-9.6)),.03), wide=max(w,px*.6)+blur;   // out of focus: wider and fainter
          vA=min(1.,pow(w/wide,.82))*fract(look.w)*1.02; vSoft=clamp(blur/wide*1.4,.35,1.); mv.xyz+=S*position.y*wide;
          vT=T; vP=mv.xyz; vSide=position.y; vTone=strand.w; vDeep=.45+.55*strand.y; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uLamp; varying vec3 vT,vP; varying float vSide,vA,vTone,vDeep,vSoft;
        void main(){
          vec3 T=normalize(vT),V=normalize(-vP),L=uLamp-vP; float dist=length(L); L/=dist;
          float tl=dot(T,L),dif=sqrt(max(0.,1.-tl*tl)); vec3 H=normalize(L+V); float th=dot(T,H),sp=pow(sqrt(max(0.,1.-th*th)),90.);
          vec3 K=normalize(vec3(-.5,.8,.35)); float tk=dot(T,K),key=sqrt(max(0.,1.-tk*tk));
          vec3 base=mix(vec3(.30,.145,.05),vec3(.80,.56,.29),vTone); float lamp=9.5/(1.+dist*dist*1.05);
          vec3 c=base*vDeep*(key*key*.105+.012)+base*vDeep*dif*lamp*vec3(1.,.8,.55)*.62+vec3(1.,.84,.58)*sp*lamp*.34; c+=vec3(.10,.24,.28)*pow(1.-abs(dot(T,V)),2.)*.05;
          c*=mix(.32,1.,smoothstep(16.5,9.,-vP.z)); c=c/(1.+c*.38);
          float a=vA*smoothstep(1.,1.-vSoft,abs(vSide)); if(a<.004) discard; gl_FragColor=vec4(c,a);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.InstancedMesh(g, this.mat, T); this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.scene.add(this.mesh); this.cam.position.z = 10;
    for (let i = 0; i < T; i++) this.tufts.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), h: new THREE.Vector3(rnd() * 2 - 1, rnd() < 0.6 ? (rnd() + rnd() + rnd() - 1.5) * 0.62 : rnd() * 2.2 - 1.1, i % 10 === 0 ? 2 + rnd() * 2.2 : -5.5 + rnd() * 6.3), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 6.3, rnd() * 6.3, rnd() * 6.3)), w: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5), s: 0.72 + rnd() * 0.62, seed: rnd(), coil: rnd() < 0.24 ? 1 : 0, flex: 0, tone: rnd() });
    this.settle();
  }
  private spanX(z: number) { return this.half.x * ((10 - z) / 10) + 0.8; }
  private spanY(z: number) { return this.half.y * ((10 - z) / 10); }
  /** The stream the tufts follow across the view. */
  private stream(o: Tuft, x: number) { const band = Math.abs(o.h.y) < 0.75 ? 1 : 0.35; return (o.h.y + band * 0.3 * Math.sin(x * 0.5 + this.t * 0.13)) * this.spanY(o.h.z); }
  private settle() { for (const o of this.tufts) { o.p.set(o.h.x * this.spanX(o.h.z), 0, o.h.z); o.p.y = this.stream(o, o.p.x); o.v.set(0, 0, 0); } }
  /** A pressed bale at the foot of the view bursts open. */
  burst() { this.age = 0; for (const o of this.tufts) { const a = rnd() * 6.2832, d = Math.sqrt(rnd()); o.p.set(Math.cos(a) * d * 1.1, -this.half.y * 0.92 + Math.sin(a) * d * 0.4, o.h.z * 0.12); o.v.set(o.h.x * this.spanX(o.h.z) * 1.7, 4.2 + rnd() * 5.2, o.h.z * 1.2); o.w.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(9); } }
  resize(w: number, h: number) { if (!w || !h || (w === this.w && h === this.h)) return; this.w = w; this.h = h; this.dpr = Math.min(devicePixelRatio || 1, this.low ? 1.5 : 1.75); this.size(); this.settle(); }
  private size() { this.r.setPixelRatio(this.dpr); this.r.setSize(this.w, this.h, false); this.front.width = this.w; this.front.height = this.h; this.cam.aspect = this.w / this.h; this.cam.updateProjectionMatrix(); this.half.y = 10 * Math.tan((35 * Math.PI) / 360); this.half.x = this.half.y * this.cam.aspect; this.mat.uniforms.uPx.value = (2 * Math.tan((35 * Math.PI) / 360)) / (this.h * this.dpr); }
  /** `draught` is how far the page moved since the last frame, in pixels. */
  render(dt: number, draught = 0, still = false) {
    this.t += dt; this.age += dt; const { half } = this, P = this.pointer, open = Math.min(1, this.age / 2.6);
    // Lamp: under the pointer, or wandering by itself
    const lx = P.on ? P.x : Math.sin(this.t * 0.31) * 0.62, ly = P.on ? P.y : 0.22 + Math.cos(this.t * 0.23) * 0.42, e = 1 - Math.exp(-dt * (P.on ? 5 : 1.1));
    this.lamp.x += (lx * half.x * 0.84 - this.lamp.x) * e; this.lamp.y += (ly * half.y * 0.84 - this.lamp.y) * e; this.lamp.z = -8.3;
    const gx = P.x - this.last.x, gy = P.y - this.last.y; this.last.x = P.x; this.last.y = P.y; const inv = dt > 0 ? 1 / dt : 0, cap = (n: number, m: number) => Math.max(-m, Math.min(m, n));
    this.wind.x += (cap(gx * inv * half.x, 16) - this.wind.x) * 0.35; this.wind.y += (cap(gy * inv * half.y, 16) - this.wind.y) * 0.35; const gust = cap(draught * 0.011, 0.9);
    if (!still) for (const o of this.tufts) {
      const X = this.spanX(o.p.z), near = (10 - o.p.z) / 10, home = this.stream(o, o.p.x), pull = 0.55 + 1.6 * (1 - open);
      const n1 = Math.sin(o.p.x * 0.8 + this.t * 0.35 + o.seed * 20), n2 = Math.cos(o.p.y * 0.9 - this.t * 0.28 + o.seed * 31);
      let ax = (0.2 + 0.16 * n2 - o.v.x) * 0.7 + this.lean.x * 0.9, ay = (home - o.p.y) * pull + 0.2 * n1 - o.v.y * (0.95 + (1 - open) * 1.1) + this.lean.y * 0.5, az = (o.h.z - o.p.z) * 1.1 - o.v.z * 1.2;
      if (open < 1) ax += (o.h.x * X - o.p.x) * 1.5 * (1 - open) - o.v.x * (1 - open);
      const dx = o.p.x - P.x * half.x * near, dy = o.p.y - P.y * half.y * near, d2 = dx * dx + dy * dy, f = P.on ? Math.exp(-d2 / 1.7) : 0;
      if (f > 0.01) { const d = Math.sqrt(d2) + 0.12; ax += f * (this.wind.x * 2.3 + (dx / d) * 1.5); ay += f * (this.wind.y * 2.3 + (dy / d) * 1.5); o.w.x += f * this.wind.y * dt * 5; o.w.y -= f * this.wind.x * dt * 5; o.w.z += f * (dx * this.wind.y - dy * this.wind.x) * dt * 3; }
      ay += gust * (14 / near) * (0.6 + 0.8 * o.seed); if (gust) o.w.z += gust * (o.seed - 0.5) * dt * 40;
      o.v.x += ax * dt; o.v.y += ay * dt; o.v.z += az * dt; o.p.addScaledVector(o.v, dt);
      if (o.p.x > X) o.p.x -= 2 * X; else if (o.p.x < -X) o.p.x += 2 * X;
      const sp = o.w.length(), slow = Math.exp(-dt * (sp > 0.5 ? 1.1 : 0)); o.w.multiplyScalar(slow); if (sp > 9) o.w.multiplyScalar(9 / sp); if (sp > 1e-4) { this.ax.copy(o.w).divideScalar(sp); this.dq.setFromAxisAngle(this.ax, sp * dt); o.q.premultiply(this.dq); }
      o.flex += (cap(o.v.y * 0.22, 0.8) - o.flex) * Math.min(1, dt * 4);
    }
    this.tufts.sort((a, b) => a.p.z - b.p.z);
    let cut = this.tufts.findIndex((o) => o.p.z > 1.2); if (cut < 0 || !this.over) cut = this.tufts.length; this.mat.uniforms.uT.value = this.t;
    if (this.over) { this.over.clearRect(0, 0, this.w, this.h); if (cut < this.tufts.length) { this.draw(cut, this.tufts.length); this.over.drawImage(this.canvas, 0, 0, this.w, this.h); } }
    this.draw(0, cut);
    // On a slow machine, draw fewer pixels, then fewer tufts
    if (dt > 0.03) this.slow++; else if (this.slow) this.slow -= 0.5; if (this.slow > 50) { this.slow = 0; if (this.dpr > 1) { this.dpr = Math.max(1, this.dpr - 0.35); this.size(); } else if (this.tufts.length > 80) this.tufts = this.tufts.filter((_, i) => i % 4); }
  }
  private draw(from: number, to: number) {
    for (let i = 0; i < to - from; i++) { const o = this.tufts[from + i], X = this.spanX(o.p.z), edge = Math.min(1, (X - Math.abs(o.p.x)) / 0.5), show = Math.min(1, this.age / 0.35) * edge; this.m.compose(o.p, o.q, this.sc.setScalar(o.s * (this.w < this.h ? 0.92 : 1))); this.mesh.setMatrixAt(i, this.m); this.look.setXYZW(i, o.seed, o.flex, o.coil, Math.max(0, show) * 0.98); }
    this.mesh.count = to - from;
    this.mesh.instanceMatrix.needsUpdate = true; this.look.needsUpdate = true; this.r.render(this.scene, this.cam);
  }
  dispose() { this.mesh.geometry.dispose(); this.mat.dispose(); this.r.dispose(); }
}
