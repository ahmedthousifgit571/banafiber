"use client";
import { useEffect, useRef, useState } from "react";
import { routes } from "@/content/site";
import type { Globe } from "@/lib/globe";
import { Heading } from "./Heading";
export function Routes() {
  const root = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null), globe = useRef<Globe | null>(null), tags = useRef<(HTMLSpanElement | null)[]>([]), cur = useRef(1);
  const [sel, setSel] = useState(1);
  useEffect(() => {
    let dead = false, g: Globe | null = null, shown = false; const size = () => g?.resize(canvas.current!.clientWidth, canvas.current!.clientHeight);
    const io = new IntersectionObserver(([e]) => { if (!g) return; if (e.isIntersecting) { g.start(); if (!shown && e.intersectionRatio > 0.3) { shown = true; g.reveal(); g.select(cur.current, routes.origin, routes.ports[cur.current]); } } else g.stop(); }, { threshold: [0, 0.35] });
    const boot = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; boot.disconnect(); (async () => { try { const { Globe } = await import("@/lib/globe"); if (dead) return; g = new Globe(canvas.current!, routes.origin, routes.ports); size(); await g.load(); if (dead) return; globe.current = g;
      g.onFrame = (at) => { tags.current.forEach((el, i) => { if (!el) return; const p = at(i); el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; el.style.opacity = p.front ? "1" : "0"; }); }; io.observe(canvas.current!); } catch (err) { console.warn(err); } })(); }, { rootMargin: "120%" });
    boot.observe(root.current!); addEventListener("resize", size);
    return () => { dead = true; io.disconnect(); boot.disconnect(); globe.current = null; g?.dispose(); removeEventListener("resize", size); };
  }, []);
  const pick = (i: number) => { setSel(i); cur.current = i; globe.current?.select(i, routes.origin, routes.ports[i]); };
  const last = useRef<[number, number] | null>(null), p = routes.ports[sel];
  return (
    <section ref={root} className="routes" data-tone="dark" id="routes">
      <div className="routes-text">
        <Heading>{routes.heading}</Heading><p>{routes.text}</p>
        <ul>{routes.ports.map((x, i) => <li key={x.name}><button aria-pressed={i === sel} onClick={() => pick(i)}><span>{x.name}</span><small>{x.country}</small></button></li>)}</ul>
        <p className="days" aria-live="polite"><strong>{p.days}</strong><span>days at sea from {routes.origin.name} to {p.name}</span></p>
      </div>
      <div className="globe" onPointerDown={(e) => { last.current = [e.clientX, e.clientY]; e.currentTarget.setPointerCapture(e.pointerId); globe.current?.grab(true); }} onPointerMove={(e) => { if (!last.current) return; globe.current?.move(e.clientX - last.current[0], e.clientY - last.current[1]); last.current = [e.clientX, e.clientY]; }} onPointerUp={() => { last.current = null; globe.current?.grab(false); }} onPointerCancel={() => { last.current = null; globe.current?.grab(false); }}>
        <canvas ref={canvas} aria-hidden="true" />
        {[routes.origin, ...routes.ports].map((x, i) => <span key={x.name} className="tag" data-on={i === 0 || i === sel + 1} ref={(e) => { tags.current[i] = e; }} aria-hidden="true"><b>{x.name}</b></span>)}
      </div>
    </section>
  );
}
