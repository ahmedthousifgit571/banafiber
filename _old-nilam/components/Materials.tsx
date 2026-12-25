"use client";
import { useEffect, useRef, useState } from "react";
import { materials } from "@/content/site";
import { gsap, reduced } from "@/lib/motion";
import { Heading } from "./Heading";

const FRAG = `#version 300 es
precision highp float; out vec4 o; uniform vec2 R,L; uniform float T,A,B,K;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float f(vec2 p){ float s=0.,a=.5; mat2 m=mat2(.8,.6,-.6,.8); for(int i=0;i<6;i++){ s+=a*n(p); p=m*p*2.03+3.1; a*=.5; } return s; }
// xyz colour, w height
vec4 mat(float id, vec2 p, out float gl){
  if(id<.5){ gl=.06; vec2 b=p*vec2(1.05,2.1); float r=floor(b.y); b.x+=mod(r,2.)*.5+h(vec2(r,3.))*.08; vec2 c=floor(b),u=fract(b); u+=(f(p*7.)-.5)*.05;
    float e=min(min(u.x,1.-u.x)*.95,min(u.y,1.-u.y)*.48); float j=smoothstep(.006,.035,e); float pit=f(p*13.+c*4.); float hole=smoothstep(.36,.27,f(p*20.+c*9.));
    vec3 k=mix(vec3(.36,.13,.07),vec3(.62,.29,.15),f(p*3.+c*5.)); k=mix(k,vec3(.72,.46,.28),smoothstep(.56,.75,pit)*.6); k*=1.-hole*.6; k=mix(vec3(.2,.13,.1),k,j);
    return vec4(k,j*.55+pit*.34-hole*.28+h(c)*.07); }
  if(id<1.5){ gl=1.; float w=f(p*1.3+f(p*2.)*1.6); float s=f(p*vec2(2.,2.)+w*2.); vec3 k=mix(vec3(.012,.014,.016),vec3(.07,.075,.08),s*s*1.5);
    float cr=abs(f(p*1.1+7.)-.5); k+=vec3(.05)*smoothstep(.006,.0,cr); return vec4(k,w*.12+f(p*26.)*.012); }
  if(id<2.5){ gl=.14; vec2 b=p*vec2(2.7,1.75); vec2 c=floor(b),u=fract(b); float t=h(c); float cur=sqrt(max(0.,1.-pow(abs(u.x-.5)*2.06,2.))); float lap=smoothstep(0.,.05,u.y-.02*sin(u.x*3.14));
    vec3 k=mix(vec3(.33,.115,.065),vec3(.62,.26,.14),t*.75+f(p*9.)*.25); float moss=smoothstep(.5,.68,f(p*2.4+c*.3)); k=mix(k,vec3(.2,.2,.1),moss*.6); k=mix(k,vec3(.1,.07,.06),smoothstep(.55,.75,f(p*5.+9.))*.45);
    k*=mix(.35,1.,lap); return vec4(k,cur*.8+(1.-u.y)*.5*lap+f(p*24.)*.05); }
  gl=.35; vec2 b=p*vec2(.62,1.); float c=floor(p.y*1.7); vec2 q=vec2(p.x*.8+h(vec2(c,1.))*9.,p.y*1.); float wv=f(q*vec2(.9,1.6)+c); float g=sin((q.y*17.+wv*13.)*2.2)*.5+.5; float fi=f(q*vec2(4.,120.));
  float e=fract(p.y*1.7); float j=smoothstep(0.,.018,min(e,1.-e)); vec3 k=mix(vec3(.24,.105,.035),vec3(.56,.31,.115),g*.45+fi*.4+h(vec2(c,7.))*.2); k*=mix(.3,1.,j); return vec4(k,g*.05+fi*.07+j*.35);
}
vec3 shade(float id, vec2 p, vec3 lp){
  float gl,g2; vec4 m=mat(id,p,gl); float e=.0035; float hx=mat(id,p+vec2(e,0),g2).w-m.w, hy=mat(id,p+vec2(0,e),g2).w-m.w;
  vec3 N=normalize(vec3(-hx/e*.09,-hy/e*.09,1.)); vec3 l=lp-vec3(p,m.w*.1); float d=length(l); l/=d;
  float df=max(dot(N,l),0.)/(1.+d*d*.55); vec3 H=normalize(l+vec3(0,0,1)); float sp=pow(max(dot(N,H),0.),mix(14.,120.,gl))*gl;
  return m.rgb*(df*2.9*vec3(1.,.86,.66)+vec3(.10,.125,.15))+vec3(1.,.85,.6)*sp*1.1/(1.+d*.8);
}
void main(){ vec2 p=(gl_FragCoord.xy-.5*R)/R.y*2.; vec3 lp=vec3((L*2.-1.)*vec2(R.x/R.y,1.),.34);
  float edge=f(p*2.2+4.)+length(p-lp.xy)*.24; float k=smoothstep(-.02,.02,K*1.55-edge); vec3 c;
  if(k<=0.) c=shade(A,p,lp); else if(k>=1.) c=shade(B,p,lp); else c=mix(shade(A,p,lp),shade(B,p,lp),k);
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); o=vec4(pow(c,vec3(1./2.2)),1.); }`;

/** Four finishes under a raking light that follows the pointer. */
export function Materials() {
  const root = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null), api = useRef<(i: number) => void>(() => {});
  const [i, setI] = useState(0);
  useEffect(() => {
    const c = canvas.current!, gl = c.getContext("webgl2", { antialias: false, powerPreference: "high-performance" });
    if (!gl) return;
    const sh = (t: number, s: string) => { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); return x; };
    const pr = gl.createProgram()!;
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, "#version 300 es\nvoid main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }"));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); return; }
    gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray());
    const u = Object.fromEntries(["R", "L", "T", "A", "B", "K"].map((k) => [k, gl.getUniformLocation(pr, k)]));
    const s = { a: 0, b: 0, k: 1, x: 0.68, y: 0.62, tx: 0.68, ty: 0.62 };
    let raf = 0, touched = false, scale = 1;
    const size = () => { scale = Math.min(devicePixelRatio, 1.25); c.width = c.clientWidth * scale; c.height = c.clientHeight * scale; };
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      if (!touched && !reduced()) { s.tx = 0.6 + 0.26 * Math.cos(t * 0.00035); s.ty = 0.58 + 0.24 * Math.sin(t * 0.0005); }
      s.x += (s.tx - s.x) * 0.07; s.y += (s.ty - s.y) * 0.07;
      gl.viewport(0, 0, c.width, c.height); gl.uniform2f(u.R, c.width, c.height); gl.uniform2f(u.L, s.x, s.y); gl.uniform1f(u.T, t / 1000);
      gl.uniform1f(u.A, s.a); gl.uniform1f(u.B, s.b); gl.uniform1f(u.K, s.k); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    api.current = (n) => {
      if (n === s.b) return;
      if (s.k > 0.5) s.a = s.b; s.b = n; s.k = 0;
      gsap.to(s, { k: 1, duration: reduced() ? 0 : 1.5, ease: "power2.inOut", overwrite: true });
    };
    const io = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) { size(); raf = requestAnimationFrame(draw); } });
    io.observe(c);
    const move = (e: PointerEvent) => { const b = c.getBoundingClientRect(); touched = true; s.tx = (e.clientX - b.left) / b.width; s.ty = 1 - (e.clientY - b.top) / b.height; };
    const el = root.current!; el.addEventListener("pointermove", move); addEventListener("resize", size);
    return () => { io.disconnect(); cancelAnimationFrame(raf); el.removeEventListener("pointermove", move); removeEventListener("resize", size); };
  }, []);
  const pick = (n: number) => { setI(n); api.current(n); };
  return (
    <section ref={root} className="materials" data-tone="dark" id="materials">
      <canvas ref={canvas} aria-hidden="true" />
      <div className="mat-head"><Heading>{materials.heading}</Heading><p className="mat-hint">{materials.hint}</p></div>
      <div className="mat-names" role="tablist" aria-label="Materials" onKeyDown={(e) => {
        const d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
        if (!d) return; e.preventDefault();
        const n = (i + d + materials.items.length) % materials.items.length; pick(n); (e.currentTarget.children[n] as HTMLElement).focus();
      }}>
        {materials.items.map((m, n) => (
          <button key={m.id} role="tab" id={`mat-${m.id}`} aria-controls="mat-text" aria-selected={n === i} tabIndex={n === i ? 0 : -1} onClick={() => pick(n)} onPointerEnter={(e) => e.pointerType === "mouse" && pick(n)}>{m.name}</button>
        ))}
      </div>
      <p className="mat-text" id="mat-text" role="tabpanel" aria-labelledby={`mat-${materials.items[i].id}`} key={i}>{materials.items[i].text}</p>
    </section>
  );
}
