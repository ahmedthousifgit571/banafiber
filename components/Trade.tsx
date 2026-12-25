"use client";
import { useRef } from "react";
import { trade } from "@/content/site";
import { gsap, reduced, ScrollTrigger, upright, useGSAP } from "@/lib/motion";
import { Photo } from "./Photo";

const MIN = 0.07, MAX = 0.93, unit = gsap.utils.clamp(0, 1), keep = gsap.utils.clamp(MIN, MAX);

/**
 * Exports on the left, imports on the right, one divider between them.
 * Drag anywhere to slide it, tap a side to open that side, or use the arrow keys.
 */
export function Trade() {
  const root = useRef<HTMLElement>(null), handle = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const el = root.current!, knob = handle.current!, bodies = gsap.utils.toArray<HTMLElement>(".trade-body"), heads = gsap.utils.toArray<HTMLElement>(".trade h2"), s = { x: 0.5 };
    const inks = heads.map((h) => { const r = document.createRange(); r.selectNodeContents(h); return r; }); let sizes = [0, 0], pad = 0, wide = 1;
    const measure = () => { wide = el.clientWidth; pad = heads[0].offsetLeft; sizes = inks.map((r) => r.getBoundingClientRect().width); paint(); };
    let goal = 0.5, tween: gsap.core.Tween | null = null, touched = false;
    const paint = () => {
      el.style.setProperty("--x", s.x.toFixed(4));
      // Text shows only while its side is wide enough to hold it, so nothing rests half cut off
      const [from, span] = upright() ? [0.58, 0.1] : [0.37, 0.08]; [s.x, 1 - s.x].forEach((w, i) => { bodies[i].style.opacity = unit((w - from) / span).toFixed(3); heads[i].style.opacity = unit((w * wide - pad - sizes[i] * 0.95) / (sizes[i] * 0.12)).toFixed(3); });
      const pc = Math.round(s.x * 100); knob.setAttribute("aria-valuenow", String(pc)); knob.setAttribute("aria-valuetext", `${trade[0].title} ${pc}%, ${trade[1].title} ${100 - pc}%`);
    };
    const to = (x: number, seconds: number, ease = "power3.out") => { goal = keep(x); tween?.kill(); if (!seconds || reduced()) { s.x = goal; paint(); } else tween = gsap.to(s, { x: goal, duration: seconds, ease, onUpdate: paint }); };
    measure(); document.fonts.ready.then(measure);
    // First time on screen it slides open to the middle, which shows that it moves
    if (!reduced()) { s.x = goal = MAX; paint(); ScrollTrigger.create({ trigger: el, start: "top 45%", once: true, onEnter: () => { if (!touched) to(0.5, 1.7, "power3.inOut"); } }); }

    let id = -1, x0 = 0, from = 0, lastX = 0, lastT = 0, v = 0, moved = false;
    const down = (e: PointerEvent) => { if (e.button || id !== -1) return; id = e.pointerId; x0 = lastX = e.clientX; lastT = e.timeStamp; from = s.x; v = 0; moved = false; };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return; const dx = e.clientX - x0; if (!moved && Math.abs(dx) < 4) return;
      if (!moved) { moved = touched = true; el.setAttribute("data-held", ""); el.setPointerCapture(id); }
      const dt = Math.max(1, e.timeStamp - lastT); v = v * 0.6 + ((e.clientX - lastX) / dt) * 0.4; lastX = e.clientX; lastT = e.timeStamp; to(from + dx / el.clientWidth, 0.22, "power2.out");
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId !== id) return; id = -1; el.removeAttribute("data-held"); if (e.type === "pointercancel") return;
      if (moved) { if (Math.abs(v) > 0.2 && e.timeStamp - lastT < 80) to(goal + (v * 190) / el.clientWidth, 0.9); return; }
      touched = true; const r = el.getBoundingClientRect(), at = (e.clientX - r.left) / r.width, onKnob = Math.abs(at - s.x) * r.width < 40;
      to(onKnob ? 0.5 : at < s.x ? (s.x > 0.75 ? 0.5 : 0.84) : s.x < 0.25 ? 0.5 : 0.16, 1.1, "power3.inOut");
    };
    const key = (e: KeyboardEvent) => { const n = { ArrowLeft: goal - 0.06, ArrowDown: goal - 0.06, ArrowRight: goal + 0.06, ArrowUp: goal + 0.06, Home: MIN, End: MAX }[e.key]; if (n === undefined) return; e.preventDefault(); touched = true; to(n, 0.4); };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end); knob.addEventListener("keydown", key); addEventListener("resize", measure);
    return () => { tween?.kill(); el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", end); el.removeEventListener("pointercancel", end); knob.removeEventListener("keydown", key); removeEventListener("resize", measure); };
  }, { scope: root });
  return (
    <section ref={root} className="trade" data-tone="dark" id="trade">
      {trade.map((t, i) => (
        <article key={t.id} data-side={i ? "in" : "out"}>
          <div className="trade-pic"><Photo id={t.photo} decorative /></div>
          <h2 className="display">{t.title}</h2>
          <div className="trade-body"><p className="lead">{t.text}</p><ul>{t.items.map((x) => <li key={x}>{x}</li>)}</ul></div>
        </article>
      ))}
      <div ref={handle} className="divider" role="slider" tabIndex={0} aria-label={`Compare ${trade[0].title.toLowerCase()} and ${trade[1].title.toLowerCase()}`} aria-orientation="horizontal" aria-valuemin={0} aria-valuemax={100} aria-valuenow={50}><i aria-hidden="true" /><svg viewBox="0 0 44 24" aria-hidden="true"><path d="M13 4 5 12l8 8" /><path d="m31 4 8 8-8 8" /></svg></div>
    </section>
  );
}
