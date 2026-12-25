"use client";
import Image from "next/image";
import { useRef } from "react";
import { ranges, rangesIntro } from "@/content/ranges";
import { gsap, reduced, useGSAP } from "@/lib/motion";
import { Heading } from "./Heading";
import { TLink } from "./Shell";
/** Four strips of pictures that pass back and forth like a shuttle. Scrolling throws them faster. */
export function Ranges({ page = false }: { page?: boolean }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(() => {
    const el = root.current!, rows = gsap.utils.toArray<HTMLElement>(".pass", el).map((row, i) => ({ row, track: row.querySelector<HTMLElement>(".pass-track")!, dir: i % 2 ? 1 : -1, x: 0, w: 1, slow: 1, hover: false }));
    const measure = () => rows.forEach((r) => { r.w = r.track.scrollWidth / 2; r.track.style.transform = `translate3d(${(((r.x % r.w) - r.w) % r.w).toFixed(1)}px,0,0)`; }); measure();
    const size = new ResizeObserver(measure); size.observe(el);
    if (reduced()) return () => size.disconnect();
    rows.forEach(({ row }) => gsap.from(row, { "--line": 0, duration: 1.4, ease: "power3.inOut", scrollTrigger: { trigger: row, start: "top 92%" } }));
    let near = false, y = scrollY, v = 0; const watch = new IntersectionObserver(([e]) => { near = e.isIntersecting; y = scrollY; }, { rootMargin: "20%" }); watch.observe(el);
    const over = rows.map((r) => { const a = (e: PointerEvent) => { if (e.pointerType === "mouse") r.hover = true; }, b = () => { r.hover = false; }; r.row.addEventListener("pointerenter", a); r.row.addEventListener("pointerleave", b); return () => { r.row.removeEventListener("pointerenter", a); r.row.removeEventListener("pointerleave", b); }; });
    const tick = (_: number, ms: number) => {
      if (!near) return; const dt = Math.min(ms / 1000, 0.05), moved = Math.max(-120, Math.min(120, scrollY - y)); y = scrollY; v += (moved - v) * Math.min(1, dt * 9);
      for (const r of rows) { r.slow += ((r.hover ? 0.15 : 1) - r.slow) * Math.min(1, dt * 5); r.x += r.dir * (34 * dt * r.slow + v * 0.42); r.track.style.transform = `translate3d(${(((r.x % r.w) - r.w) % r.w).toFixed(1)}px,0,0)`; }
    };
    gsap.ticker.add(tick); return () => { gsap.ticker.remove(tick); watch.disconnect(); size.disconnect(); over.forEach((f) => f()); };
  }, { scope: root });
  return (
    <section ref={root} className="passes" data-tone="light" data-page={page} id="ranges">
      <header>{page ? <h2 className="display plain">{rangesIntro.heading}</h2> : <Heading>{rangesIntro.heading}</Heading>}<p className="lead">{rangesIntro.text}</p></header>
      {ranges.map((r) => (
        <TLink className="pass" key={r.id} href={`/products/${r.id}`}>
          <span className="pass-name"><strong>{r.name}</strong><span>{r.line}</span></span>
          <span className="pass-view" aria-hidden="true"><span className="pass-track">{[...r.strip, ...r.strip].map((p, i) => <Image key={i} src={p.src} alt="" width={p.w} height={p.h} sizes="(max-width: 860px) 200px, 340px" draggable={false} style={{ aspectRatio: `${p.w}/${p.h}` }} />)}</span></span>
        </TLink>
      ))}
    </section>
  );
}
