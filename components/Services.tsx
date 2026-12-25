"use client";
import { useRef } from "react";
import { services } from "@/content/site";
import { gsap, reduced, UPRIGHT, useGSAP } from "@/lib/motion";
import { Heading } from "./Heading";
import { Photo } from "./Photo";
/** Photographs drop over one another like bales being stacked, while the text scrolls past. */
export function Services() {
  const root = useRef<HTMLElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add({ up: UPRIGHT, all: "all" }, (c) => {
      const up = c.conditions!.up, steps = gsap.utils.toArray<HTMLElement>(".job"), pics = gsap.utils.toArray<HTMLElement>(".pile > div");
      pics.forEach((p, i) => {
        gsap.set(p, { rotate: [-2.2, 1.6, -1.1, 2.4][i % 4], xPercent: [0, 5, -4, 3][i % 4] * (up ? 0.5 : 1) });
        if (i && !reduced()) gsap.from(p, { yPercent: 135, rotate: i % 2 ? 11 : -11, ease: "power2.out", scrollTrigger: { trigger: steps[i], start: up ? "top 108%" : "top 82%", end: up ? "top 74%" : "top 34%", scrub: true } });
        else if (i) gsap.from(p, { autoAlpha: 0, duration: 0.01, scrollTrigger: { trigger: steps[i], start: up ? "top 85%" : "top 60%", toggleActions: "play none none reverse" } });
      });
      if (!up) steps.forEach((s) => gsap.fromTo(s, { opacity: 0.55 }, { opacity: 1, scrollTrigger: { trigger: s, start: "top 62%", end: "bottom 40%", toggleActions: "play reverse play reverse" } }));
    });
    return () => mm.revert();
  }, { scope: root });
  return (
    <section ref={root} className="services" data-tone="light" id="services">
      <div className="pile" aria-hidden="true">{services.items.map((x) => <div key={x.title}><Photo id={x.photo} sizes="(max-width: 860px) 640px, 46vw" decorative /></div>)}</div>
      <div className="jobs">
        <header><Heading>{services.heading}</Heading><p className="lead">{services.text}</p></header>
        {services.items.map((x) => <article className="job" key={x.title}><h3 className="display">{x.title}</h3><p className="lead">{x.text}</p></article>)}
      </div>
    </section>
  );
}
