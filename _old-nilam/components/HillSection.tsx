"use client";
import { useMemo, useRef } from "react";
import { hill } from "@/content/site";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/motion";
import { Heading } from "./Heading";

const W = 5000, H = 900;
const clamp = (v: number, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const ease = (t: number) => t * t * (3 - 2 * t);
const FLATS = [[0.2, 0.31], [0.385, 0.465], [0.545, 0.64], [0.715, 0.81]];
const raw = (t: number) => 770 - 400 * Math.pow(t, 1.08) + 9 * Math.sin(t * 21);
/** Ground line: terraced slope with level ground wherever something is built. */
const ground = (x: number) => Math.round(level(x) * 10) / 10; // rounded so server and browser agree
function level(x: number) {
  const t = x / W;
  if (t < 0.045) return 806 - 30 * Math.abs(t - 0.028) / 0.028;
  for (const [a, b] of FLATS) if (t >= a && t <= b) return raw((a + b) / 2);
  const step = 17, y = raw(t) / step, f = y - Math.floor(y);
  let g = (Math.floor(y) + ease(clamp((f - 0.7) / 0.3))) * step;
  for (const [a, b] of FLATS) {
    const d = t < a ? a - t : t - b;
    if (d > 0 && d < 0.014) { const k = ease(d / 0.014), m = raw((a + b) / 2); g = m + (g - m) * k; }
  }
  return g;
}

const House = ({ x, two }: { x: number; two?: boolean }) => {
  const y = ground(x), w = two ? 250 : 200, wing = 70;
  const roof = (a: number) => `M${a - 18} ${y - 58}L${a + wing / 2} ${y - 104}L${a + wing + 18} ${y - 58}`;
  return (
    <g className="grow">
      <path d={`M${x - w / 2 - 14} ${y - 8}H${x + w / 2 + 14}V${y}H${x - w / 2 - 14}Z`} className="fill" />
      {[x - w / 2, x + w / 2 - wing].map((a) => (
        <g key={a}><path d={roof(a)} className="thick" /><path d={`M${a} ${y - 62}V${y - 8}M${a + wing} ${y - 62}V${y - 8}M${a - 14} ${y - 58}V${y - 8}M${a + wing + 14} ${y - 58}V${y - 8}`} /><path d={`M${a + 22} ${y - 8}V${y - 44}H${a + 46}V${y - 8}`} /></g>
      ))}
      <path d={`M${x - 20} ${y - 6}q20 -8 40 0`} /><path d={`M${x} ${y - 9}V${y - 40}M${x} ${y - 40}q-16 -4 -14 -18q12 -14 26 -2q8 14 -12 20`} />
    </g>
  );
};
const Tree = ({ x, h }: { x: number; h: number }) => {
  const y = ground(x);
  return <g className="grow"><path d={`M${x} ${y}V${y - h}`} />{[0.35, 0.5, 0.64, 0.77, 0.89].map((k, i) => { const r = 30 - i * 5; return <path key={k} d={`M${x - r} ${(y - h * k).toFixed(1)}q${(r * 0.4).toFixed(1)} -${r} ${r} -${(r * 0.9).toFixed(1)}q${(r * 0.7).toFixed(1)} 0 ${r} ${(r * 0.9).toFixed(1)}q-${r} ${r * 0.5} -${r * 2} 0`} />; })}</g>;
};
const Person = ({ x }: { x: number }) => { const y = ground(x); return <g className="grow"><circle cx={x} cy={y - 33} r="4" /><path d={`M${x} ${y - 29}V${y - 14}M${x} ${y - 14}L${x - 5} ${y}M${x} ${y - 14}L${x + 5} ${y}M${x - 7} ${y - 18}L${x} ${y - 26}L${x + 7} ${y - 18}`} /></g>; };

/** A long architectural section drawn along the estate path. Scrolls sideways. */
export function HillSection() {
  const root = useRef<HTMLElement>(null), track = useRef<HTMLDivElement>(null), alt = useRef<HTMLSpanElement>(null);
  const art = useMemo(() => {
    let top = "";
    for (let x = 0; x <= W; x += 5) top += `${x ? "L" : "M"}${x} ${ground(x).toFixed(1)}`;
    const soil = Array.from({ length: 9 }, (_, k) => {
      let d = "";
      for (let x = 0; x <= W; x += 40) d += `${x ? "L" : "M"}${x} ${(ground(x) * (1 - k * 0.05) + k * 0.05 * 860 + 16 + k * k * 3.4 + 5 * Math.sin(x * 0.006 + k)).toFixed(1)}`;
      return d;
    });
    const tea: string[] = [];
    for (let x = 270; x < W * 0.9; x += 21) {
      const t = x / W;
      if (FLATS.some(([a, b]) => t > a - 0.008 && t < b + 0.008)) continue;
      const y = ground(x);
      if (Math.abs(ground(x + 7) - ground(x - 7)) > 6) continue;
      tea.push(`M${x - 9} ${y}q-1 -13 9 -14q10 1 9 14`);
    }
    const grass: string[] = [];
    for (let x = W * 0.9; x < W; x += 13) { const y = ground(x), h = Math.round(12 + 8 * Math.sin(x)); grass.push(`M${x} ${y}q2 -${h} 7 -${h + 4}M${x} ${y}q-2 -${Math.round(h * 0.7)} -5 -${h}`); }
    return { top, soil, tea: tea.join(""), grass: grass.join("") };
  }, []);

  useGSAP(() => {
    const el = track.current!, dist = () => el.scrollWidth - innerWidth;
    const line = root.current!.querySelector<SVGPathElement>(".ground-draw")!;
    const len = line.getTotalLength(); gsap.set(line, { strokeDasharray: len, strokeDashoffset: len });
    const move = gsap.to(el, {
      x: () => -dist(), ease: "none",
      scrollTrigger: {
        trigger: root.current, start: "top top", end: "bottom bottom", scrub: true, invalidateOnRefresh: true,
        onUpdate: (t) => {
          const lead = clamp((t.progress * dist() + innerWidth * 0.72) / el.scrollWidth);
          line.style.strokeDashoffset = String(len * (1 - lead));
          const a = clamp((t.progress * dist() + innerWidth * 0.4) / el.scrollWidth);
          if (alt.current) alt.current.textContent = Math.round(1070 + a * 50).toLocaleString("en");
        },
      },
    });
    gsap.utils.toArray<SVGGElement>(".grow", root.current).forEach((g) => {
      gsap.from(g, { scaleY: 0, transformOrigin: "50% 100%", duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: g, containerAnimation: move, start: "left 88%", toggleActions: "play none none reverse" } });
    });
    gsap.utils.toArray<HTMLElement>(".stop", root.current).forEach((g) => {
      gsap.from(g, { autoAlpha: 0, x: 60, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: g, containerAnimation: move, start: "left 90%", toggleActions: "play none none reverse" } });
    });
    gsap.to(".hill-head", { autoAlpha: 0, yPercent: -30, ease: "none", scrollTrigger: { trigger: root.current, start: "top+=9% top", end: "top+=17% top", scrub: true } });
    ScrollTrigger.refresh();
  }, { scope: root });

  return (
    <section ref={root} className="hill" data-tone="light" id="hill">
      <div className="hill-pin">
        <div className="hill-head"><Heading>{hill.heading}</Heading><p>{hill.body}</p></div>
        <p className="altitude" aria-hidden="true"><span ref={alt}>1,070</span> m</p>
        <div className="hill-track" ref={track}>
          <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
            <path d={`${art.top}L${W} ${H}L0 ${H}Z`} className="soil" />
            {art.soil.map((d, i) => <path key={i} d={d} className="strata" style={{ opacity: 0.55 - i * 0.05 }} />)}
            <path d={`M0 ${ground(140) + 14}H${225}`} className="stream" /><path d={`M20 ${ground(140) + 22}H${190}`} className="stream" />
            <path d={art.tea} className="tea" /><path d={art.grass} />
            <path d={art.top} className="ground-draw" />
            {[430, 760, 1690, 1790, 2480, 3330, 3460, 4260, 4400].map((x, i) => <Tree key={x} x={x} h={130 + ((i * 37) % 70)} />)}
            <House x={1130} /><House x={1410} /><House x={3680} two /><House x={3950} />
            <g className="grow">{(() => { const x = 2120, y = ground(x); return <><path className="fill" d={`M${x - 150} ${y - 8}H${x + 150}V${y}H${x - 150}Z`} /><path className="thick" d={`M${x - 165} ${y - 84}L${x} ${y - 150}L${x + 165} ${y - 84}`} />{[-140, -84, -28, 28, 84, 140].map((k) => <path key={k} d={`M${x + k} ${y - 90}V${y - 8}`} />)}<path d={`M${x - 90} ${y - 30}H${x + 90}M${x - 70} ${y - 30}V${y - 8}M${x + 70} ${y - 30}V${y - 8}`} /></>; })()}</g>
            {(() => { const x = 2960, y = ground(x); return <><path className="tank" d={`M${x - 170} ${y - 1}V${y + 16}H${x - 145}V${y + 32}H${x - 120}V${y + 48}H${x + 120}V${y + 32}H${x + 145}V${y + 16}H${x + 170}V${y - 1}Z`} /><path className="stream" d={`M${x - 166} ${y + 9}H${x + 166}`} /></>; })()}
            {[620, 1270, 2060, 2170, 2760, 3820, 4640, 4680].map((x) => <Person key={x} x={x} />)}
          </svg>
          {hill.stops.map((s) => (
            <article key={s.title} className="stop" style={{ left: `${s.at * 100}%`, bottom: `${(100 - ((ground(s.at * W) - 190) / H) * 100).toFixed(2)}%` }}>
              <span className="stop-alt">{s.altitude.toLocaleString("en")} m</span><h3>{s.title}</h3><p>{s.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
