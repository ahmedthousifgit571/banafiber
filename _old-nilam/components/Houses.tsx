"use client";
import Image from "next/image";
import { useRef } from "react";
import { houseTypes, plots, type HouseType } from "@/content/site";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/motion";
import { Heading } from "./Heading";
import { Plan } from "./Plan";
import { TLink } from "./Shell";

const TYPES = Object.keys(houseTypes) as HouseType[];

export function Houses() {
  const root = useRef<HTMLElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    const panels = gsap.utils.toArray<HTMLElement>(".house-panel"), shots = gsap.utils.toArray<HTMLElement>(".house-media .shot");
    panels.forEach((p) => ScrollTrigger.create({ trigger: p.querySelector(".plan"), start: "top 82%", once: true, onEnter: () => p.setAttribute("data-drawn", "") }));
    mm.add("(min-width: 900px)", () => {
      // Each picture opens over the last from the courtyard outward
      shots.forEach((s, i) => {
        const img = s.querySelector("img");
        gsap.fromTo(img, { scale: 1.16 }, { scale: 1, ease: "none", scrollTrigger: { trigger: panels[i], start: "top bottom", end: "bottom top", scrub: true } });
        if (i) gsap.fromTo(s, { clipPath: "inset(50% 50% 50% 50%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "none", scrollTrigger: { trigger: panels[i], start: "top 85%", end: "top 15%", scrub: true } });
      });
    });
    return () => mm.revert();
  }, { scope: root });

  return (
    <section ref={root} className="houses" data-tone="dark" id="houses">
      <div className="house-media" aria-hidden="true">
        {TYPES.map((t) => <div className="shot" key={t}><Image src={`/renders/${t}.jpg`} alt="" fill sizes="(min-width: 900px) 56vw, 1px" /></div>)}
      </div>
      <div className="house-list">
        {TYPES.map((t) => {
          const h = houseTypes[t], free = plots.filter((p) => p.type === t && p.status === "available").length;
          return (
            <article className="house-panel" key={t} id={t}>
              <div className="house-inline"><Image src={`/renders/${t}.jpg`} alt={`${h.name} seen from the slope`} fill sizes="100vw" /></div>
              <Heading>{h.name}</Heading>
              <p>{h.summary}</p>
              <Plan type={t} title={h.name} />
              <dl>
                <div><dt>Bedrooms</dt><dd>{h.bedrooms}</dd></div><div><dt>Indoor area</dt><dd>{h.area}</dd></div>
                <div><dt>Courtyard</dt><dd>{h.court}</dd></div><div><dt>Verandah</dt><dd>{h.verandah}</dd></div>
              </dl>
              <TLink className="btn" href={`/houses?type=${t}`}>{free === 1 ? "See the 1 plot available" : `See the ${free} plots available`}</TLink>
            </article>
          );
        })}
      </div>
    </section>
  );
}
