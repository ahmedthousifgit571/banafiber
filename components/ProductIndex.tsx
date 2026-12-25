"use client";
import { useRef } from "react";
import { products, range } from "@/content/products";
import { rangesIntro } from "@/content/ranges";
import { gsap, reduced, ScrollTrigger, useGSAP } from "@/lib/motion";
import { Heading } from "./Heading";
import { Hung } from "./Hung";
import { Ranges } from "./Ranges";
import { TLink } from "./Shell";
/** Every product on its own thread. They sway as the page moves, and when you touch one. */
export function ProductIndex() {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    if (reduced()) return; const all = gsap.utils.toArray<HTMLElement>(".item"), off: (() => void)[] = [];
    all.forEach((el, k) => {
      const s = el.querySelector<HTMLElement>(".item-swing")!, nudge = (deg: number) => { gsap.killTweensOf(s); gsap.timeline().to(s, { rotate: deg, duration: 0.28, ease: "power2.out" }).to(s, { rotate: 0, duration: 2.6, ease: "elastic.out(1, .22)" }); };
      ScrollTrigger.create({ trigger: el, start: "top 80%", onEnter: () => nudge(k % 2 ? 5 : -5) });
      const f = (e: PointerEvent) => { const r = el.getBoundingClientRect(); nudge(e.clientX < r.left + r.width / 2 ? -3.4 : 3.4); }; const b = el.querySelector<HTMLElement>(".item-stage")!; b.addEventListener("pointerenter", f); off.push(() => b.removeEventListener("pointerenter", f));
    });
    return () => off.forEach((f) => f());
  }, { scope: root });
  return (
    <div ref={root} className="index range" data-tone="light">
      <header><Heading as="h1">{range.page.heading}</Heading><p className="lead">{range.page.text}</p></header>
      <Ranges page />
      <header className="ready" id="ready"><h2 className="display plain">{rangesIntro.ready}</h2><p className="lead">{rangesIntro.readyText}</p></header>
      <div className="items">
        {products.map((p) => (
          <article className="item" key={p.id} id={p.id}>
            <div className="item-stage"><div className="item-swing"><Hung p={p} sizes="(max-width: 860px) 80vw, 45vw" alt={p.name} /></div></div>
            <div className="item-text"><h2>{p.name}</h2><p>{p.line}</p><dl><div><dt>Order from</dt><dd>{p.min} {p.unit}</dd></div>{p.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><TLink className="btn" href={`/quote?product=${p.id}`} aria-label={`Ask for a price: ${p.name}`}>Ask for a price</TLink></div>
          </article>
        ))}
      </div>
    </div>
  );
}
