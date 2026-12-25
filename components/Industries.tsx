"use client";
import { useState } from "react";
import { fibres, industries } from "@/content/site";
import { Heading } from "./Heading";
import { TLink } from "./Shell";
export function Industries() {
  const [i, setI] = useState(0), cur = industries.items[i];
  return (
    <section className="industries" data-tone="dark" id="industries">
      <div className="ind-head"><Heading>{industries.heading}</Heading><p>{industries.hint}</p></div>
      <div className="ind-words">{industries.items.map((x, n) => <button key={x.name} className="display" aria-pressed={n === i} onClick={() => setI(n)} onPointerEnter={(e) => e.pointerType === "mouse" && setI(n)}>{x.name}</button>)}</div>
      <div className="ind-note" key={i} aria-live="polite"><p className="lead">{cur.note}</p><p className="ind-links">{cur.fibres.map((id) => { const f = fibres.find((x) => x.id === id); return f && <TLink key={id} className="btn" href={`/quote?fibre=${id}`}>{f.name}</TLink>; })}</p></div>
    </section>
  );
}
