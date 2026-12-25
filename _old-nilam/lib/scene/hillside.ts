import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { plots, type HouseType } from "@/content/site";
import { makeLight, sampleHour } from "./hours";
import { houseMeshes } from "./house";
import { FOG, NOISE, makeMaterials, shared } from "./materials";
import { PLOTS, STEP, height, mulberry, onPath, padDistance, plotY, slope, solveZ } from "./terrain";

export type Shot = { p: [number, number, number]; t: [number, number, number]; fov: number };
export type Quality = "high" | "low";

const HY = plotY(8);

/** Camera positions the hero scroll travels through, in order. */
const FLIGHT: Shot[] = [
  { p: [-27, 23.5, -70], t: [9, 9.5, 20], fov: 40 },
  { p: [-34, 13.5, -13], t: [2, HY + 1, 9], fov: 40 },
  { p: [-6, HY + 14, 11], t: [0, HY + 1, 0.5], fov: 44 },
  { p: [-0.2, HY + 6.2, 2.3], t: [0, HY + 0.8, -2.2], fov: 56 },
  { p: [-0.5, HY + 2.05, 1.95], t: [0.35, HY + 1.75, -6], fov: 66 },
  { p: [0, HY + 7, 1.2], t: [0, HY + 0.2, -0.9], fov: 58 },
  { p: [3, HY + 62, 26], t: [4, HY, 13], fov: 44 },
  { p: [6, 208, 56], t: [6, 0, 21], fov: 38 },
  { p: [6, 212, 56], t: [6, 0, 21], fov: 38 },
];
const RAIN: Shot[] = [
  { p: [1.45, HY + 1.85, 4.15], t: [-0.6, HY + 1.75, -3], fov: 60 },
  { p: [0.9, HY + 1.6, 3.5], t: [-0.3, HY + 1.95, -3], fov: 58 },
];
export const STILLS: Record<HouseType, Shot> = {
  "one-court": { p: [21, HY + 6, 25], t: [0, HY + 2.1, -0.5], fov: 38 },
  "two-court": { p: [-38, plotY(5) + 17, 64], t: [-20, plotY(5) + 0.6, 36.5], fov: 38 },
  ridge: { p: [2.5, 0, -10], t: [-18.5, 0, -36.5], fov: 37 },
};

export class Hillside {
  hour = 6.7;
  hourOverride: number | null = null;
  flight = 0;
  plan = 0;
  rain = 0;
  mode: "flight" | "rain" = "flight";
  rainT = 0;
  selected: number | null = null;
  pointer = new THREE.Vector2();
  /** Skip camera easing, for visitors who prefer reduced motion. */
  snap = false;
  onFrame?: (h: Hillside) => void;

  readonly renderer: THREE.WebGLRenderer;
  readonly camera = new THREE.PerspectiveCamera(36, 1, 0.12, 1400);
  private scene = new THREE.Scene();
  private light = makeLight();
  private sun = new THREE.DirectionalLight("#fff", 1);
  private hemi = new THREE.HemisphereLight("#fff", "#000", 1);
  private lamp = new THREE.PointLight("#ff9a4a", 0, 16, 1.6);
  private sky!: THREE.ShaderMaterial;
  private sea!: THREE.ShaderMaterial;
  private ridgeMat!: THREE.ShaderMaterial;
  private drops!: THREE.LineSegments;
  private glows: THREE.Sprite[] = [];
  private marker!: THREE.Mesh;
  private title!: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  /** 0 = name hidden behind the ridges, 1 = fully risen. */
  rise = 1;
  private raf = 0;
  private last = 0;
  private smooth = { hour: 6.7, flight: 0, px: 0, py: 0 };
  private pathP: THREE.CatmullRomCurve3;
  private pathT: THREE.CatmullRomCurve3;
  private w = 1;
  private h = 1;
  private dpr = 1;
  private slow = 0;
  private quality: Quality;
  private tmp = new THREE.Vector3();
  private tgt = new THREE.Vector3();

  constructor(canvas: HTMLCanvasElement, quality: Quality = "high") {
    this.quality = quality;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.pathP = new THREE.CatmullRomCurve3(FLIGHT.map((s) => new THREE.Vector3(...s.p)), false, "catmullrom", 0.35);
    this.pathT = new THREE.CatmullRomCurve3(FLIGHT.map((s) => new THREE.Vector3(...s.t)), false, "catmullrom", 0.35);

    const s = quality === "high" ? 2048 : 1024;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(s, s);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.06;
    this.lamp.position.set(0, HY + 2.4, -0.4);
    this.scene.add(this.sun, this.sun.target, this.hemi, this.lamp);
  }

  /** Builds the world in steps so the loader can keep moving. */
  async build(onProgress: (p: number) => void = () => {}) {
    const mats = makeMaterials();
    const steps = [
      () => this.buildSky(), () => this.buildGround(mats.ground), () => this.buildTea(mats.tea),
      () => this.buildTrees(mats.canopy, mats.wood), () => this.buildHouses(mats), () => this.buildRain(),
    ];
    for (let i = 0; i < steps.length; i++) {
      steps[i](); onProgress(((i + 1) / steps.length) * 0.8);
      await new Promise((r) => setTimeout(r, 30));
    }
    await this.renderer.compileAsync(this.scene, this.camera);
    onProgress(1);
  }

  private buildSky() {
    const u = {
      ...shared, uTop: { value: this.light.top }, uMid: { value: this.light.mid }, uLow: { value: this.light.low },
      uStar: { value: 0 }, uDisc: { value: this.light.disc }, uSunC: { value: this.light.sun },
    };
    this.sky = new THREE.ShaderMaterial({
      uniforms: u, side: THREE.BackSide, depthWrite: false,
      vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
      fragmentShader: `varying vec3 vD; uniform vec3 uTop,uMid,uLow,uGlow,uFogC,uDisc,uSunC; uniform float uStar,uTime,uMist; ${NOISE}
        void main(){ vec3 d=normalize(vD); float y=max(d.y,0.);
          vec3 c=mix(uLow,uMid,smoothstep(0.,.2,y)); c=mix(c,uTop,smoothstep(.12,.75,y));
          float s=max(dot(d,uDisc),0.); c=mix(c,uGlow,pow(s,5.)*.5*(1.-smoothstep(0.,.55,y)));
          c+=uSunC*(pow(s,420.)*1.2+pow(s,40.)*.16)*(1.-uStar);
          vec2 q=d.xz/(d.y+.16); float cl=fbm(vec3(q*vec2(1.1,2.1)+uTime*.006,uTime*.01));
          float band=smoothstep(.02,.14,d.y)*(1.-smoothstep(.45,.9,d.y));
          c=mix(c,mix(uLow,uSunC,.18+.3*pow(s,3.)),smoothstep(.52,.78,cl)*band*.62*(1.-uStar*.7));
          vec3 g=floor(d*210.); float st=step(.9972,h31(g))*smoothstep(.1,.4,d.y); c+=st*uStar*(.5+.5*sin(uTime*2.+h31(g+3.)*40.));
          c=mix(uFogC,c,smoothstep(-.03,.07,d.y+.02*fbm(vec3(q*2.,1.))));
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), this.sky);
    dome.frustumCulled = false; dome.renderOrder = -10;
    this.scene.add(dome);

    // Far ridges, one mesh with depth stored per vertex
    this.ridgeMat = new THREE.ShaderMaterial({
      uniforms: { ...shared, uShade: { value: new THREE.Color() } }, side: THREE.DoubleSide,
      vertexShader: `attribute float depth; varying float vDepth; varying vec3 vW; void main(){ vDepth=depth; vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying float vDepth; varying vec3 vW; uniform vec3 uFogC,uGlow,uSunDir,uShade; uniform float uMist; ${NOISE}
        void main(){ vec3 d=normalize(vW-cameraPosition); float s=pow(max(dot(d,uSunDir),0.),6.); vec3 f=mix(uFogC,uGlow,s*.7);
          float n=fbm(vW*vec3(.045,.08,.045)); vec3 c=mix(uShade*(.7+.7*n),f,vDepth);
          c=mix(f,c,smoothstep(-30.,-2.+34.*vDepth+uMist*14.,vW.y));
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const pos: number[] = [], dep: number[] = [], idx: number[] = [];
    const layers = [[230, 24, 0.3, 3], [350, 44, 0.52, 8], [520, 74, 0.7, 15], [780, 118, 0.84, 23]];
    for (const [r, hgt, fogged, seed] of layers) {
      const n = 220, b = pos.length / 3;
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 1.5 - Math.PI * 0.25;
        const v = 0.5 + 0.28 * Math.sin(a * 3.1 + seed) + 0.17 * Math.sin(a * 7.3 + seed * 2) + 0.07 * Math.sin(a * 17 + seed) + 0.03 * Math.sin(a * 41 + seed * 3) + 0.016 * Math.sin(a * 93);
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        pos.push(x, -60, z, x, -30 + hgt * v * 1.25, z); dep.push(fogged, fogged);
        if (i < n) idx.push(b + i * 2, b + i * 2 + 1, b + i * 2 + 2, b + i * 2 + 1, b + i * 2 + 3, b + i * 2 + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("depth", new THREE.Float32BufferAttribute(dep, 1));
    g.setIndex(idx);
    const ridges = new THREE.Mesh(g, this.ridgeMat); ridges.frustumCulled = false;
    this.scene.add(ridges);

    // Mist lying in the valley
    this.sea = new THREE.ShaderMaterial({
      uniforms: { ...shared, uSea: { value: 0 } }, transparent: true, depthWrite: false,
      vertexShader: `varying vec3 vW; void main(){ vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec3 vW; uniform float uTime,uMist,uClear; uniform vec3 uFogC,uGlow,uSunDir; ${NOISE}
        void main(){ vec3 d=normalize(vW-cameraPosition); float s=pow(max(dot(d,uSunDir),0.),5.);
          float n=fbm(vec3(vW.xz*.017+vec2(uTime*.012,0.),uTime*.014)); float n2=fbm(vec3(vW.xz*.05-vec2(uTime*.02,0.),3.));
          float a=smoothstep(.3,.68,n*.75+n2*.3)*smoothstep(78.,150.,vW.z+n*50.)*uMist*(1.-uClear);
          vec3 c=mix(uFogC*1.06,uGlow*1.12,s*.7)*(.86+.3*n2); gl_FragColor=vec4(c,a*.85);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    for (let i = 0; i < 4; i++) {
      const sg = new THREE.PlaneGeometry(900, 420); sg.rotateX(-Math.PI / 2); sg.translate(i * 40 - 60, -20 + i * 1.7, 250);
      const m = new THREE.Mesh(sg, this.sea); m.renderOrder = 5 + i; m.frustumCulled = false; this.scene.add(m);
    }
  }

  private buildGround(mat: THREE.Material) {
    const hi = this.quality === "high";
    const nx = hi ? 420 : 260, nz = hi ? 520 : 320, W = 330, z0 = -200, z1 = 215;
    const pos = new Float32Array((nx + 1) * (nz + 1) * 3), uv = new Float32Array((nx + 1) * (nz + 1) * 2), idx: number[] = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i, x = (i / nx - 0.5) * W, z = z0 + (j / nz) * (z1 - z0);
      pos.set([x, height(x, z), z], k * 3);
      const pad = padDistance(x, z).d;
      uv.set([1 - THREE.MathUtils.smoothstep(onPath(x, z), 1, 1.5), 1 - THREE.MathUtils.smoothstep(pad, 1.2, 2.6)], k * 2);
      if (i < nx && j < nz) idx.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true;
    this.scene.add(m);
  }

  private buildTea(mat: THREE.Material) {
    const hi = this.quality === "high", rnd = mulberry(7);
    const near: THREE.Matrix4[] = [], far: THREE.Matrix4[] = [];
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const dx = hi ? 1.32 : 1.9;
    for (let lv = -26; lv < 44; lv++) for (let row = 0; row < 3; row++) {
      const r = (lv + 0.1 + row * 0.235) * STEP;
      let zPrev = solveZ(-150, r);
      for (let x = -150; x < 150; x += dx) {
        const z = solveZ(x + dx, r), ang = Math.atan2(z - zPrev, dx); const zz = zPrev; zPrev = z;
        if (zz < -192 || zz > 128) continue;
        if (padDistance(x, zz).d < 2.6 || onPath(x, zz) < 1.75 || rnd() < 0.012) continue;
        e.set((rnd() - 0.5) * 0.1, -ang + (rnd() - 0.5) * 0.25, 0); q.setFromEuler(e);
        const s = 0.9 + rnd() * 0.24;
        m.compose(new THREE.Vector3(x, height(x, zz) - 0.04, zz + (rnd() - 0.5) * 0.12), q, new THREE.Vector3((hi ? 1 : 1.4) * s, (0.88 + rnd() * 0.24), s * 0.9));
        const c = Math.hypot(x + 14, zz - 12) < 24;
        (c ? near : far).push(m.clone());
      }
    }
    const bush = (ws: number, hs: number) => {
      const g = new THREE.SphereGeometry(1, ws, hs, 0, Math.PI * 2, 0, Math.PI * 0.58);
      const p = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i));
        const lump = 1 + 0.07 * Math.sin(a * 5 + 1) + 0.05 * Math.sin(a * 9 + y * 6);
        p.setXYZ(i, p.getX(i) * 0.94 * lump, y > 0 ? Math.pow(y, 0.55) * 0.78 + 0.05 * Math.sin(a * 4 + y * 7) : y * 0.5, p.getZ(i) * 0.69 * lump);
      }
      g.computeVertexNormals();
      return g;
    };
    for (const [list, geo] of [[near, bush(hi ? 18 : 12, hi ? 10 : 6)], [far, bush(hi ? 9 : 7, hi ? 5 : 4)]] as [THREE.Matrix4[], THREE.BufferGeometry][]) {
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((mx, i) => im.setMatrixAt(i, mx));
      im.receiveShadow = true; im.castShadow = list === near; im.frustumCulled = false;
      this.scene.add(im);
    }
  }

  private buildTrees(canopy: THREE.Material, wood: THREE.Material) {
    const rnd = mulberry(21), spots: THREE.Matrix4[] = [];
    let guard = 0;
    while (spots.length < 74 && guard++ < 4000) {
      const x = (rnd() - 0.5) * 250, z = -110 + rnd() * 235;
      if (padDistance(x, z).d < 4.5 || onPath(x, z) < 3) continue;
      if (z < 0 && x > -46 && x < 4 && z > -80) continue; // keep the opening view clear
      if (Math.hypot(x + 20, z - 4) < 22) continue;
      const s = 0.75 + rnd() * 0.6;
      spots.push(new THREE.Matrix4().compose(new THREE.Vector3(x, height(x, z) - 0.2, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd() * 6.3, 0)), new THREE.Vector3(s, s * (0.9 + rnd() * 0.35), s)));
    }
    const blobs: THREE.BufferGeometry[] = [], r2 = mulberry(5);
    for (let i = 0; i < 13; i++) {
      const g = new THREE.IcosahedronGeometry(1, this.quality === "high" ? 4 : 3), t = i / 12, a = i * 2.4, rad = (1 - t) * 1.35 + 0.12;
      g.scale(1.25 - t * 0.55, 0.72, 1.25 - t * 0.55);
      g.translate(Math.cos(a) * rad, 3.7 + t * 7.4 + r2() * 0.4, Math.sin(a) * rad);
      blobs.push(g);
    }
    const crown = mergeGeometries(blobs)!;
    const trunk = new THREE.CylinderGeometry(0.07, 0.2, 10.5, 7); trunk.translate(0, 5.2, 0);
    for (const [g, mt] of [[crown, canopy], [trunk, wood]] as [THREE.BufferGeometry, THREE.Material][]) {
      const im = new THREE.InstancedMesh(g, mt, spots.length);
      spots.forEach((s, i) => im.setMatrixAt(i, s));
      im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
      this.scene.add(im);
    }
  }

  private buildHouses(mats: ReturnType<typeof makeMaterials>) {
    const by: Record<HouseType, THREE.Matrix4[]> = { "one-court": [], "two-court": [], ridge: [] };
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const x = c.getContext("2d")!, gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,176,96,.85)"); gr.addColorStop(0.35, "rgba(255,140,60,.26)"); gr.addColorStop(1, "rgba(255,120,40,0)");
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    for (const p of PLOTS) {
      const info = plots.find((q) => q.id === p.id);
      const y = plotY(p.id);
      by[info?.type ?? "one-court"].push(new THREE.Matrix4().makeRotationY(p.rot).setPosition(p.x, y, p.z));
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
      s.position.set(p.x, y + 3.2, p.z); s.scale.setScalar(26);
      this.glows.push(s); this.scene.add(s);
    }
    for (const t of Object.keys(by) as HouseType[]) if (by[t].length) this.scene.add(...houseMeshes(t, by[t], mats));

    this.marker = new THREE.Mesh(
      new THREE.RingGeometry(14.2, 14.7, 96).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: "#ffcf6b", transparent: true, opacity: 0, depthTest: false, toneMapped: false }),
    );
    this.marker.renderOrder = 20;
    this.scene.add(this.marker);
  }

  private buildRain() {
    const n = this.quality === "high" ? 3600 : 1800, rnd = mulberry(9), p = new Float32Array(n * 6), a = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      // Two thirds fall through the open court, the rest beyond the eaves
      const inside = i < n * 0.62;
      const x = inside ? (rnd() - 0.5) * 4.1 : (rnd() - 0.5) * 60, z = inside ? (rnd() - 0.5) * 4.1 : (rnd() - 0.5) * 60, o = rnd();
      if (!inside && Math.abs(x) < 11 && Math.abs(z) < 10.5) { p.set([x, -99, z, x, -99, z], i * 6); continue; }
      p.set([x, 0, z, x, 1, z], i * 6); a.set([o, o], i * 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    g.setAttribute("off", new THREE.BufferAttribute(a, 1));
    this.drops = new THREE.LineSegments(g, new THREE.ShaderMaterial({
      uniforms: { ...shared, uRain: { value: 0 } }, transparent: true, depthWrite: false,
      vertexShader: `attribute float off; uniform float uTime; varying float vA; void main(){ vec3 p=position; float f=fract(off-uTime*(1.15+.3*fract(off*57.31))); float tail=p.y;
        vA=tail; p.y=f*13.+tail*.42; p.x+=tail*.02; if(position.y<-10.) p.y=-999.; gl_Position=projectionMatrix*viewMatrix*vec4(p+vec3(0.,${HY.toFixed(3)},0.),1.); }`,
      fragmentShader: `uniform float uRain; uniform vec3 uFogC; varying float vA; void main(){ gl_FragColor=vec4(mix(uFogC,vec3(1.),.55),uRain*(.16+.5*(1.-vA)));
        #include <colorspace_fragment>
      }`,
    }));
    this.drops.frustumCulled = false; this.drops.visible = false; this.drops.renderOrder = 12;
    this.scene.add(this.drops);
  }

  /** Draws the project name into the scene, between two of the ridges. */
  setTitle(text: string, family: string) {
    const c = document.createElement("canvas"); c.width = 2048; c.height = 820;
    const x = c.getContext("2d")!;
    x.fontStretch = "expanded"; x.font = `700 500px ${family}`; x.textBaseline = "alphabetic"; x.textAlign = "center"; x.fillStyle = "#fff";
    const fit = Math.min(1, 1960 / x.measureText(text).width);
    x.font = `700 ${Math.floor(500 * fit)}px ${family}`; x.fontStretch = "expanded";
    x.fillText(text, 1024, 640);
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8;
    this.title?.removeFromParent();
    this.title = new THREE.Mesh(new THREE.PlaneGeometry(400, 160), new THREE.ShaderMaterial({
      uniforms: { ...shared, uMap: { value: tex }, uA: { value: 1 }, uInk: { value: new THREE.Color() } }, transparent: true, depthWrite: false,
      vertexShader: `varying vec2 vUv; varying float vY; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vY=w.y; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `varying vec2 vUv; varying float vY; uniform sampler2D uMap; uniform float uA,uMist; uniform vec3 uInk,uFogC; void main(){ float a=texture2D(uMap,vUv).a; vec3 c=mix(uFogC,uInk,smoothstep(.2,.42,vUv.y)); gl_FragColor=vec4(c,a*uA*smoothstep(.16,.36,vUv.y));
        #include <colorspace_fragment>
      }`,
    }));
    this.title.renderOrder = 1; this.title.frustumCulled = false;
    this.scene.add(this.title);
  }

  private placeTitle(flight: number) {
    const t = this.title; if (!t) return;
    const on = this.mode === "flight" && flight < 0.12; t.visible = on;
    if (!on) return;
    const a = FLIGHT[0], d = 455, dx = a.t[0] - a.p[0], dz = a.t[2] - a.p[2], l = Math.hypot(dx, dz);
    const visible = 2 * d * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.camera.aspect;
    const s = Math.min((visible * 0.9) / 330, 1.32);
    t.scale.setScalar(s);
    t.position.set(a.p[0] + (dx / l) * d, -9 + 48 * s + Math.max(0, 1.1 - s) * 78 - (1 - this.rise) * 150, a.p[2] + (dz / l) * d);
    t.rotation.y = Math.atan2(-dx, -dz);
    t.material.uniforms.uA.value = 1 - THREE.MathUtils.smoothstep(flight, 0.03, 0.11);
    (t.material.uniforms.uInk.value as THREE.Color).set("#fffdf4");
  }

  resize(w: number, h: number) {
    this.w = w; this.h = h;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.quality === "high" ? 1.75 : 1.5);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
  }

  /** Screen position of a plot, in CSS pixels. */
  project(id: number, out: { x: number; y: number }) {
    const p = PLOTS.find((q) => q.id === id)!;
    this.tmp.set(p.x, plotY(id) + 5, p.z).project(this.camera);
    out.x = (this.tmp.x * 0.5 + 0.5) * this.w; out.y = (-this.tmp.y * 0.5 + 0.5) * this.h;
    return out;
  }

  private place(s: Shot[], t: number) {
    const f = Math.min(Math.max(t, 0), 1) * (s.length - 1), i = Math.min(Math.floor(f), s.length - 2), k = f - i, e = k * k * (3 - 2 * k);
    const L = (a: number, b: number) => a + (b - a) * e;
    this.camera.position.set(L(s[i].p[0], s[i + 1].p[0]), L(s[i].p[1], s[i + 1].p[1]), L(s[i].p[2], s[i + 1].p[2]));
    this.tgt.set(L(s[i].t[0], s[i + 1].t[0]), L(s[i].t[1], s[i + 1].t[1]), L(s[i].t[2], s[i + 1].t[2]));
    this.camera.fov = L(s[i].fov, s[i + 1].fov);
  }

  render(dt = 0.016) {
    const S = this.smooth, k = (r: number) => 1 - Math.exp(-dt * r);
    const wantHour = this.hourOverride ?? this.hour;
    S.hour += (THREE.MathUtils.lerp(wantHour, Math.min(Math.max(wantHour, 8.6), 16), this.plan) - S.hour) * k(4);
    S.flight += (this.flight - S.flight) * (this.snap ? 1 : k(9));
    S.px += (this.pointer.x - S.px) * k(2.5); S.py += (this.pointer.y - S.py) * k(2.5);

    const L = this.light; sampleHour(S.hour, this.rain, L);
    shared.uTime.value += dt;
    shared.uFogC.value.copy(L.fog); shared.uGlow.value.copy(L.glow); shared.uSunDir.value.copy(L.disc);
    shared.uMist.value = L.mist; shared.uClear.value = this.plan; shared.uLamp.value = Math.max(L.lamp, this.rain * 0.8); shared.uWet.value = this.rain;
    this.sky.uniforms.uStar.value = L.star;
    this.ridgeMat.uniforms.uShade.value.copy(L.mid).multiplyScalar(0.42).lerp(new THREE.Color("#1c3a33"), 0.35);
    this.hemi.color.copy(L.hemi); this.hemi.groundColor.copy(L.ground); this.hemi.intensity = L.hemiI * 1.15;
    this.sun.color.copy(L.sun); this.sun.intensity = L.sunI;
    this.lamp.intensity = shared.uLamp.value * 13;
    this.renderer.toneMappingExposure = L.exp;

    if (this.mode === "rain") this.place(RAIN, this.rainT);
    else {
      const u = Math.min(Math.max(S.flight, 0), 1), f = u * (FLIGHT.length - 1), i = Math.min(Math.floor(f), FLIGHT.length - 2);
      this.pathP.getPoint(u, this.camera.position); this.pathT.getPoint(u, this.tgt);
      this.camera.fov = THREE.MathUtils.lerp(FLIGHT[i].fov, FLIGHT[i + 1].fov, f - i);
      if (u < 0.36) { // never dip into the tea
        const c = this.camera.position; c.y = Math.max(c.y, height(c.x, c.z) + 1.75);
      }
    }
    const portrait = Math.max(0, 1.25 - this.camera.aspect);
    if (this.plan > 0) this.camera.position.y += portrait * 400 * this.plan;
    else this.camera.fov = Math.min(this.camera.fov * (1 + portrait * 0.42), 82);
    const near = this.camera.position.distanceTo(this.tgt), sway = Math.min(near, 40) * 0.018 * (1 - this.plan);
    this.camera.position.x += S.px * sway; this.camera.position.y += S.py * sway * 0.4;
    this.camera.near = near < 24 ? 0.1 : 0.6;
    this.camera.updateProjectionMatrix(); this.camera.lookAt(this.tgt); this.camera.updateMatrixWorld();
    this.placeTitle(S.flight);
    this.finish(near);
  }

  /** Renders one framed still. Used to produce the images in /public/renders. */
  still(s: Shot, hour: number, w: number, h: number, ground = true) {
    this.resize(w, h); this.smooth.hour = this.hour = hour;
    const sh: Shot = { ...s, p: [...s.p], t: [...s.t] };
    if (ground && s.p[1] === 0) { const y = height(s.t[0], s.t[2]); sh.p[1] = y + 6; sh.t[1] = y + 2.2; }
    const place = this.place.bind(this), old = this.mode;
    this.mode = "rain"; this.place = () => place([sh, sh], 0);
    this.render(0.2);
    this.place = place; this.mode = old;
  }

  private finish(near: number) {
    const span = THREE.MathUtils.clamp(near * 0.85, 16, 110), c = this.sun.shadow.camera;
    if (Math.abs(c.right - span) > span * 0.02) { c.left = c.bottom = -span; c.right = c.top = span; c.near = 1; c.far = 420; c.updateProjectionMatrix(); }
    const q = (span * 2) / this.sun.shadow.mapSize.x;
    const focus = this.tmp.copy(this.tgt).lerp(this.camera.position, near > 24 && this.plan < 0.5 ? 0.32 : 0.1);
    focus.set(Math.round(focus.x / q) * q, Math.round(focus.y / q) * q, Math.round(focus.z / q) * q);
    this.sun.target.position.copy(focus); this.sun.position.copy(focus).addScaledVector(this.light.dir, 200);

    const g = shared.uLamp.value * (1 - this.plan);
    const inside = this.camera.position.distanceTo(this.lamp.position) < 14;
    this.glows.forEach((s, i) => { s.material.opacity = g * (inside && PLOTS[i].id === 8 ? 0 : 0.5); });
    this.drops.visible = this.rain > 0.01;
    (this.drops.material as THREE.ShaderMaterial).uniforms.uRain.value = this.rain;
    const mk = this.marker.material as THREE.MeshBasicMaterial;
    if (this.selected) { const p = PLOTS.find((a) => a.id === this.selected)!; this.marker.position.set(p.x, plotY(p.id) + 6, p.z); }
    mk.opacity += ((this.selected && this.plan > 0.5 ? 1 : 0) - mk.opacity) * 0.15;
    this.renderer.render(this.scene, this.camera);
  }

  start() {
    if (this.raf) return;
    this.last = performance.now();
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min((now - this.last) / 1000, 0.05); this.last = now;
      // Drop resolution if the device cannot hold about 40 fps
      this.slow = this.slow * 0.96 + (dt > 0.026 ? 0.04 : 0);
      if (this.slow > 0.75 && this.dpr > 0.8) {
        this.dpr = Math.max(0.8, this.dpr * 0.82); this.slow = 0.2;
        this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(this.w, this.h, false);
      }
      this.onFrame?.(this);
      this.render(dt);
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  get running() { return this.raf !== 0; }

  dispose() {
    this.stop();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose?.();
      const mt = m.material as THREE.Material | THREE.Material[] | undefined;
      (Array.isArray(mt) ? mt : mt ? [mt] : []).forEach((x) => x.dispose());
    });
    this.renderer.dispose();
  }
}
export { slope };
