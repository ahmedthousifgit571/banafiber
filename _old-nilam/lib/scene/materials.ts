import * as THREE from "three";

/** Uniforms shared by every material, so changing the hour is a handful of writes. */
export const shared = {
  uTime: { value: 0 },
  uFogC: { value: new THREE.Color() },
  uGlow: { value: new THREE.Color() },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) },
  uMist: { value: 0.5 },
  uClear: { value: 0 }, // 1 = site plan view, fog removed
  uLamp: { value: 0 },
  uWet: { value: 0 },
};

export const NOISE = /* glsl */ `
float h31(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.15+vn(p*8.3)*.08; }
`;

export const FOG = /* glsl */ `
uniform vec3 uFogC,uGlow,uSunDir; uniform float uMist,uClear;
vec3 air(vec3 col, vec3 w){
  vec3 v=w-cameraPosition; float d=length(v); vec3 dir=v/d;
  float haze=1.-exp(-d*d*.0000085-d*.0006);
  float low=exp(-max(w.y+20.,0.)*.15)*uMist*(1.-exp(-d*.012));
  float a=clamp(1.-(1.-haze)*(1.-low*.92),0.,1.)*(1.-uClear*.93);
  float s=pow(max(dot(dir,uSunDir),0.),7.);
  return mix(col, mix(uFogC,uGlow,s*.75), a);
}`;

type Detail = { body?: string; normal?: string; rough?: string; emissive?: string; vertex?: string; uniforms?: Record<string, THREE.IUniform> };

/** Adds air, plus optional procedural colour, normal and vertex code, to a standard material. */
export function patch<T extends THREE.MeshStandardMaterial>(mat: T, key: string, d: Detail = {}): T {
  mat.fog = false;
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, d.uniforms ?? {});
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>
        varying vec3 vW; varying vec3 vL; varying vec3 vLN; varying vec2 vU; varying float vSeed; uniform float uTime; ${NOISE}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vL=position; vLN=normal; vU=uv; vSeed=0.;
        #ifdef USE_INSTANCING
          vSeed=h31(floor(instanceMatrix[3].xyz*3.)+.5);
        #endif
        ${d.vertex ?? ""}`)
      .replace("#include <project_vertex>", `#include <project_vertex>
        vec4 wp=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wp=instanceMatrix*wp;
        #endif
        vW=(modelMatrix*wp).xyz;`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vW; varying vec3 vL; varying vec3 vLN; varying vec2 vU; varying float vSeed;
        uniform float uTime,uLamp,uWet; ${NOISE} ${FOG}
        vec3 bump(vec3 n, float h, float k){
          vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition);
          float hx=dFdx(h), hy=dFdy(h); vec3 r1=cross(dy,n), r2=cross(n,dx); float det=dot(dx,r1);
          return normalize(abs(det)*n-k*sign(det)*(hx*r1+hy*r2)); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float dist=length(vW-cameraPosition); float near=1.-smoothstep(18.,70.,dist); float H=0.;
        ${d.body ?? ""}`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        ${d.rough ?? ""}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        ${d.normal ?? ""}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        ${d.emissive ?? ""}`)
      .replace("#include <opaque_fragment>", `outgoingLight=air(outgoingLight,vW);
        #include <opaque_fragment>`);
  };
  return mat;
}

const std = (color: string, roughness = 0.9, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });

export function makeMaterials() {
  const leafCut = `
    vec3 V0=normalize(cameraPosition-vW); vec3 Nw=normalize(cross(dFdx(vW),dFdy(vW)));`;

  const tea = patch(std("#3d6b2f", 0.82), "tea", {
    vertex: `transformed.y+=sin(uTime*1.3+instanceMatrix[3].x*.6+instanceMatrix[3].z*.4)*.012*uv.y;`,
    body: `
      float n1=vn(vW*7.); float n2=vn(vW*21.); float patchN=vn(vW*.09+4.);
      float top=smoothstep(.1,.62,vL.y);
      vec3 deep=vec3(.018,.062,.024), leaf=vec3(.075,.2,.045), flush=vec3(.32,.46,.09);
      vec3 c=mix(deep,leaf,top*(.55+.45*n1));
      c=mix(c,flush,top*smoothstep(.42,.86,mix(n1,n2,near*.6)+patchN*.32-.12)*.62);
      c*=.8+.4*vSeed; diffuseColor.rgb=c; H=(n1*.5+n2*.5)*near;`,
    normal: `normal=bump(normal,H,.09);`,
    rough: `roughnessFactor=mix(roughnessFactor,.45,uWet);`,
  });

  const canopy = patch(std("#48663f", 0.9, { side: THREE.DoubleSide }), "canopy", {
    vertex: `float dn=vn(position*2.2+vSeed*20.); transformed+=normal*(dn-.45)*.55; transformed.x+=sin(uTime*.7+vSeed*20.+position.y*.4)*.06*position.y*.2;`,
    body: `${leafCut}
      float a1=vn(vW*4.5), a2=vn(vW*13.);
      if(dist<150. && a1*.6+a2*.4 < .40) discard;
      vec3 c=mix(vec3(.035,.085,.04),vec3(.16,.25,.09),a1*.6+a2*.4+vL.y*.03);
      diffuseColor.rgb=c*(.8+.35*vSeed); H=a1;`,
    normal: `normal=bump(normal,H,.16*near);`,
  });

  const ground = patch(std("#4a5a2e", 1), "ground", {
    body: `
      float g=fbm(vW*.7), g2=vn(vW*9.); float path=vU.x; float pad=vU.y;
      vec3 grass=mix(vec3(.05,.1,.03),vec3(.15,.2,.06),g); vec3 soil=mix(vec3(.13,.07,.04),vec3(.24,.13,.07),g2*.6+g*.4);
      vec3 gravel=mix(vec3(.33,.25,.19),vec3(.5,.41,.32),g2);
      float steep=1.-smoothstep(.72,.95,normalize(vLN).y);
      vec3 c=mix(grass,soil,clamp(steep*.8+smoothstep(.55,.75,g)*.4,0.,1.));
      c=mix(c,gravel*.75,pad); c=mix(c,gravel,path);
      diffuseColor.rgb=c; H=g2*near;`,
    normal: `normal=bump(normal,H,.022);`,
    rough: `roughnessFactor=mix(1.,.55,uWet);`,
  });

  const laterite = patch(std("#a35c41", 0.95), "laterite", {
    body: `
      vec3 an=abs(vLN); vec2 q=an.x>an.z?vL.zy:vL.xy; if(an.y>.7) q=vL.xz;
      float row=floor(q.y/.22); vec2 b=vec2(q.x/.46+mod(row,2.)*.5,q.y/.22); vec2 f=fract(b);
      float idb=h31(vec3(floor(b),1.)); float joint=smoothstep(0.,.05,min(f.x*.46,min((1.-f.x)*.46,min(f.y*.22,(1.-f.y)*.22)))*3.);
      float pit=vn(vL*26.); float grain=vn(vL*6.);
      vec3 c=mix(vec3(.30,.115,.066),vec3(.46,.215,.125),idb*.6+grain*.4); c=mix(c,vec3(.52,.32,.2),smoothstep(.7,.95,grain)*.4);
      c*=mix(1.,.72+.4*pit,near); c*=mix(1.,mix(.5,1.,joint),near*.9+.1);
      c*=mix(.62,1.,smoothstep(0.,1.,vL.y));
      diffuseColor.rgb=c; H=(joint*.6+pit*.35)*near;`,
    normal: `normal=bump(normal,H,.035);`,
  });

  const tile = patch(std("#8e4a35", 0.85, { side: THREE.DoubleSide }), "tile", {
    body: `
      vec2 tq=vU/vec2(.24,.36); vec2 ti=floor(tq), tf=fract(tq); float idt=h31(vec3(ti,2.)); float moss=fbm(vL*.6+vSeed*30.);
      vec3 c=mix(vec3(.235,.085,.052),vec3(.42,.17,.1),idt); c=mix(c,vec3(.13,.09,.07),smoothstep(.5,.75,moss)*.55); c=mix(c,vec3(.13,.17,.07),smoothstep(.62,.8,moss)*.5);
      float lap=smoothstep(0.,.16,tf.y); c*=mix(1.,mix(.45,1.,lap)*(.72+.28*sin(tf.x*3.1416)),near*.85+.15);
      if(!gl_FrontFacing) c=vec3(.13,.07,.04)*(.7+.5*step(.12,fract(vU.x/.6)));
      diffuseColor.rgb=c; H=(sin(tf.x*3.1416)*.7+(1.-tf.y)*.4)*near;`,
    normal: `if(gl_FrontFacing) normal=bump(normal,H,.05);`,
    rough: `roughnessFactor=mix(.88,.32,uWet);`,
  });

  const wood = patch(std("#5b3a22", 0.7), "wood", {
    body: `
      vec3 an=abs(vLN); float s=vn(vec3(vL.x*9.,vL.y*1.2,vL.z*9.)); float s2=vn(vec3(vL.x*40.,vL.y*3.,vL.z*40.));
      diffuseColor.rgb=mix(vec3(.10,.048,.022),vec3(.26,.13,.058),s*.6+s2*.4*near);`,
  });

  const stone = patch(std("#6d6a64", 0.9), "stone", {
    body: `
      vec2 q=abs(vLN.y)>.5?vL.xz:(abs(vLN.x)>.5?vL.zy:vL.xy); vec2 b=q/vec2(.95,.62); b.x+=mod(floor(b.y),2.)*.5; vec2 f=fract(b);
      float j=smoothstep(0.,.03,min(min(f.x,1.-f.x),min(f.y,1.-f.y))); float g=fbm(vL*3.);
      diffuseColor.rgb=mix(vec3(.12,.12,.115),vec3(.27,.265,.25),g*.7+h31(vec3(floor(b),4.))*.3)*mix(1.,mix(.45,1.,j),near);`,
    rough: `roughnessFactor=mix(.88,.22,uWet);`,
  });

  const oxide = patch(std("#151618", 0.22), "oxide", {
    body: `diffuseColor.rgb=vec3(.022,.023,.026)*(.8+.6*fbm(vL*1.6));`,
    rough: `roughnessFactor=.2+.16*vn(vL*3.);`,
    emissive: `totalEmissiveRadiance+=vec3(1.,.55,.22)*uLamp*.035;`,
  });

  const plaster = patch(std("#d8d2c4", 0.95), "plaster", {
    body: `diffuseColor.rgb=vec3(.62,.6,.54)*(.86+.2*fbm(vL*2.));`,
    emissive: `totalEmissiveRadiance+=vec3(1.,.5,.2)*uLamp*.10;`,
  });

  const glass = patch(std("#0c1417", 0.12), "glass", {
    body: `diffuseColor.rgb=vec3(.02,.03,.034);`,
    emissive: `
      vec2 m=fract(vU*vec2(3.,2.)); float bar=step(.05,m.x)*step(.05,m.y); float on=step(.4,h31(vec3(floor(vU.x),floor(vSeed*40.),2.)));
      float g0=.55+.45*vU.y; totalEmissiveRadiance+=vec3(1.,.42,.12)*uLamp*uLamp*bar*mix(.03,.78,on)*g0;`,
  });

  const brass = patch(std("#c78a3a", 0.35, { metalness: 0.4 }), "brass", {
    emissive: `totalEmissiveRadiance+=vec3(1.,.55,.2)*(.02+uLamp*uLamp*2.4);`,
  });

  const water = patch(std("#0c1a1c", 0.08), "water", {
    body: `
      diffuseColor.rgb=vec3(.02,.045,.045);
      vec2 rp=vW.xz*2.6; float r=0.;
      for(int i=0;i<3;i++){ vec2 c=floor(rp+float(i)*.37); vec2 o=vec2(h31(vec3(c,float(i))),h31(vec3(c,float(i)+9.)));
        float ph=fract(uTime*.9+o.x*7.); float dd=length(fract(rp+float(i)*.37)-.3-o*.4); r+=sin((dd-ph*.5)*52.)*exp(-abs(dd-ph*.5)*26.)*(1.-ph); }
      H=vn(vec3(vW.xz*3.,uTime*.4))*.25+r*uWet;`,
    normal: `normal=bump(normal,H,.05);`,
    emissive: `float fr=pow(1.-max(dot(normalize(vViewPosition),normal),0.),3.); totalEmissiveRadiance+=uFogC*(.12+.7*fr);`,
  });

  return { tea, canopy, ground, laterite, tile, wood, stone, oxide, plaster, glass, brass, water };
}
export type Materials = ReturnType<typeof makeMaterials>;
