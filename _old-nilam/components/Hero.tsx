"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { flight, hero, houseTypes, plots, site, statusLabel } from "@/content/site";
import { gsap, reduced, ScrollTrigger, useGSAP } from "@/lib/motion";
import { stage } from "@/lib/stage";
import { HourDial } from "./HourDial";
import { TLink, useShell } from "./Shell";

export function Hero() {
  const root = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null), pins = useRef<(HTMLButtonElement | null)[]>([]);
  const { progress, open } = useShell();
  const [sel, setSel] = useState<number | null>(null), [onPlan, setOnPlan] = useState(false), [failed, setFailed] = useState(false);

  // Scene lifecycle
  useEffect(() => {
    let dead = false, hill: import("@/lib/scene/hillside").Hillside | null = null;
    const size = () => hill?.resize(innerWidth, canvas.current!.clientHeight);
    const point = (e: PointerEvent) => hill?.pointer.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    (async () => {
      try {
        progress(0.08);
        const { Hillside } = await import("@/lib/scene/hillside");
        if (dead) return;
        const small = matchMedia("(max-width: 820px), (pointer: coarse)").matches;
        hill = new Hillside(canvas.current!, small ? "low" : "high");
        hill.snap = reduced(); hill.rise = reduced() ? 1 : 0;
        size();
        await Promise.all([hill.build((p) => !dead && progress(0.1 + p * 0.8)), document.fonts.load(`700 100px "Anek Malayalam Variable"`)]);
        if (dead) { hill.dispose(); return; }
        hill.setTitle(hero.heading, `"Anek Malayalam Variable"`);
        const out = { x: 0, y: 0 };
        hill.onFrame = (h) => {
          if (h.plan < 0.4) return;
          plots.forEach((p, i) => { h.project(p.id, out); const el = pins.current[i]; if (el) el.style.transform = `translate3d(${out.x.toFixed(1)}px,${out.y.toFixed(1)}px,0) translate(-50%,-50%)`; });
        };
        stage.set(hill);
      } catch (err) {
        console.warn("3D scene unavailable, showing a still instead.", err);
        if (!dead) setFailed(true);
      }
      if (!dead) progress(1);
    })();
    addEventListener("resize", size); addEventListener("pointermove", point, { passive: true });
    return () => { dead = true; removeEventListener("resize", size); removeEventListener("pointermove", point); if (stage.hill === hill) stage.set(null); if (hill?.running) hill.dispose(); };
  }, [progress]);

  // The name rises from behind the ridges once the loader opens
  useEffect(() => {
    if (!open || !stage.hill || reduced()) return;
    const t = gsap.to(stage.hill, { rise: 1, duration: 2.4, ease: "power3.out" });
    return () => { t.kill(); };
  }, [open]);

  useGSAP(() => {
    const set = (k: "flight" | "plan") => (v: number) => { if (stage.hill) stage.hill[k] = v; };
    const s = { flight: 0, plan: 0 }, push = () => { set("flight")(s.flight); set("plan")(s.plan); };
    const io = ScrollTrigger.create({ trigger: root.current, start: "top bottom", end: "bottom top", onToggle: (t) => stage.show("hero", t.isActive) });
    stage.show("hero", true);
    const cap = gsap.utils.toArray<HTMLElement>(".flight-text"), q = gsap.utils.selector(root);
    gsap.set(cap, { autoAlpha: 0, y: 50 }); gsap.set(q(".plan-ui"), { autoAlpha: 0 });
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: true,
        onUpdate: (t) => { push(); const p = t.progress > 0.77; setOnPlan(p); if (!p) setSel(null); } },
    });
    tl.to(q(".hero-open"), { autoAlpha: 0, y: -60, duration: 0.6 }, 0.1)
      .to(s, { flight: 0.125, duration: 1.7, ease: "sine.inOut" }, 0)
      .to(cap[0], { autoAlpha: 1, y: 0, duration: 0.4 }, 1.2).to(s, { flight: 0.15, duration: 0.8 }, 1.7).to(cap[0], { autoAlpha: 0, y: -50, duration: 0.4 }, 2.3)
      .to(s, { flight: 0.5, duration: 2.5, ease: "sine.inOut" }, 2.5)
      .to(cap[1], { autoAlpha: 1, y: 0, duration: 0.4 }, 4.7).to(s, { flight: 0.52, duration: 1 }, 5).to(cap[1], { autoAlpha: 0, y: -50, duration: 0.4 }, 5.7)
      .to(s, { flight: 0.875, duration: 2.4, ease: "sine.inOut" }, 6).to(s, { plan: 1, duration: 1.1 }, 7.2)
      .to(q(".dial"), { autoAlpha: 0, duration: 0.4 }, 7.2)
      .to([cap[2], ...q(".plan-ui")], { autoAlpha: 1, y: 0, duration: 0.4 }, 8.1)
      .to(s, { flight: 1, duration: 2 }, 8.4);
    const off = stage.ready((h) => { h.mode = "flight"; push(); });
    return () => { off(); io.kill(); stage.show("hero", false); };
  }, { scope: root });

  const choose = useCallback((id: number | null) => { setSel(id); if (stage.hill) stage.hill.selected = id; }, []);
  useEffect(() => { if (sel === null && stage.hill) stage.hill.selected = null; }, [sel]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && choose(null);
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [choose]);

  const plot = plots.find((p) => p.id === sel);
  return (
    <>
      <canvas ref={canvas} className="stage" aria-hidden="true" hidden={failed} />
      {failed && <div className="stage stage-still" aria-hidden="true" />}
      <section ref={root} className="hero" data-tone="dark" id="top">
        <div className="hero-pin">
          <div className="hero-open">
            <h1 className={failed ? "hero-name" : "sr"}>{site.name}</h1>
            <p>{hero.intro}</p>
          </div>
          <HourDial />
          {flight.map((f, i) => (
            <div className="flight-text" key={f.heading} data-plan={i === 2 || undefined}>
              <h2>{f.heading}</h2><p>{f.body}</p>
            </div>
          ))}
          <div className="plan-ui" inert={!onPlan}>
            {plots.map((p, i) => (
              <button key={p.id} ref={(e) => { pins.current[i] = e; }} className="pin" data-status={p.status} aria-pressed={sel === p.id}
                aria-label={`Plot ${p.id}, ${houseTypes[p.type].name}, ${statusLabel[p.status]}`} onClick={() => choose(sel === p.id ? null : p.id)}>{p.id}</button>
            ))}
            <ul className="legend">{(["available", "reserved", "sold"] as const).map((s) => <li key={s} data-status={s}>{statusLabel[s]}</li>)}</ul>
          </div>
          <aside className="plot-card" data-open={!!plot} inert={!plot} aria-live="polite">
            {plot && (<>
              <button className="close" onClick={() => choose(null)} aria-label="Close plot details"><i /><i /></button>
              <h3>Plot {plot.id}</h3>
              <p>{plot.note}</p>
              <dl>
                <div><dt>House</dt><dd>{houseTypes[plot.type].name}</dd></div>
                <div><dt>Altitude</dt><dd>{plot.altitude.toLocaleString("en")} m</dd></div>
                <div><dt>Status</dt><dd>{statusLabel[plot.status]}</dd></div>
              </dl>
              {plot.status === "sold"
                ? <TLink className="btn" href="/houses">See other plots</TLink>
                : <TLink className="btn" href={`/visit?plot=${plot.id}`}>Visit plot {plot.id}</TLink>}
            </>)}
          </aside>
        </div>
      </section>
    </>
  );
}
