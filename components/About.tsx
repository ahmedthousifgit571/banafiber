"use client";
import { useRef } from "react";
import { about } from "@/content/site";
import { gsap, reduced, useGSAP } from "@/lib/motion";
import { Heading } from "./Heading";
import { Photo } from "./Photo";
/** A single thread that opens into a full photograph. */
export function About() {
  const root = useRef<HTMLElement>(null);
  useGSAP(() => {
    if (reduced()) return;
    gsap.fromTo(".slit", { clipPath: "inset(0% 49.8% 0% 49.8%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "power2.inOut", scrollTrigger: { trigger: ".slit-wrap", start: "top 75%", end: "bottom bottom", scrub: true } });
    gsap.fromTo(".slit .photo", { scale: 1.3 }, { scale: 1, ease: "none", scrollTrigger: { trigger: ".slit-wrap", start: "top bottom", end: "bottom bottom", scrub: true } });
  }, { scope: root });
  return (
    <section ref={root} className="about" data-tone="light">
      <div className="about-text"><Heading>{about.heading}</Heading><p>{about.text}</p></div>
      <div className="slit-wrap" data-tone="dark"><div className="slit"><Photo id="braid" decorative /></div></div>
    </section>
  );
}
