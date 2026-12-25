"use client";
import { useEffect, useRef, useState } from "react";
import { photos } from "@/content/photos";
import { fibres } from "@/content/site";
import { gsap, reduced, ScrollTrigger, useGSAP } from "@/lib/motion";
import { watchTilt } from "@/lib/tilt";
import type { WarpStage } from "@/lib/warp";
import { Photo } from "./Photo";
import { TLink, useShell } from "./Shell";

const N = fibres.length, unit = gsap.utils.clamp(0, 1), inOut = (t: number) => t * t * (3 - 2 * t);

/** One position drives the photos and the words together, so they can never fall out of step. */
export function Fibres() {
  const root = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null), stage = useRef<WarpStage | null>(null), trig = useRef<ScrollTrigger | null>(null);
  const [i, setI] = useState(0), [fail, setFail] = useState(false), { glide } = useShell();
  useEffect(() => {
    let dead = false, s: WarpStage | null = null; const size = () => { const c = canvas.current; if (c) s?.resize(c.clientWidth, c.clientHeight); };
    const boot = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; boot.disconnect();
      (async () => { try { const { WarpStage } = await import("@/lib/warp"); if (dead) return; s = new WarpStage(canvas.current!); size(); await s.load(fibres.map((f) => photos[f.photo])); if (!dead) stage.current = s; } catch (err) { console.warn(err); if (!dead) setFail(true); } })(); }, { rootMargin: "250%" });
    boot.observe(root.current!); const still = watchTilt((x, y) => s?.point(x, y)); addEventListener("resize", size);
    return () => { dead = true; boot.disconnect(); stage.current = null; s?.dispose(); removeEventListener("resize", size); still(); };
  }, []);
  useGSAP(() => {
    const panels = gsap.utils.toArray<HTMLElement>(".fib-panel").map((el) => ({ el, letters: [...el.querySelectorAll<HTMLElement>(".fib-name > span")], info: el.querySelector<HTMLElement>(".fib-info")! }));
    let raw = 0, moved = 0, pos = 0, shown = 0, near = false, painted = -1;
    const paint = () => {
      if (pos === painted) return; painted = pos;
      panels.forEach(({ el, letters, info }, k) => {
        const d = pos - k; if (Math.abs(d) >= 1) { if (el.style.visibility !== "hidden") el.style.visibility = "hidden"; return; }
        el.style.visibility = "visible";
        const out = d >= 0, t = out ? unit(d / 0.46) : unit((d + 0.52) / 0.52), n = letters.length;
        letters.forEach((l, j) => { const q = inOut(unit(t * (1 + 0.09 * n) - 0.09 * j)), side = j % 2 ? 1 : -1; l.style.transform = `translate3d(0,${((out ? -q : 1 - q) * side * 112).toFixed(2)}%,0)`; });
        const show = out ? 1 - unit(d / 0.3) : unit((d + 0.32) / 0.32); info.style.opacity = show.toFixed(3); info.style.transform = `translate3d(0,${((1 - show) * (out ? -22 : 22)).toFixed(1)}px,0)`;
      });
      const now = Math.round(pos); if (now !== shown) { shown = now; setI(now); }
    };
    const st = trig.current = ScrollTrigger.create({ trigger: root.current, start: "top top", end: "bottom bottom", onUpdate: (t) => { raw = t.progress * (N - 1); moved = performance.now(); } });
    const view = ScrollTrigger.create({ trigger: root.current, start: "top bottom", end: "bottom top", onToggle: (t) => { near = t.isActive; } }); near = view.isActive; raw = st.progress * (N - 1);
    const tick = (_: number, ms: number) => {
      if (!near) return; const dt = Math.min(ms / 1000, 0.05), f = Math.floor(raw);
      let goal = f + unit((raw - f - 0.2) / 0.6);            // each fibre rests for a while before the next begins
      const rest = performance.now() - moved > 170; if (rest || reduced()) goal = Math.round(goal); // stop part-way and it finishes the weave
      pos = reduced() ? goal : pos + (goal - pos) * (1 - Math.exp(-dt * (rest ? 4.2 : 8))); if (Math.abs(goal - pos) < 0.0006) pos = goal;
      paint(); stage.current?.render(pos, dt);
    };
    paint(); gsap.ticker.add(tick);
    return () => { gsap.ticker.remove(tick); trig.current = null; };
  }, { scope: root });
  const pick = (n: number) => { const t = trig.current; if (t) glide(t.start + (n / (N - 1)) * (t.end - t.start), 1.4); };
  return (
    <section ref={root} className="fib" data-tone="dark" id="fibres" style={{ height: `${(N - 1) * 130 + 100}vh` }}>
      <div className="fib-pin">
        {fail ? <Photo id={fibres[i].photo} decorative /> : <canvas ref={canvas} aria-hidden="true" />}
        <h2 className="sr">Our fibres</h2>
        <ul className="fib-list">{fibres.map((x, n) => <li key={x.id}><button aria-pressed={n === i} onClick={() => pick(n)}>{x.name}</button></li>)}</ul>
        <div className="fib-foot">
          {fibres.map((f, n) => (
            <div className="fib-panel" key={f.id} inert={n !== i}>
              <h3 className="fib-name display" aria-label={f.name}>{[...f.name].map((c, k) => <span key={k} aria-hidden="true">{c}</span>)}</h3>
              <div className="fib-info"><p className="lead">{f.line}</p><dl><div><dt>From</dt><dd>{f.origin}</dd></div><div><dt>Sold as</dt><dd>{f.forms}</dd></div></dl><TLink className="btn" href={`/quote?fibre=${f.id}`}>Get a price for {f.name.toLowerCase()}</TLink></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
