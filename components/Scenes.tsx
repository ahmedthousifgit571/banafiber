"use client";
import Image from "next/image";
import { useRef } from "react";
import { rangesIntro, scenes } from "@/content/ranges";
import { gsap, reduced, useGSAP } from "@/lib/motion";
import { TLink } from "./Shell";
/** Full-screen rooms. Each one slides up over the last, which sinks back behind it. */
export function Scenes() {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    if (reduced()) return; const all = gsap.utils.toArray<HTMLElement>(".room");
    all.forEach((el, i) => {
      const pic = el.querySelector(".room-pic"), after = all[i + 1];
      gsap.fromTo(pic, { scale: 1.24 }, { scale: 1.04, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "top top", scrub: true } });
      gsap.from(el.querySelectorAll(".room-text > *"), { y: 60, autoAlpha: 0, duration: 1, stagger: 0.08, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 42%" } });
      if (after) gsap.to(el.firstElementChild, { yPercent: -16, "--dim": 0.72, ease: "none", scrollTrigger: { trigger: after, start: "top bottom", end: "top top", scrub: true } });
    });
  }, { scope: root });
  return (
    <div ref={root} className="rooms" data-tone="dark">
      {scenes.map((s) => <section className="room" key={s.title}><div className="room-in"><div className="room-pic"><Image src={s.pic.src} alt={s.title} fill sizes="100vw" quality={85} style={{ objectPosition: s.focus }} draggable={false} /></div><div className="room-text"><h2 className="display plain">{s.title}</h2><p className="lead">{s.text}</p><TLink className="btn" href={`/quote?product=${encodeURIComponent(`interiors:${s.title}`)}`}>{rangesIntro.ask}</TLink></div></div></section>)}
    </div>
  );
}
