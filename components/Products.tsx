"use client";
import { useRef, useState } from "react";
import { products, range } from "@/content/products";
import { gsap, reduced, ScrollTrigger, upright, useGSAP } from "@/lib/motion";
import { Heading } from "./Heading";
import { Hung } from "./Hung";
import { Photo } from "./Photo";
import { TLink, useShell } from "./Shell";

const N = products.length, unit = gsap.utils.clamp(0, 1), STEP = 46; // STEP: how far to scroll per product, in % of the screen height

/**
 * The range hangs from a turning ring, like a ceiling mobile. Scrolling, dragging and tapping all turn it,
 * and each piece swings on its thread with the movement.
 */
export function Products() {
  const root = useRef<HTMLDivElement>(null), pin = useRef<HTMLDivElement>(null), back = useRef<HTMLDivElement>(null), trig = useRef<ScrollTrigger | null>(null), dragged = useRef(false), [i, setI] = useState(0), { glide } = useShell();
  useGSAP(() => {
    const sec = root.current!, view = pin.current!, calm = reduced();
    const items = gsap.utils.toArray<HTMLElement>(".hang", sec).map((el) => ({ el, swing: el.firstElementChild as HTMLElement, x: 0, v: 0, a: 0, w: 0, lit: -1, z: 99 }));
    const panels = gsap.utils.toArray<HTMLElement>(".good", sec);
    let raw = 0, moved = 0, pos = 0, shown = 0, near = false, first = true, W = 1, up = false, time = 0;
    const measure = () => { W = view.clientWidth; up = upright(); first = true; };
    const paint = (dt: number) => {
      const R = W * (up ? 0.74 : 0.43); time += dt;
      items.forEach((o, k) => {
        const d = gsap.utils.wrap(-N / 2, N / 2, k - pos), t = d / (N / 2), th = Math.PI * (t * 3) / (1 + 2 * Math.abs(t)), x = Math.sin(th) * R, z = (Math.cos(th) + 1) / 2, s = 0.3 + 0.7 * z ** 2.2;
        const jump = first || Math.abs(x - o.x) > R, v = jump || !dt ? 0 : (x - o.x) / dt;
        // A pendulum: pushed by any change in speed, pulled back by its own weight
        if (!calm && dt) { o.w += (-26 * o.a - 2.3 * o.w) * dt - gsap.utils.clamp(-22, 22, ((v - o.v) / W) * 46); o.a = gsap.utils.clamp(-9, 9, o.a + o.w * dt); }
        o.x = x; o.v = v;
        o.el.style.transform = `translate3d(${x.toFixed(2)}px,0,0) scale(${s.toFixed(4)})`;
        o.swing.style.transform = `rotate(${(calm ? 0 : o.a + Math.sin(time * 0.9 + k * 2.1) * 0.35).toFixed(3)}deg)`;
        const order = Math.round(z * 100); if (order !== o.z) { o.z = order; o.el.style.zIndex = String(order); }
        const lit = Math.round((0.3 + 0.7 * z ** 1.5) * 40) / 40; if (lit !== o.lit) { o.lit = lit; o.swing.style.filter = lit > 0.985 ? "none" : `brightness(${lit})`; }
      });
      first = false;
      panels.forEach((el, k) => { const d = k - pos, on = 1 - unit((Math.abs(d) - 0.1) / 0.36); el.style.visibility = on ? "visible" : "hidden"; if (on) { el.style.opacity = on.toFixed(3); el.style.transform = `translate3d(${(d * (up ? 26 : 13)).toFixed(2)}vw,0,0)`; } });
      if (back.current && !calm) back.current.style.transform = `translate3d(${(-pos / (N - 1) * 9).toFixed(3)}%,0,0)`;
      const now = Math.round(pos); if (now !== shown) { shown = now; setI(now); }
    };
    const st = trig.current = ScrollTrigger.create({ trigger: sec, start: "top top", end: "bottom bottom", onUpdate: (t) => { raw = t.progress * (N - 1); moved = performance.now(); }, onRefresh: measure });
    const seen = ScrollTrigger.create({ trigger: sec, start: "top bottom", end: "bottom top", onToggle: (t) => { near = t.isActive; first = true; } }); near = seen.isActive; raw = pos = st.progress * (N - 1); measure();
    let held = false;
    const tick = (_: number, ms: number) => {
      if (!near) return; const dt = Math.min(ms / 1000, 0.034), f = Math.floor(raw), rest = !held && performance.now() - moved > 160;
      let goal = held ? raw : f + unit((raw - f - 0.12) / 0.76); if (rest || calm) goal = Math.round(goal); // stop between two and the nearer one comes forward
      pos = calm ? goal : pos + (goal - pos) * (1 - Math.exp(-dt * (rest ? 4.6 : 8.5))); if (Math.abs(goal - pos) < 0.0004) pos = goal; paint(dt);
    };
    paint(0); gsap.ticker.add(tick);

    // Dragging moves the page itself, so there is only ever one position
    const to = (y: number, s = 0) => glide(gsap.utils.clamp(st.start, st.end, y), s), per = () => (st.end - st.start) / (N - 1);
    let id = -1, x0 = 0, y0 = 0, lastX = 0, lastT = 0, v = 0;
    const down = (e: PointerEvent) => { if (e.button || id !== -1) return; id = e.pointerId; x0 = lastX = e.clientX; y0 = gsap.utils.clamp(st.start, st.end, scrollY); lastT = e.timeStamp; v = 0; dragged.current = false; };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return; const dx = e.clientX - x0; if (!held) { if (Math.abs(dx) < 6) return; held = dragged.current = true; view.setPointerCapture(id); view.setAttribute("data-held", ""); }
      const dt = Math.max(1, e.timeStamp - lastT); v = v * 0.6 + ((e.clientX - lastX) / dt) * 0.4; lastX = e.clientX; lastT = e.timeStamp; to(y0 - (dx / (W * (up ? 0.6 : 0.34))) * per());
    };
    const end = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; if (!held) return; held = false; view.removeAttribute("data-held"); if (e.type === "pointercancel") return; const at = (scrollY - st.start) / per(), n = Math.abs(v) > 0.25 && e.timeStamp - lastT < 80 ? (v < 0 ? Math.ceil(at) : Math.floor(at)) - (Math.abs(v) > 1.6 ? Math.sign(v) : 0) : Math.round(at); to(st.start + n * per(), 0.9); };
    const wheel = (e: WheelEvent) => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); to(scrollY + e.deltaX); };
    const key = (e: KeyboardEvent) => { const s = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!s) return; e.preventDefault(); to(st.start + (Math.round(raw) + s) * per(), 0.8); };
    view.addEventListener("pointerdown", down); view.addEventListener("pointermove", move); view.addEventListener("pointerup", end); view.addEventListener("pointercancel", end); view.addEventListener("wheel", wheel, { passive: false }); view.addEventListener("keydown", key);
    return () => { gsap.ticker.remove(tick); trig.current = null; view.removeEventListener("pointerdown", down); view.removeEventListener("pointermove", move); view.removeEventListener("pointerup", end); view.removeEventListener("pointercancel", end); view.removeEventListener("wheel", wheel); view.removeEventListener("keydown", key); };
  }, { scope: root });
  const pick = (n: number) => { const t = trig.current; if (t && !dragged.current) glide(t.start + (gsap.utils.clamp(0, N - 1, n) / (N - 1)) * (t.end - t.start), 0.9 + Math.min(1.3, Math.abs(n - i) * 0.12)); };
  return (
    <section className="goods" data-tone="dark" id="products">
      <header className="goods-head"><Heading>{range.heading}</Heading><div><p className="lead">{range.text}</p><TLink className="btn" href="/products">{range.all}</TLink></div></header>
      <div ref={root} style={{ height: `${(N - 1) * STEP + 100}vh` }}>
      <div ref={pin} className="goods-pin" tabIndex={0} role="region" aria-label={`${range.heading}. Use the left and right arrow keys to turn the ring.`}>
        <div ref={back} className="goods-back"><Photo id="leaves" decorative /></div>
        <div className="ring" aria-hidden="true">{products.map((p, n) => <div className="hang" key={p.id}><div onClick={() => pick(n)}><Hung p={p} sizes="(max-width: 860px) 70vw, 40vw" /></div></div>)}</div>
        <div className="goods-foot">
          <div className="turn"><button aria-label="Previous product" disabled={i === 0} onClick={() => { dragged.current = false; pick(i - 1); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg></button><span>{i + 1} of {N}</span><button aria-label="Next product" disabled={i === N - 1} onClick={() => { dragged.current = false; pick(i + 1); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg></button><TLink href="/products">{range.all}</TLink></div>
          {products.map((p, n) => (
            <article className="good" key={p.id} inert={n !== i}>
              <h3 className="display">{p.short}</h3>
              <div className="good-info"><p className="lead">{p.line}</p><dl><div><dt>Order from</dt><dd>{p.min} {p.unit}</dd></div>{p.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><TLink className="btn" href={`/quote?product=${p.id}`}>Ask for a price</TLink></div>
            </article>
          ))}
        </div>
      </div>
      </div>
    </section>
  );
}
