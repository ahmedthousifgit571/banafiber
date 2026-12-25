import * as THREE from "three";
import type { Cloth } from "@/content/ranges";
const KIND = { plain: 0, twill: 1, knit: 2, leaf: 3 } as const;
/** 0 for the lightest cloth, 1 for the heaviest. */
const heft = (gsm: number) => Math.max(0, Math.min(1, Math.log2(gsm / 90) / Math.log2(800 / 90)));

/**
 * A length of cloth hanging in the air, woven in the shader. Its weight sets how it folds and moves:
 * light cloth flutters, heavy cloth hangs still. A new cloth is drawn across the old one thread by thread.
 */
export class ClothStage {
  private r: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(28, 1, 0.1, 40); private mesh: THREE.Mesh; private mat: THREE.ShaderMaterial;
  private w = 1; private h = 1; private t = 0; private dpr = 1; private slow = 0; private ripples = Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 99, 0)); private next = 0; private last = { x: 0, y: 0, on: false }; private wind = 0; private ray = new THREE.Raycaster(); private plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0); private box = { cx: 0, cy: 0, w: 1, h: 1 };
  constructor(canvas: HTMLCanvasElement, private list: Cloth[], private low: boolean) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" }); this.r.setClearColor(0, 0); this.cam.position.z = 10;
    this.mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, transparent: true,
      uniforms: { uT: { value: 0 }, uSize: { value: new THREE.Vector2(1, 1) }, uHeft: { value: 0 }, uWind: { value: 0 }, uRip: { value: this.ripples }, uMix: { value: 0 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uFeelA: { value: new THREE.Vector4() }, uFeelB: { value: new THREE.Vector4() } },
      vertexShader: /* glsl */ `
        uniform float uT,uHeft,uWind; uniform vec2 uSize; uniform vec4 uRip[6]; varying vec2 vUv; varying vec3 vN,vP; varying float vFold;
        float lift(vec2 q){
          float light=1.-uHeft, down=q.y; float n=mix(6.6,3.7,uHeft);
          float ph=q.x*n*6.2832+sin(down*2.1+1.3)*.7+uWind*down*1.2+sin(q.x*5.+1.)*1.5+sin(q.x*11.3+down*1.1)*.75;
          float a=mix(.17,.3,uHeft)*(.5+.5*down)*(.78+.42*sin(q.x*8.3+.6)*sin(q.x*3.1+2.));
          float s1=sin(ph); float z=a*(s1*(1.-.28*s1)+.3*sin(ph*2.+1.1+down)+.38*sin(ph*.5+2.+down*.8));
          z+=light*light*down*down*(.12*sin(down*8.-uT*2.3+q.x*6.)+.07*sin(q.x*13.+uT*1.7+down*3.));
          z+=down*down*(.03+.12*light)*sin(uT*.7+q.x*2.);
          for(int i=0;i<6;i++){ vec4 r=uRip[i]; if(r.z>5.) continue; vec2 d=(q-r.xy)*uSize; float l=length(d), age=r.z; z+=r.w*mix(1.,.16,uHeft)*sin(l*7.-age*mix(9.,4.5,uHeft))*exp(-l*.95)*exp(-age*mix(1.5,3.2,uHeft))*min(1.,age*9.); }
          return z; }
        vec3 at(vec2 q){ float light=1.-uHeft; vec3 p=vec3((q.x-.5)*uSize.x,(.5-q.y)*uSize.y,lift(q)); p.x+=q.y*q.y*(uWind*.35*(.25+light)+light*.09*sin(uT*.6)); p.y+=.05*light*q.y*sin(q.x*7.+uT*.9); return p; }
        void main(){ vUv=uv; vec2 q=vec2(uv.x,1.-uv.y); float e=.0035; vec3 p=at(q),px=at(q+vec2(e,0.)),py=at(q+vec2(0.,e)); vN=normalize(normalMatrix*normalize(cross(py-p,px-p))); vFold=p.z; vec4 mv=modelViewMatrix*vec4(p,1.); vP=mv.xyz; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uA,uB; uniform vec4 uFeelA,uFeelB; uniform vec2 uSize; uniform float uMix,uT; varying vec2 vUv; varying vec3 vN,vP; varying float vFold;
        float h1(float n){ return fract(sin(n*127.1)*43758.5453); } float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        // returns xy: tilt of the thread, z: shade, w: gap that lets light through
        vec4 weave(vec2 uv,float kind,float count){
          vec2 st=uv*uSize*count; float aa=smoothstep(.75,.22,max(fwidth(st.x),fwidth(st.y))); vec2 c=floor(st),f=fract(st)-.5; vec4 o;
          if(kind>1.5&&kind<2.5){ st=vec2(uv.x*uSize.x*count*.62,uv.y*uSize.y*count*.8); c=floor(st); float x=fract(st.x)-.5; float s=fract(st.y+abs(x)*1.25)-.5; float side=sign(x); float body=1.-smoothstep(.2,.5,abs(abs(x)-.25)*1.9); o=vec4(side*(.25-abs(x))*2.2+side*s*.5,s*1.5,.62+.38*body*(1.-abs(s)*1.1),.06); }
          else{ float over=kind>.5&&kind<1.5?step(1.5,mod(c.x+c.y,4.)):mod(c.x+c.y,2.); vec2 k=mix(vec2(f.x*2.,f.y*.7),vec2(f.x*.7,f.y*2.),over); float gap=smoothstep(.36,.5,abs(f.x))*smoothstep(.36,.5,abs(f.y)); o=vec4(k,1.-.24*dot(k,k)-.2*gap,gap); }
          float slub=h1(c.x+7.)*.4+h1(c.y*1.7+91.)*.4+h2(floor(vec2(c.x,c.y*.13+h1(c.x)*9.)))*.35; o.z*=.93+.13*slub; return vec4(o.xy*aa,mix(.86,o.z,aa),mix(.12,o.w,aa)); }
        float leaves(vec2 p){ float m=0.; for(int k=0;k<2;k++){ vec2 q=p*(k==0?1.15:1.6)+float(k)*vec2(3.7,1.9); vec2 id=floor(q); vec2 f=fract(q)-.5; float r=h2(id+float(k)*17.); if(r<.3) continue; float a=r*6.2832*2.; f+=(vec2(h2(id+3.),h2(id+9.))-.5)*.22; f=mat2(cos(a),-sin(a),sin(a),cos(a))*f; float y=f.y/.42,x=f.x/.42; if(abs(y)>1.) continue; float env=.5*pow(max(0.,1.-y*y),.8)*(1.-.45*y); float rib=fract((y+abs(x)*.75)*8.5); float leaf=smoothstep(env,env-.08,abs(x))*smoothstep(.12,.24,rib)*smoothstep(.98,.8,rib); leaf=max(leaf,smoothstep(.035,.012,abs(x))*step(abs(y),.97)); m=max(m,leaf*(.55+.45*h2(floor(p*70.)))); } return m; }
        void main(){
          vec3 N0=normalize(vN); if(!gl_FrontFacing) N0=-N0; vec3 V=normalize(-vP);
          // the new cloth is pulled across from the right, one weft thread at a time
          float row=floor(vUv.y*150.); float edge=1.12-uMix*1.24+(h1(row)-.5)*.1*sin(uMix*3.1416)*1.6; float b=smoothstep(edge-.004,edge+.004,vUv.x); vec4 feel=mix(uFeelA,uFeelB,step(.5,b)); vec3 tint=mix(uA,uB,b); float silk=feel.z*feel.z;
          vec4 w=weave(vUv,feel.x,feel.y); vec3 T=normalize(cross(vec3(0.,1.,0.),N0)),B=cross(N0,T); vec3 N=normalize(N0+(T*w.x+B*w.y)*.34*(1.-feel.z*.75));
          if(feel.x>2.5){ float l=leaves(vUv*uSize); tint=mix(tint,vec3(.19,.13,.055),l*.78); }
          vec3 L=normalize(vec3(-.78,.42,.42)),F=normalize(vec3(.8,.1,.5)); float d=dot(N,L); float dif=max(0.,d*.86+.14),fill=max(0.,dot(N,F))*.16;
          float occ=mix(.3,1.,smoothstep(-.36,.26,vFold)); vec3 H=normalize(L+V); float hemi=.5+.5*N.y;
          float wz=mix(w.z,.97,silk*.75); float sh=dif*occ; vec3 c=tint*wz*(sh*1.62+fill+.12*hemi*occ); c*=mix(vec3(1.04,.84,.66),vec3(1.),smoothstep(.02,.5,sh));
          c+=tint*(1.-feel.w)*pow(max(0.,-d*.6+.5),2.)*.24*(.5+w.w);                       // daylight through thin cloth
          c+=vec3(1.,.94,.86)*(feel.z*pow(max(0.,dot(N0,H)),9.)*.16+silk*(pow(max(0.,dot(N0,H)),60.)*.95+pow(max(0.,dot(N0,normalize(F+V))),40.)*.28))*occ;   // silk
          c+=tint*pow(1.-max(0.,dot(N0,V)),3.)*.3*(1.-feel.z);                                // soft bloom at the edges
          c*=1.-.3*smoothstep(.012,0.,abs(vUv.x-edge))*sin(uMix*3.1416);
          float hem=smoothstep(.0,.0025,vUv.y)*smoothstep(0.,.002,vUv.x)*smoothstep(1.,.998,vUv.x); c*=1.-.22*smoothstep(.028,.024,vUv.y)*smoothstep(.0,.004,vUv.y);
          gl_FragColor=vec4(c/(1.+c*.12),hem*(1.-(1.-feel.w)*w.w*.35));
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, low ? 150 : 240, low ? 70 : 110), this.mat); this.mesh.frustumCulled = false; this.scene.add(this.mesh); this.set(0);
  }
  private feel(c: Cloth, v: THREE.Vector4) { v.set(KIND[c.type], c.type === "knit" ? 27 : 44 - heft(c.gsm) * 23, c.silk, heft(c.gsm)); }
  private set(pos: number) {
    const N = this.list.length, k = Math.max(0, Math.min(N - 1, Math.floor(pos))), a = this.list[k], b = this.list[Math.min(N - 1, k + 1)], m = pos - k, u = this.mat.uniforms;
    u.uA.value.set(a.tint); u.uB.value.set(b.tint); this.feel(a, u.uFeelA.value); this.feel(b, u.uFeelB.value); u.uMix.value = m; const e = m * m * (3 - 2 * m); u.uHeft.value = heft(a.gsm) * (1 - e) + heft(b.gsm) * e;
  }
  resize(w: number, h: number, upright: boolean) {
    if (!w || !h) return; this.w = w; this.h = h; this.dpr = Math.min(devicePixelRatio || 1, this.low ? 1.6 : 1.75); this.size();
    const hy = 10 * Math.tan((14 * Math.PI) / 180), hx = (hy * w) / h, B = this.box;
    if (upright) { B.w = hx * 1.72; B.h = hy * (h < 700 ? 0.84 : 1.16); B.cx = 0; B.cy = hy * 1.06 - B.h / 2; } else { B.w = hx * 1.06; B.h = hy * 1.95; B.cx = hx * 0.4; B.cy = hy * 1.08 - B.h / 2; }
    this.mesh.position.set(B.cx, B.cy, 0); this.mat.uniforms.uSize.value.set(B.w, B.h);
  }
  private size() { this.r.setPixelRatio(this.dpr); this.r.setSize(this.w, this.h, false); this.cam.aspect = this.w / this.h; this.cam.updateProjectionMatrix(); }
  /** Pointer at x, y from -1 to 1. Brushing the cloth sends a ripple through it. */
  touch(x: number, y: number) {
    this.ray.setFromCamera(new THREE.Vector2(x, y), this.cam); const p = new THREE.Vector3(); if (!this.ray.ray.intersectPlane(this.plane, p)) return; const u = (p.x - this.box.cx) / this.box.w + 0.5, v = 0.5 - (p.y - this.box.cy) / this.box.h, L = this.last, d = Math.hypot((u - L.x) * this.box.w, (v - L.y) * this.box.h);
    if (!L.on) { this.last = { x: u, y: v, on: true }; return; } if (d < 0.32) return; this.wind += Math.max(-0.5, Math.min(0.5, (u - L.x) * 1.6)); this.last = { x: u, y: v, on: true }; if (u < -0.05 || u > 1.05 || v < 0 || v > 1.05) return;
    this.ripples[this.next].set(u, v, 0, Math.min(0.17, 0.06 + d * 0.1)); this.next = (this.next + 1) % 6;
  }
  render(pos: number, dt: number, push = 0) {
    this.t += dt; this.set(pos); this.wind += push; this.wind += (Math.sin(this.t * 0.35) * 0.12 - this.wind) * Math.min(1, dt * 1.7); this.ripples.forEach((r) => { r.z += dt; });
    const u = this.mat.uniforms; u.uT.value = this.t; u.uWind.value = this.wind; this.r.render(this.scene, this.cam);
    if (dt > 0.03) this.slow++; else if (this.slow) this.slow -= 0.5; if (this.slow > 50 && this.dpr > 1) { this.slow = 0; this.dpr = Math.max(1, this.dpr - 0.35); this.size(); }
  }
  dispose() { this.mesh.geometry.dispose(); this.mat.dispose(); this.r.dispose(); }
}
