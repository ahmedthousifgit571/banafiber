"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { rangesIntro, type Piece, type RangeId } from "@/content/ranges";
import { gsap, reduced } from "@/lib/motion";
import { TLink, useShell } from "./Shell";
/** One piece at a time, full screen. Swipe, drag, use the arrows or the arrow keys. It grows out of the picture you chose. */
export function Viewer({ items, range, start, from, rect, close }: { items: Piece[]; range: RangeId; start: number; from: DOMRect; rect: (i: number) => DOMRect | null; close: () => void }) {
  const box = useRef<HTMLDialogElement>(null), track = useRef<HTMLDivElement>(null), at = useRef(start), leaving = useRef(false), [i, setI] = useState(start), { hold } = useShell(), N = items.length;
  const slide = (n: number, s = 0.75) => { const k = Math.max(0, Math.min(N - 1, n)); at.current = k; setI(k); gsap.to(track.current, { xPercent: -100 * k, x: 0, duration: reduced() ? 0 : s, ease: "power3.out", overwrite: true }); };
  const shut = () => {
    if (leaving.current) return; leaving.current = true; const im = box.current!.querySelector<HTMLElement>(`[data-n="${at.current}"] img`), to = rect(at.current), done = () => { hold(false); close(); };
    if (reduced() || !im || !to || to.bottom < 0 || to.top > innerHeight) { gsap.to(box.current, { autoAlpha: 0, duration: 0.25, onComplete: done }); return; }
    const a = im.getBoundingClientRect(); gsap.to(box.current!.querySelectorAll(".view-text, .view-bar"), { autoAlpha: 0, duration: 0.2 }); gsap.to(box.current, { "--veil": 0, duration: 0.55 });
    gsap.to(im, { x: to.left + to.width / 2 - a.left - a.width / 2, y: to.top + to.height / 2 - a.top - a.height / 2, scale: to.width / a.width, duration: 0.6, ease: "power3.inOut", onComplete: done });
  };
  const act = useRef({ slide, shut }); act.current = { slide, shut };
  useEffect(() => {
    const d = box.current!, t = track.current!; gsap.set(t, { xPercent: -100 * start }); d.showModal(); hold(true); d.scrollLeft = 0;
    const im = d.querySelector<HTMLElement>(`[data-n="${start}"] img`)!; let ctx: gsap.Context | undefined;
    if (!reduced()) ctx = gsap.context(() => { const b = im.getBoundingClientRect(); gsap.fromTo(d, { "--veil": 0 }, { "--veil": 1, duration: 0.5 }); gsap.from(im, { x: from.left + from.width / 2 - b.left - b.width / 2, y: from.top + from.height / 2 - b.top - b.height / 2, scale: from.width / b.width, duration: 0.85, ease: "power3.inOut", clearProps: "transform" }); gsap.from(d.querySelectorAll(".view-text, .view-bar"), { autoAlpha: 0, y: 16, duration: 0.6, delay: 0.45, clearProps: "all" }); });
    let id = -1, x0 = 0, dx = 0, t0 = 0;
    const down = (e: PointerEvent) => { if (e.button || (e.target as HTMLElement).closest("a, button")) return; id = e.pointerId; x0 = e.clientX; dx = 0; t0 = e.timeStamp; };
    const move = (e: PointerEvent) => { if (e.pointerId !== id) return; dx = e.clientX - x0; if (Math.abs(dx) > 6 && !t.hasPointerCapture(id)) t.setPointerCapture(id); const edge = (at.current === 0 && dx > 0) || (at.current === N - 1 && dx < 0); gsap.set(t, { x: dx * (edge ? 0.25 : 1) }); };
    const up = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; const fast = Math.abs(dx) / Math.max(1, e.timeStamp - t0) > 0.45; act.current.slide(at.current + (Math.abs(dx) > innerWidth * 0.18 || (fast && Math.abs(dx) > 20) ? -Math.sign(dx) : 0)); };
    const key = (e: KeyboardEvent) => { const s = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (s) { e.preventDefault(); act.current.slide(at.current + s); } }, esc = (e: Event) => { e.preventDefault(); act.current.shut(); };
    t.addEventListener("pointerdown", down); t.addEventListener("pointermove", move); t.addEventListener("pointerup", up); t.addEventListener("pointercancel", up); d.addEventListener("keydown", key); d.addEventListener("cancel", esc);
    return () => { ctx?.revert(); hold(false); d.close(); t.removeEventListener("pointerdown", down); t.removeEventListener("pointermove", move); t.removeEventListener("pointerup", up); t.removeEventListener("pointercancel", up); d.removeEventListener("keydown", key); d.removeEventListener("cancel", esc); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <dialog ref={box} className="view" aria-label="A closer look" data-lenis-prevent>
      <div className="view-track" ref={track}>
        {items.map((p, n) => (
          <figure key={p.id} data-n={n} inert={n !== i}>
            {Math.abs(n - i) < 3 && <><Image src={p.pic.src} alt={p.name} width={p.pic.w} height={p.pic.h} sizes="(max-width: 860px) 92vw, 56vw" quality={85} loading="eager" draggable={false} style={{ "--ar": p.pic.w / p.pic.h } as React.CSSProperties} />
            <figcaption className="view-text"><h2 className="display plain">{p.name}</h2><p className="lead">{p.line}</p>{p.cloth && <p>{p.cloth}</p>}<TLink className="btn" href={`/quote?product=${encodeURIComponent(`${range}:${p.name}`)}`} onClick={() => hold(false)}>{rangesIntro.ask}</TLink></figcaption></>}
          </figure>
        ))}
      </div>
      <div className="view-bar"><button onClick={() => slide(i - 1)} disabled={i === 0} aria-label="Previous"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg></button><span aria-live="polite">{i + 1} of {N}</span><button onClick={() => slide(i + 1)} disabled={i === N - 1} aria-label="Next"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg></button></div>
      <button className="view-close" onClick={shut}>Close</button>
    </dialog>
  );
}
