"use client";
import { useEffect, useRef, useState } from "react";
import { cloths, rangesIntro } from "@/content/ranges";
import type { ClothStage } from "@/lib/cloth";
import { gsap, reduced, ScrollTrigger, upright, useGSAP } from "@/lib/motion";
import { TLink, useShell } from "./Shell";
const N = cloths.length, unit = gsap.utils.clamp(0, 1), STEP = 90; // STEP: how far to scroll per cloth, in % of the screen height
/** One length of cloth on screen. Scrolling swaps it for the next, and a mouse or finger ripples it. */
export function Cloths() {
  const root = useRef<HTMLElement>(null), pin = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), stage = useRef<ClothStage | null>(null), trig = useRef<ScrollTrigger | null>(null), [i, setI] = useState(0), { glide } = useShell();
  useEffect(() => {
    let dead = false, s: ClothStage | null = null; const c = canvas.current!, size = () => { s?.resize(c.clientWidth, c.clientHeight, upright()); if (reduced()) s?.render(0, 0); };
    import("@/lib/cloth").then(({ ClothStage }) => { if (dead) return; s = new ClothStage(c, cloths, matchMedia("(hover: none)").matches || innerWidth < 900); size(); s.render(0, 0); stage.current = s; }).catch((e) => console.warn(e));
    const at = (x: number, y: number) => { const r = c.getBoundingClientRect(); s?.touch(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2); }, mouse = (e: PointerEvent) => { if (e.pointerType === "mouse") at(e.clientX, e.clientY); }, finger = (e: TouchEvent) => { const t = e.touches[0]; if (t) at(t.clientX, t.clientY); }, p = pin.current!;
    p.addEventListener("pointermove", mouse); p.addEventListener("touchstart", finger, { passive: true }); p.addEventListener("touchmove", finger, { passive: true }); addEventListener("resize", size);
    return () => { dead = true; stage.current = null; s?.dispose(); p.removeEventListener("pointermove", mouse); p.removeEventListener("touchstart", finger); p.removeEventListener("touchmove", finger); removeEventListener("resize", size); };
  }, []);
  useGSAP(() => {
    const panels = gsap.utils.toArray<HTMLElement>(".cloth-panel"), tones = cloths.map((c) => c.back); let raw = 0, moved = 0, pos = 0, shown = 0, near = false, y = scrollY, painted = -1;
    const paint = () => {
      if (pos === painted) return; painted = pos; const k = Math.floor(pos), m = pos - k; pin.current!.style.backgroundColor = m ? gsap.utils.interpolate(tones[k], tones[k + 1], m) : tones[k];
      panels.forEach((el, n) => { const d = n - pos, on = 1 - unit((Math.abs(d) - 0.08) / 0.34); el.style.visibility = on ? "visible" : "hidden"; if (on) { el.style.opacity = on.toFixed(3); el.style.transform = `translate3d(${(d * 60).toFixed(1)}px,0,0)`; } });
      const now = Math.round(pos); if (now !== shown) { shown = now; setI(now); }
    };
    const st = trig.current = ScrollTrigger.create({ trigger: root.current, start: "top top", end: "bottom bottom", onUpdate: (t) => { raw = t.progress * (N - 1); moved = performance.now(); } }), view = ScrollTrigger.create({ trigger: root.current, start: "top bottom", end: "bottom top", onToggle: (t) => { near = t.isActive; y = scrollY; } }); near = view.isActive; raw = pos = st.progress * (N - 1);
    const tick = (_: number, ms: number) => {
      if (!near) return; const dt = Math.min(ms / 1000, 0.05), f = Math.floor(raw), rest = performance.now() - moved > 170, push = Math.max(-0.05, Math.min(0.05, (scrollY - y) * 0.0009)); y = scrollY; let goal = f + unit((raw - f - 0.18) / 0.64); if (rest || reduced()) goal = Math.round(goal);
      pos = reduced() ? goal : pos + (goal - pos) * (1 - Math.exp(-dt * (rest ? 4 : 7.5))); if (Math.abs(goal - pos) < 0.0006) pos = goal; const same = pos === painted; paint(); if (!reduced() || !same) stage.current?.render(pos, dt, push);
    };
    paint(); gsap.ticker.add(tick); return () => { gsap.ticker.remove(tick); trig.current = null; };
  }, { scope: root });
  const pick = (n: number) => { const t = trig.current; if (t) glide(t.start + (gsap.utils.clamp(0, N - 1, n) / (N - 1)) * (t.end - t.start), 1.2); };
  return (
    <section ref={root} className="cloths" data-tone="dark" style={{ height: `${(N - 1) * STEP + 100}vh` }}>
      <div ref={pin} className="cloth-pin"><canvas ref={canvas} aria-hidden="true" />
        <div className="cloth-foot">
          {cloths.map((c, n) => <article className="cloth-panel" key={c.name} inert={n !== i}><h2 className="display plain">{c.name}</h2><p className="lead">{c.line}</p><dl><div><dt>Weight</dt><dd>{c.gsmText ?? c.gsm} g/m²</dd></div><div><dt>Weave</dt><dd>{c.weave}</dd></div><div><dt>Used for</dt><dd>{c.use}</dd></div></dl><TLink className="btn" href={`/quote?product=${encodeURIComponent(`fabric:${c.name}`)}`}>{rangesIntro.ask}</TLink></article>)}
          <div className="turn"><button aria-label="Previous cloth" disabled={i === 0} onClick={() => pick(i - 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg></button><span>{i + 1} of {N}</span><button aria-label="Next cloth" disabled={i === N - 1} onClick={() => pick(i + 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg></button></div>
        </div>
      </div>
    </section>
  );
}
