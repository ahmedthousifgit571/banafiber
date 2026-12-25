"use client";
import { useRef } from "react";
import { journey } from "@/content/site";
import { gsap, reduced, ScrollTrigger, useGSAP } from "@/lib/motion";
import { Heading } from "./Heading";
import { Photo } from "./Photo";
import { useShell } from "./Shell";

const unit = gsap.utils.clamp(0, 1);

/** Scrolling down holds the section still and carries the cards along to the last one. Dragging does the same. */
export function Journey() {
  const root = useRef<HTMLElement>(null), pin = useRef<HTMLDivElement>(null), rail = useRef<HTMLOListElement>(null), bar = useRef<HTMLSpanElement>(null), cursor = useRef<HTMLDivElement>(null), { glide } = useShell();
  useGSAP(() => {
    const sec = root.current!, view = pin.current!, el = rail.current!, calm = reduced();
    const cards = gsap.utils.toArray<HTMLElement>(".card").map((c) => ({ c, frame: c.querySelector<HTMLElement>(".frame")!, photo: c.querySelector<HTMLElement>(".photo")!, text: c.querySelector<HTMLElement>(".card-text")!, left: 0, width: 0 }));
    let dist = 0, W = 1;
    // The section is exactly as tall as the sideways journey is long, so the cards keep pace with the scroll
    const measure = () => { W = view.clientWidth; dist = Math.max(0, el.scrollWidth - W); cards.forEach((k) => { k.left = k.c.offsetLeft; k.width = k.c.offsetWidth; }); sec.style.height = `${Math.round(view.offsetHeight * 1.12 + dist)}px`; };
    const paint = (p: number) => {
      const x = -dist * p; el.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`; if (bar.current) bar.current.style.transform = `scaleX(${p.toFixed(4)})`; if (calm) return;
      for (const k of cards) {
        const l = k.left + x; if (l > W * 1.3 || l + k.width < -W * 0.3) continue;
        const mid = (l + k.width / 2) / W - 0.5, q = unit((W * 1.04 - l) / (W * 0.34)), e = 1 - (1 - q) ** 3;
        k.photo.style.transform = `translate3d(${(mid * -8).toFixed(2)}%,0,0) scale(1.18)`; k.frame.style.clipPath = `inset(${((1 - e) * 22).toFixed(2)}% 0 0 0)`; k.text.style.transform = `translate3d(${((1 - e) * 90).toFixed(1)}px,0,0)`; k.text.style.opacity = e.toFixed(3);
      }
    };
    measure(); ScrollTrigger.addEventListener("refreshInit", measure);
    const st = ScrollTrigger.create({ trigger: sec, start: "top top", end: () => `+=${dist}`, invalidateOnRefresh: true, onUpdate: (t) => paint(t.progress), onRefresh: (t) => paint(t.progress) }); paint(st.progress);

    // Drag, sideways trackpad swipe and arrow keys all move the page, so there is only ever one position
    const from = () => gsap.utils.clamp(st.start, st.end, window.scrollY), to = (y: number, s = 0) => glide(gsap.utils.clamp(st.start, st.end, y), s);
    let held = false, x0 = 0, y0 = 0, lastX = 0, lastT = 0, v = 0;
    const down = (e: PointerEvent) => { if (e.button) return; held = true; x0 = lastX = e.clientX; y0 = from(); lastT = e.timeStamp; v = 0; };
    const move = (e: PointerEvent) => { if (!held) return; const dx = e.clientX - x0; if (Math.abs(dx) < 5 && !sec.hasAttribute("data-held")) return; if (!sec.hasAttribute("data-held")) { sec.setAttribute("data-held", ""); view.setPointerCapture(e.pointerId); }
      const dt = Math.max(1, e.timeStamp - lastT); v = v * 0.6 + ((e.clientX - lastX) / dt) * 0.4; lastX = e.clientX; lastT = e.timeStamp; to(y0 - dx * 1.25); };
    const up = (e: PointerEvent) => { if (!held) return; held = false; if (sec.hasAttribute("data-held")) { sec.removeAttribute("data-held"); if (e.type === "pointerup" && Math.abs(v) > 0.15) to(window.scrollY - v * 420, 1.1); } };
    const wheel = (e: WheelEvent) => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); to(from() + e.deltaX); };
    const key = (e: KeyboardEvent) => { const s = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!s) return; e.preventDefault(); to(from() + s * W * 0.45, 0.9); };
    const qx = gsap.quickTo(cursor.current, "x", { duration: 0.45, ease: "power3" }), qy = gsap.quickTo(cursor.current, "y", { duration: 0.45, ease: "power3" }), follow = (e: PointerEvent) => { const r = view.getBoundingClientRect(); qx(e.clientX - r.left); qy(e.clientY - r.top); };
    view.addEventListener("pointerdown", down); view.addEventListener("pointermove", move); view.addEventListener("pointermove", follow); view.addEventListener("pointerup", up); view.addEventListener("pointercancel", up); view.addEventListener("wheel", wheel, { passive: false }); view.addEventListener("keydown", key);
    return () => { ScrollTrigger.removeEventListener("refreshInit", measure); view.removeEventListener("pointerdown", down); view.removeEventListener("pointermove", move); view.removeEventListener("pointermove", follow); view.removeEventListener("pointerup", up); view.removeEventListener("pointercancel", up); view.removeEventListener("wheel", wheel); view.removeEventListener("keydown", key); };
  }, { scope: root });
  return (
    <section ref={root} className="journey" data-tone="light" id="journey">
      <div ref={pin} className="journey-pin" tabIndex={0} role="region" aria-label={`${journey.heading}. Use the left and right arrow keys to move.`}>
        <ol ref={rail} className="rail">
          <li className="journey-intro"><Heading>{journey.heading}</Heading><p className="lead">{journey.hint}</p></li>
          {journey.steps.map((s) => <li key={s.title} className="card" data-size={s.size}><div className="frame"><Photo id={s.photo} sizes="(max-width: 860px) 640px, 50vw" /></div><div className="card-text"><h3>{s.title}</h3><p>{s.text}</p></div></li>)}
        </ol>
        <div className="track" aria-hidden="true"><span ref={bar} /></div>
        <div className="drag" ref={cursor} aria-hidden="true"><span>Drag</span></div>
      </div>
    </section>
  );
}
