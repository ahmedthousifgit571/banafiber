"use client";
import { useRef } from "react";
import { fibres } from "@/content/site";
import { gsap, reduced, useGSAP } from "@/lib/motion";
import { Heading } from "./Heading";
import { Photo } from "./Photo";
import { TLink } from "./Shell";
export function FibreIndex() {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => { if (reduced()) return; gsap.utils.toArray<HTMLElement>(".sheet .photo").forEach((p) => gsap.fromTo(p, { yPercent: -9, scale: 1.2 }, { yPercent: 9, scale: 1.2, ease: "none", scrollTrigger: { trigger: p.parentElement, start: "top bottom", end: "bottom top", scrub: true } })); }, { scope: root });
  return (
    <div ref={root} className="index" data-tone="light">
      <header><Heading as="h1">Five fibres, graded and ready to ship</Heading><p className="lead">Figures are typical. Ask us for the current crop.</p></header>
      {fibres.map((f) => (
        <article className="sheet" key={f.id} id={f.id}>
          <div className="sheet-photo"><Photo id={f.photo} sizes="(max-width: 860px) 640px, 60vw" /></div>
          <div className="sheet-text"><Heading>{f.name}</Heading><p className="lead">{f.line}</p>
            <dl><div><dt>From</dt><dd>{f.origin}</dd></div><div><dt>Sold as</dt><dd>{f.forms}</dd></div><div><dt>Used for</dt><dd>{f.uses}</dd></div><div><dt>Packing</dt><dd>{f.pack}</dd></div><div><dt>HS heading</dt><dd>{f.hs}</dd></div></dl>
            <TLink className="btn" href={`/quote?fibre=${f.id}`}>Get a price for {f.name.toLowerCase()}</TLink></div>
        </article>
      ))}
    </div>
  );
}
