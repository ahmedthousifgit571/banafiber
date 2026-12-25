"use client";
import Image from "next/image";
import { useRef } from "react";
import { clothes, homeware, ranges, rangesIntro, type RangeId } from "@/content/ranges";
import { gsap, reduced, useGSAP } from "@/lib/motion";
import { Cloths } from "./Cloths";
import { Gallery } from "./Gallery";
import { Heading } from "./Heading";
import { Scenes } from "./Scenes";
import { TLink, useShell } from "./Shell";
export function RangePage({ id }: { id: RangeId }) {
  const root = useRef<HTMLDivElement>(null), { open } = useShell(), k = ranges.findIndex((x) => x.id === id), r = ranges[k], next = ranges[(k + 1) % ranges.length];
  useGSAP(() => {
    if (reduced()) return; const bars = gsap.utils.toArray<HTMLElement>(".rh-warp i");
    // The picture is uncovered by threads drawn up and down in turn
    if (!open) return; bars.forEach((b, i) => gsap.set(b, { transformOrigin: i % 2 ? "50% 0%" : "50% 100%" })); gsap.to(bars, { scaleY: 0, duration: 1.3, ease: "power4.inOut", stagger: { each: 0.05, from: "center" } });
    gsap.fromTo(".rh-pic img", { scale: 1.25 }, { scale: 1, duration: 2.2, ease: "power3.out" });
    gsap.to(".rh-pic", { yPercent: 14, ease: "none", scrollTrigger: { trigger: ".rh", start: "top top", end: "bottom top", scrub: true } });
  }, { scope: root, dependencies: [open] });
  return (
    <div ref={root} style={{ "--tone": r.tone } as React.CSSProperties}>
      <section className="rh" data-tone="dark">
        <div className="rh-frame"><div className="rh-pic"><Image src={r.hero.src} alt="" fill sizes="(max-width: 860px) 100vw, 50vw" quality={85} preload draggable={false} /></div><div className="rh-warp" aria-hidden="true">{Array.from({ length: 11 }, (_, i) => <i key={i} />)}</div></div>
        <div className="rh-text"><nav aria-label="Ranges">{ranges.map((x) => <TLink key={x.id} href={`/products/${x.id}`} aria-current={x.id === id ? "page" : undefined}>{x.name}</TLink>)}</nav><div><Heading as="h1">{r.heading}</Heading><p className="lead">{r.text}</p></div></div>
      </section>
      {id === "clothing" && <Gallery items={clothes} range={id} />}{id === "home" && <Gallery items={homeware} range={id} />}{id === "fabric" && <Cloths />}{id === "interiors" && <Scenes />}
      <TLink className="nextup" href={`/products/${next.id}`} data-tone="dark" style={{ "--tone": next.tone } as React.CSSProperties}><span className="nextup-pic" aria-hidden="true"><Image src={next.hero.src} alt="" fill sizes="(max-width: 860px) 100vw, 40vw" /></span><span>{rangesIntro.next}</span><strong className="display">{next.name}</strong><span>{next.line}</span></TLink>
    </div>
  );
}
