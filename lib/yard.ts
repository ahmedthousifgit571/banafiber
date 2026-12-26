import * as THREE from "three";

/**
 * The sunlit floor the story opens on: a banana leaf, raw fibre, twine and a shuttle, under moving leaf shadows.
 * Everything is measured in the bag's own units, so the camera can dive from here straight into the cloth.
 */
const SUN = "vec2(.52,-.42)";
/** Light through leaves, shared by everything on the floor. */
export const LIGHT = /* glsl */ `uniform sampler2D uGobo; uniform float uT,uSun; uniform vec2 uP;
  vec3 sunlight(vec2 p,out float g){
    float s=sin(uT*.42)*.5+sin(uT*.97+1.)*.22+sin(uT*2.3)*.06; vec2 a=p*.088+vec2(.31,.22)+uP*.012, b=p*.125+vec2(.62,.1)+uP*.02;
    float r=s*.055; a+=vec2(-a.y,a.x)*r+vec2(s*.018,0.); r=sin(uT*.61+2.)*.05+sin(uT*1.7)*.012; b+=vec2(-b.y,b.x)*r;
    float h=texture2D(uGobo,a).r, l=texture2D(uGobo,b).g; g=smoothstep(.12,.9,h)*mix(.42,1.,smoothstep(.1,.95,l));
    g*=smoothstep(0.,.9,uSun*2.4-(p.x*.075+p.y*.05+.75)); return mix(vec3(.235,.285,.40),vec3(1.36,1.16,.88),g)*mix(.35,1.,smoothstep(0.,.5,uSun)); }`;
const OUT = `gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  gl_FragColor=vec4(gl_FragColor.rgb*a,a);`;

type Spot = { x: number; y: number; r: number; s: number };
export type Thing = { name: "leaf" | "hank" | "twine" | "shuttle"; wide: Spot; tall: Spot; from: Spot; lift: number; h: number; reach: number; /** 0 to 1 as it arrives. */ e: number; dx: number; dy: number; dr: number; vx: number; vy: number; vr: number };
const thing = (name: Thing["name"], wide: Spot, tall: Spot, from: Spot, h: number, lift: number, reach: number): Thing => ({ name, wide, tall, from, h, lift, reach, e: 1, dx: 0, dy: 0, dr: 0, vx: 0, vy: 0, vr: 0 });
const SIZE = { leaf: [9.8, 3.5], hank: [2.7, 4.4], twine: [2.7, 2.2], shuttle: [3.4, 0.95], bag: [455 / 224, 821 / 224] } as const;

export class Yard {
  things: Thing[] = [
    thing("leaf", { x: 0.35, y: 0.75, r: 0.98, s: 1.22 }, { x: 0.1, y: 0.8, r: 1.28, s: 1.16 }, { x: -6, y: -7, r: -0.5, s: 0 }, 0.06, 1.2, 0),
    thing("hank", { x: -2.5, y: 2.12, r: 1.36, s: 0.62 }, { x: 1.32, y: 1.52, r: -0.42, s: 0.4 }, { x: -3.5, y: 5, r: 1.6, s: 0 }, 0.3, 1.6, 0.9),
    thing("twine", { x: 3.75, y: -0.42, r: 0.2, s: 0.92 }, { x: 1.5, y: -1.5, r: 0.35, s: 0.66 }, { x: 7, y: -2.5, r: -6.4, s: 0 }, 0.5, 0, 0.8),
    thing("shuttle", { x: -3.05, y: -0.28, r: 0.27, s: 0.92 }, { x: -0.95, y: -1.3, r: 0.4, s: 0.56 }, { x: -9, y: -3.4, r: 0.1, s: 0 }, 0.16, 0, 0.8),
  ];
  /** All 0 to 1. */
  sun = 1; focus = 1; gust = 1; alpha = 1; body = 1; handle = 1; dive = 0;
  readonly light = { uGobo: { value: null as THREE.Texture | null }, uT: { value: 0 }, uSun: { value: 1 }, uP: { value: new THREE.Vector2() } };
  private group = new THREE.Group(); private mats: { m: THREE.ShaderMaterial; t?: Thing; shade: boolean; near?: boolean }[] = [];
  private floor!: THREE.ShaderMaterial; private wisps: THREE.ShaderMaterial[] = []; private motes!: THREE.ShaderMaterial;
  private at = new THREE.Vector2(99, 99); private lag = new THREE.Vector2(99, 99); private vel = new THREE.Vector2(); private inv = new THREE.Matrix4(); private v3 = new THREE.Vector3(); private live = false;

  constructor(scene: THREE.Scene, private uM: { value: THREE.Matrix4 }, low: boolean) {
    scene.add(this.group); const blend = { transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide } as const;
    const add = (g: THREE.BufferGeometry, m: THREE.Material, order: number, points = false) => { const x = points ? new THREE.Points(g, m) : new THREE.Mesh(g, m); x.frustumCulled = false; x.renderOrder = order; this.group.add(x); };
    this.floor = new THREE.ShaderMaterial({ ...blend, uniforms: { ...this.light, uMap: { value: null }, uM, uA: { value: 1 }, uBlur: { value: 0 } },
      vertexShader: `uniform mat4 uM; varying vec2 vS; void main(){ vS=position.xy; gl_Position=projectionMatrix*viewMatrix*uM*vec4(position.xy,-.04,1.); }`,
      fragmentShader: `varying vec2 vS; uniform sampler2D uMap; uniform float uA,uBlur; ${LIGHT}
        void main(){ float g; vec3 L=sunlight(vS,g); vec3 c=texture2D(uMap,vS/12.6+.5,uBlur).rgb; c=c*c*vec3(1.72,1.22,1.05)+c*vec3(.20,.11,.09);
          float sheen=exp(-dot(vS-vec2(-2.4,2.2)-uP*1.6,vS-vec2(-2.4,2.2)-uP*1.6)*.13); c=c*L+vec3(1.,.72,.5)*sheen*(.012+.10*g)*(.6+c.r*1.6); float a=uA; ${OUT} }` });
    add(new THREE.PlaneGeometry(21, 15), this.floor, -20);

    const sprite = (name: keyof typeof SIZE, order: number, shade: boolean, t?: Thing, near = false) => {
      const [w, h] = SIZE[name], pad = shade ? 1.3 : 1, m = new THREE.ShaderMaterial({ ...blend, name,
        uniforms: { ...this.light, uMap: { value: null }, uM, uPos: { value: new THREE.Vector4(0, 0, 0, 1) }, uH: { value: 0 }, uA: { value: 1 }, uBlur: { value: 0 }, uK: { value: new THREE.Vector2(1, 1) } },
        vertexShader: `uniform mat4 uM; uniform vec4 uPos; uniform float uH,uT; varying vec2 vS,vQ; varying float vF;
          void main(){ vec2 q=position.xy*${pad.toFixed(2)}; vQ=q+.5; q*=vec2(${w.toFixed(3)},${h.toFixed(3)}); float z=uH*.8; vF=0.;
            ${name === "leaf" ? "float e=abs(position.y)*2.; float w=sin(q.x*1.7+uT*1.25)*.5+sin(q.x*3.9-uT*2.1+position.y*5.)*.25; vF=w*e; q.y+=w*e*.05; z+=(w*.5+.5)*e*.14;" : ""}
            float c=cos(uPos.z),s=sin(uPos.z); q=mat2(c,s,-s,c)*q*uPos.w+uPos.xy; ${shade ? `q+=${SUN}*(uH+.05); z=0.;` : ""} vS=q; gl_Position=projectionMatrix*viewMatrix*uM*vec4(q,z,1.); }`,
        fragmentShader: shade
          ? `varying vec2 vS,vQ; varying float vF; uniform sampler2D uMap; uniform float uH,uA,uBlur; uniform vec2 uK; ${LIGHT}
            float al(vec2 q,float l){ return textureLod(uMap,clamp(q,0.,1.),l).a*step(-.12,q.x)*step(q.x,1.12)*step(-.12,q.y)*step(q.y,1.12); }
            void main(){ float g; sunlight(vS,g); float l=2.6+uH*4.5+uBlur; float d=.004+uH*.030; float a=0.; for(int i=0;i<6;i++){ float t=float(i)*1.0472+.4; a+=al(vQ+vec2(cos(t),sin(t))*d*vec2(1.,${(w / h).toFixed(2)}),l); } a/=6.;
              a*=mix(uK.x,uK.y,smoothstep(.50,.54,vQ.y)); a*=uA*(.40+.42*g); gl_FragColor=vec4(vec3(.05,.012,.02)*a,a); }`
          : `varying vec2 vS,vQ; varying float vF; uniform sampler2D uMap; uniform float uA,uBlur; ${LIGHT}
            void main(){ float g; vec3 L=sunlight(vS,g); vec4 t=texture2D(uMap,vQ,uBlur); float a=t.a*uA; if(a<.004) discard; vec3 c=t.rgb; ${name === "leaf" ? "c=c*(1.+vF*.22)*vec3(.92,1.,.8); L=mix(L,L*vec3(.9,1.08,.8),.6); L+=vec3(.10,.16,.02)*g;" : ""} c*=L${near ? "*.5" : ""}; ${OUT} }` });
      add(new THREE.PlaneGeometry(1, 1, name === "leaf" ? 60 : 1, name === "leaf" ? 12 : 1), m, order); this.mats.push({ m, t, shade, near }); return m;
    };
    const [leaf, hank, twine, shuttle] = this.things;
    sprite("leaf", -18, true, leaf); sprite("leaf", -17, false, leaf);
    for (const [i, t] of [hank, shuttle, twine].entries()) { sprite(t.name, -14 + i * 2, true, t); sprite(t.name, -13 + i * 2, false, t); }
    sprite("bag", -8, true); sprite("leaf", 12, false, undefined, true);

    // Loose strands that lift when something passes
    const S = 14, n = low ? 46 : 84, pos: number[] = [], idx: number[] = []; for (let i = 0; i <= S; i++) { pos.push(i / S, -1, 0, i / S, 1, 0); if (i < S) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    let q = 91; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647, seed = new Float32Array(n * 4), base = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { seed.set([rnd(), rnd(), rnd(), rnd()], i * 4); base.set([(rnd() - 0.5) * 11.5, (rnd() - 0.5) * 7.5 + 0.8], i * 2); }
    [true, false].forEach((shade) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.instanceCount = n; g.setAttribute("aSd", new THREE.InstancedBufferAttribute(seed, 4)); g.setAttribute("aB", new THREE.InstancedBufferAttribute(base, 2));
      const m = new THREE.ShaderMaterial({ ...blend, uniforms: { ...this.light, uM, uA: { value: 1 }, uAt: { value: this.lag }, uVel: { value: this.vel }, uGust: { value: 1 } },
        vertexShader: `attribute vec4 aSd; attribute vec2 aB; uniform mat4 uM; uniform float uT,uGust; uniform vec2 uAt,uVel; varying vec2 vS; varying float vV,vR;
          void main(){ float t=position.x; vec2 d=aB-uAt; float f=exp(-dot(d,d)*.9); float in1=clamp(uGust*1.7-aSd.y*.7,0.,1.); in1=1.-pow(1.-in1,3.); vec2 b=aB+normalize(d+1e-4)*f*.42+uVel*f*.16; b+=vec2(-(1.-in1)*(8.+aSd.x*5.),sin((1.-in1)*5.+aSd.z*6.)*1.4*(1.-in1));
            float a=aSd.x*6.283+(1.-in1)*7.+f*(aSd.z-.5)*2.4+sin(uT*(.7+aSd.y)+aSd.w*9.)*.07; float L=.35+aSd.z*.75, k=(aSd.y-.5)*2.6+sin(uT*1.1+aSd.x*9.)*.12; float u=t-.5; float th=a+k*u*2.; vec2 p=b+L*vec2(cos(a)*u-sin(a)*k*u*u*.8,sin(a)*u+cos(a)*k*u*u*.8); float h=.03+.10*aSd.w*(1.-4.*u*u)+f*.25+(1.-in1)*.6;
            p+=vec2(-sin(th),cos(th))*position.y*(${shade ? ".014" : ".0072"})*(1.-pow(abs(u)*2.,4.)); ${shade ? `p+=${SUN}*h;` : ""} vS=p; vV=position.y; vR=aSd.y; gl_Position=projectionMatrix*viewMatrix*uM*vec4(p,${shade ? "0." : "h"},1.); }`,
        fragmentShader: `varying vec2 vS; varying float vV,vR; uniform float uA; ${LIGHT} void main(){ float g; vec3 L=sunlight(vS,g); ${shade ? "float a=(1.-abs(vV))*.6*(.3+.7*g)*uA; gl_FragColor=vec4(vec3(.05,.01,.02)*a,a);" : `vec3 c=mix(vec3(.50,.32,.13),vec3(.92,.74,.42),vR)*L*(1.-.35*vV*vV); float a=smoothstep(1.,.6,abs(vV))*uA; ${OUT}`} }` });
      this.wisps.push(m); add(g, m, shade ? -16 : -15); });

    // Dust in the light
    const k = low ? 26 : 54, mp = new Float32Array(k * 3); for (let i = 0; i < k * 3; i++) mp[i] = rnd(); const mg = new THREE.BufferGeometry(); mg.setAttribute("position", new THREE.BufferAttribute(mp, 3));
    this.motes = new THREE.ShaderMaterial({ ...blend, uniforms: { ...this.light, uM, uA: { value: 1 }, uDpr: { value: 1 } },
      vertexShader: `uniform mat4 uM; uniform float uDpr; varying float vO; ${LIGHT} void main(){ vec3 r=position; vec2 p=vec2(fract(r.x+uT*(.006+.008*r.z)+sin(uT*.2+r.y*9.)*.01)-.5,fract(r.y+uT*(.005+.006*r.x))-.5)*vec2(13.,8.)+vec2(0.,.8); float g; sunlight(p,g); vO=g*(.25+.75*r.z)*(.6+.4*sin(uT*(1.+r.x*2.)+r.y*20.)); gl_Position=projectionMatrix*viewMatrix*uM*vec4(p,.5+r.z*1.6,1.); gl_PointSize=uDpr*(1.6+7.*r.z*r.z*r.z); }`,
      fragmentShader: `varying float vO; uniform float uA; void main(){ float d=length(gl_PointCoord-.5)*2.; float o=smoothstep(1.,.0,d); gl_FragColor=vec4(vec3(1.,.86,.62)*o*o*vO*.55*uA,0.); }` });
    add(mg, this.motes, 13, true);
  }
  maps(m: Record<"floor" | "leaf" | "hank" | "twine" | "shuttle" | "bag" | "gobo", THREE.Texture>) { this.floor.uniforms.uMap.value = m.floor; this.light.uGobo.value = m.gobo; for (const x of this.mats) x.m.uniforms.uMap.value = m[x.m.name as "leaf"]; }
  /** The pointer, -1 to 1 across the screen. */
  poke(x: number, y: number, asp: number) { this.v3.set(x * asp, y, 0).applyMatrix4(this.inv.copy(this.uM.value).invert()); this.at.set(this.v3.x, this.v3.y); if (!this.live) { this.lag.copy(this.at); this.live = true; } }
  set visible(on: boolean) { this.group.visible = on; }
  get visible() { return this.group.visible; }

  update(dt: number, time: number, tilt: THREE.Vector2, wide: boolean, dpr: number) {
    const L = this.light; L.uT.value = time; L.uSun.value = this.sun; L.uP.value.copy(tilt);
    // Anything the pointer passes gets a push, then settles back
    const px = this.lag.x, py = this.lag.y; this.lag.lerp(this.at, 1 - Math.exp(-dt * 11)); const vx = (this.lag.x - px) / Math.max(dt, 0.004), vy = (this.lag.y - py) / Math.max(dt, 0.004); this.vel.lerp(new THREE.Vector2(Math.max(-6, Math.min(6, vx)), Math.max(-6, Math.min(6, vy))), 1 - Math.exp(-dt * 8));
    const blur = (1 - this.focus) * 5 + this.dive * 3;
    for (const t of this.things) { const h = wide ? t.wide : t.tall; if (t.reach) { const ox = h.x + t.dx - this.lag.x, oy = h.y + t.dy - this.lag.y, f = Math.exp(-(ox * ox + oy * oy) / (t.reach * t.reach * h.s)) * dt; t.vx += this.vel.x * f * 9; t.vy += this.vel.y * f * 9; t.vr += (ox * this.vel.y - oy * this.vel.x) * f * -5; }
      t.vx += (-t.dx * 20 - t.vx * 4.2) * dt; t.vy += (-t.dy * 20 - t.vy * 4.2) * dt; t.vr += (-t.dr * 16 - t.vr * 3.4) * dt; t.dx += t.vx * dt; t.dy += t.vy * dt; t.dr += t.vr * dt; }
    for (const { m, t, shade, near } of this.mats) { const u = m.uniforms; u.uA.value = this.alpha; u.uBlur.value = blur;
      if (t) { const h = wide ? t.wide : t.tall, k = 1 - t.e; (u.uPos.value as THREE.Vector4).set(h.x + (t.from.x - h.x) * k + t.dx, h.y + (t.from.y - h.y) * k + t.dy, h.r + t.from.r * k + t.dr, h.s * (1 + t.lift * k * 0.25)); u.uH.value = t.h + t.lift * k; }
      else if (near) { (u.uPos.value as THREE.Vector4).set(wide ? 7.0 : 2.9, wide ? 4.0 : 4.6, -2.5 + Math.sin(time * 0.55) * 0.035 + Math.sin(time * 1.3) * 0.012 - (1 - this.focus) * 0.5, wide ? 1.05 : 0.7); u.uH.value = 1.5; u.uBlur.value = 4.6 + blur; }
      else if (shade) { u.uH.value = 0.3; (u.uPos.value as THREE.Vector4).set(0.5 / 224, (603.5 - 410.5) / 224, 0, 1); (u.uK.value as THREE.Vector2).set(this.body, Math.max(0, this.handle * 3 - 2)); } }
    this.floor.uniforms.uA.value = this.alpha; this.floor.uniforms.uBlur.value = blur * 0.8; for (const w of this.wisps) { w.uniforms.uA.value = this.alpha * (1 - this.dive); w.uniforms.uGust.value = this.gust; }
    this.motes.uniforms.uA.value = this.alpha * this.focus; this.motes.uniforms.uDpr.value = dpr;
  }
}
