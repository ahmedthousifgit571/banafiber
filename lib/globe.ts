import * as THREE from "three";
import { gsap, reduced } from "./motion";
type LL = { lat: number; lon: number };
const at = ({ lat, lon }: LL, r = 1) => { const a = (lat * Math.PI) / 180, b = (lon * Math.PI) / 180; return new THREE.Vector3(Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)).multiplyScalar(r); };

/** A stitched globe. Land is short dashes of thread, routes are lines pulled between ports. */
export class Globe {
  private r: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20); private g = new THREE.Group();
  private dots!: THREE.ShaderMaterial; private arcs: { m: THREE.ShaderMaterial; k: { v: number } }[] = []; private marks: THREE.Vector3[] = [];
  rot = { x: 0.25, y: -1.1 }; private vel = 0; private drag = false; private raf = 0; private last = 0; private w = 1; private h = 1; private idle = 0;
  onFrame?: (project: (i: number) => { x: number; y: number; front: boolean }) => void;
  constructor(canvas: HTMLCanvasElement, origin: LL, ports: LL[]) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); this.scene.add(this.g);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.992, 64, 48), new THREE.ShaderMaterial({
      vertexShader: `varying vec3 n,v; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; v=-m.xyz; gl_Position=projectionMatrix*m; }`,
      fragmentShader: `varying vec3 n,v; void main(){ float f=1.-max(dot(normalize(n),normalize(v)),0.); vec3 l=normalize(vec3(-.5,.7,.6)); float d=max(dot(normalize(n),l),0.); vec3 c=mix(vec3(.006,.03,.04),vec3(.02,.10,.125),d)+vec3(.10,.32,.36)*pow(f,4.)*.8; gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` })); this.g.add(ball);
    this.marks = [origin, ...ports].map((p) => at(p, 1.005));
    ports.forEach((p) => {
      const a = at(origin), b = at(p), ang = a.angleTo(b), pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 60; i++) { const t = i / 60, s = Math.sin(ang), v = a.clone().multiplyScalar(Math.sin((1 - t) * ang) / s).add(b.clone().multiplyScalar(Math.sin(t * ang) / s)); pts.push(v.normalize().multiplyScalar(1.004 + Math.sin(Math.PI * t) * ang * 0.13)); }
      const m = new THREE.ShaderMaterial({ transparent: true, uniforms: { uT: { value: 0 }, uK: { value: 0 }, uIn: { value: 0 } },
        vertexShader: `varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `varying vec2 u; uniform float uT,uK,uIn; void main(){ if(u.x>uIn) discard; float tw=.6+.4*sin((u.x*150.+u.y*6.283)); float run=smoothstep(.12,0.,abs(fract(u.x-uT*.16)-.5)-.0)*uK; vec3 c=mix(vec3(.30,.36,.36),vec3(1.,.66,.26),uK)*tw+vec3(1.,.8,.5)*run*.9; gl_FragColor=vec4(c,mix(.55,1.,uK));
          #include <colorspace_fragment>
        }` });
      this.g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.0068, 7), m)); this.arcs.push({ m, k: { v: 0 } });
    });
  }
  async load() {
    const buf = new Int16Array(await (await fetch("/data/land.bin")).arrayBuffer()), n = buf.length / 2, p = new Float32Array(n * 3), s = new Float32Array(n);
    for (let i = 0; i < n; i++) { at({ lat: buf[i * 2] / 100, lon: buf[i * 2 + 1] / 100 }, 1.001).toArray(p, i * 3); s[i] = (Math.sin(i * 12.9898) * 43758.5453) % 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("s", new THREE.BufferAttribute(s, 1));
    this.dots = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uPx: { value: 1 } },
      vertexShader: `attribute float s; varying float f,vs; varying vec2 dir; uniform float uPx; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*position); f=dot(n,normalize(-m.xyz)); vs=abs(s); vec3 e=normalize(cross(vec3(0.,1.,0.),position)); vec4 q=projectionMatrix*modelViewMatrix*vec4(position+e*.01,1.); gl_Position=projectionMatrix*m; dir=normalize(q.xy/q.w-gl_Position.xy/gl_Position.w); gl_PointSize=uPx*(.85+.3*vs); }`,
      fragmentShader: `varying float f,vs; varying vec2 dir; void main(){ vec2 q=gl_PointCoord-.5; q.y=-q.y; float a=dot(q,dir), b=dot(q,vec2(-dir.y,dir.x)); float k=smoothstep(.5,.4,abs(a))*smoothstep(.17,.09,abs(b)); vec3 c=mix(vec3(.10,.075,.045),vec3(.30,.20,.10),vs)*(.7+.6*smoothstep(-.15,.12,b)); gl_FragColor=vec4(c,k*smoothstep(.05,.45,f));
        #include <colorspace_fragment>
      }` });
    this.g.add(new THREE.Points(g, this.dots));
  }
  reveal() { this.arcs.forEach((a, i) => gsap.to(a.m.uniforms.uIn, { value: 1, duration: reduced() ? 0 : 2, delay: i * 0.12, ease: "power2.inOut" })); }
  select(i: number, origin: LL, port: LL) {
    this.arcs.forEach((a, j) => gsap.to(a.m.uniforms.uK, { value: i === j ? 1 : 0, duration: 0.6 }));
    const m = at(origin).add(at(port)).normalize(); let y = -Math.atan2(m.x, m.z); const x = Math.asin(m.y) * 0.8; y += Math.round((this.rot.y - y) / 6.28319) * 6.28319; this.vel = 0; this.idle = -6;
    gsap.to(this.rot, { x, y, duration: reduced() ? 0 : 1.6, ease: "power3.inOut", overwrite: true });
  }
  grab(on: boolean) { this.drag = on; if (on) gsap.killTweensOf(this.rot); this.idle = -2; }
  move(dx: number, dy: number) { this.rot.y += dx * 0.005; this.rot.x = Math.min(Math.max(this.rot.x + dy * 0.004, -1.1), 1.1); this.vel = dx * 0.005; }
  resize(w: number, h: number) { if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.r.setPixelRatio(Math.min(devicePixelRatio, 2)); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.position.z = w / h > 1 ? 4.5 : 4.5 / Math.max(w / h, 0.5); this.cam.updateProjectionMatrix(); }
  start() { if (this.raf) return; this.last = performance.now(); const v = new THREE.Vector3(), o = new THREE.Vector3();
    const loop = (n: number) => { this.raf = requestAnimationFrame(loop); const dt = Math.min((n - this.last) / 1000, 0.05); this.last = n; this.idle += dt;
      if (!this.drag) { this.rot.y += this.vel; this.vel *= 0.94; if (this.idle > 0 && !reduced()) this.rot.y += dt * 0.05; }
      this.g.rotation.set(this.rot.x, this.rot.y, 0); this.g.updateMatrixWorld(); this.arcs.forEach((a) => { a.m.uniforms.uT.value += dt; });
      if (this.dots) this.dots.uniforms.uPx.value = (this.h * this.r.getPixelRatio() * 0.0215 * 4.5) / this.cam.position.z;
      this.r.render(this.scene, this.cam);
      this.onFrame?.((i) => { o.copy(this.marks[i]).applyMatrix4(this.g.matrixWorld); const front = o.dot(v.copy(this.cam.position).sub(o)) > 0.12; v.copy(o).project(this.cam); return { x: (v.x * 0.5 + 0.5) * this.w, y: (-v.y * 0.5 + 0.5) * this.h, front }; }); };
    this.raf = requestAnimationFrame(loop); }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  dispose() { this.stop(); this.g.traverse((x) => { const m = x as THREE.Mesh; m.geometry?.dispose?.(); (m.material as THREE.Material | undefined)?.dispose?.(); }); this.r.dispose(); }
}
