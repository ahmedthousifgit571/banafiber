"use client";
import { useRef, useState } from "react";
import { aboutPage as a } from "@/content/site";
import { gsap, reduced, ScrollTrigger, SplitText, UPRIGHT, useGSAP } from "@/lib/motion";
import { Blank } from "./Blank";
import { Heading } from "./Heading";
import { Photo } from "./Photo";
import { TLink } from "./Shell";

const N = 14; // threads the opening photo is cut into

export function AboutPage() {
  const root = useRef<HTMLDivElement>(null), [v, setV] = useState(0);
  useGSAP(() => {
    if (reduced()) return;
    // Opening photo: strips drift apart as you leave, like warp threads coming off the loom
    gsap.utils.toArray<HTMLElement>(".strips > div").forEach((s, i) => gsap.to(s, { yPercent: (i % 2 ? 1 : -1) * (14 + ((i * 7) % 5) * 9), ease: "none", scrollTrigger: { trigger: ".ab-hero", start: "top top", end: "bottom top", scrub: true } }));
    gsap.to(".ab-hero-text", { yPercent: -30, autoAlpha: 0, ease: "none", scrollTrigger: { trigger: ".ab-hero", start: "top top", end: "70% top", scrub: true } });
    // Belief: words light up as they are read
    let split: SplitText | undefined, dead = false;
    document.fonts.ready.then(() => { if (dead) return; split = SplitText.create(".belief p", { type: "words" }); gsap.fromTo(split.words, { opacity: 0.2 }, { opacity: 1, ease: "none", stagger: 0.1, scrollTrigger: { trigger: ".belief-text", start: "top 72%", end: "bottom 55%", scrub: true } }); });
    // Company facts: each line is thrown across like a weft thread, from one side and then the other
    gsap.utils.toArray<HTMLElement>(".brief dl > div").forEach((d, i) => { const s = i % 2 ? 1 : -1; gsap.set(d, { "--from": s < 0 ? "0%" : "100%" }); gsap.timeline({ scrollTrigger: { trigger: d, start: "top 90%" } }).from(d, { "--line": 0, duration: 1.3, ease: "power3.inOut" }).from(d.children, { x: s * 70, autoAlpha: 0, duration: 0.9, ease: "power3.out", stagger: 0.07 }, 0.35); });
    gsap.fromTo(".mv-photo .photo", { scale: 1.25 }, { scale: 1, ease: "none", scrollTrigger: { trigger: ".mv", start: "top bottom", end: "bottom bottom", scrub: true } });
    gsap.from(".mv li", { "--line": 0, duration: 1.1, ease: "power3.inOut", stagger: 0.14, scrollTrigger: { trigger: ".mv ul", start: "top 82%" } });
    return () => { dead = true; split?.revert(); };
  }, { scope: root });
  useGSAP(() => {
    if (reduced()) return;
    gsap.fromTo(".yarn-on", { clipPath: "inset(0% -30% 100% -30%)" }, { clipPath: "inset(0% -30% 0% -30%)", ease: "none", scrollTrigger: { trigger: ".knots", start: "top 62%", end: "bottom 62%", scrub: true } });
    gsap.utils.toArray<HTMLElement>(".knot").forEach((k) => gsap.from(k.querySelectorAll(".knot-year, .knot-text"), { x: (n) => (n ? 60 : -60), autoAlpha: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: k, start: "top 70%" } }));
  }, { scope: root });
  // Upright screens have no hover, so each value takes its photo as it scrolls to the middle
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(UPRIGHT, () => { gsap.utils.toArray<HTMLElement>(".values li").forEach((li, i) => ScrollTrigger.create({ trigger: li, start: "top 74%", end: "bottom 74%", onToggle: (t) => t.isActive && setV(i) })); });
    return () => mm.revert();
  }, { scope: root });
  const n = a.story.milestones.length;
  const wave = Array.from({ length: n }, (_, i) => { const y = i * 100, x = i % 2 ? 78 : 22; return `${i ? "" : `M50 0`}C50 ${y + 22} ${x} ${y + 24} ${x} ${y + 50}S50 ${y + 78} 50 ${y + 100}`; }).join("");
  return (
    <div ref={root} className="ab">
      <section className="ab-hero" data-tone="dark">
        <div className="strips" aria-hidden="true">{Array.from({ length: N }, (_, i) => <div key={i} style={{ left: `${(i / N) * 100}%`, width: `${100 / N + 0.1}%` }}><div style={{ width: `${N * 100}%`, left: `${-i * 100}%` }}><Photo id="backwater" eager decorative /></div></div>)}</div>
        <div className="ab-hero-text"><Heading as="h1">{a.heading}</Heading><p className="lead">{a.intro}</p></div>
      </section>
      <section className="brief" data-tone="light">
        <header><Heading>{a.company.heading}</Heading><p className="lead">{a.company.text}</p></header>
        <dl>{a.company.facts.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>
      </section>
      <section className="belief" data-tone="light"><Heading>{a.belief.heading}</Heading><div className="belief-text">{a.belief.paragraphs.map((p) => <p key={p}>{p}</p>)}</div></section>
      <section className="mv" data-tone="dark">
        <div className="mv-photo"><Photo id="twist" decorative /></div>
        <div className="mv-a"><h2 className="display">{a.mission.heading}</h2><ul>{a.mission.points.map((p) => <li key={p}>{p}</li>)}</ul></div>
        <div className="mv-b"><h2 className="display">{a.vision.heading}</h2><p className="lead">{a.vision.text}</p></div>
      </section>
      <section className="story" data-tone="light">
        <header><Heading>{a.story.heading}</Heading>{a.story.text && <p className="lead">{a.story.text}</p>}</header>
        <div className="knots">
          {["yarn-off", "yarn-on"].map((c) => <svg key={c} className={c} viewBox={`0 0 100 ${n * 100}`} preserveAspectRatio="none" aria-hidden="true"><path d={wave} /></svg>)}
          <ol>{a.story.milestones.map((m, i) => <li key={m.title} className="knot" data-side={i % 2 ? "r" : "l"} data-next={"next" in m && m.next ? "" : undefined}><i aria-hidden="true" /><p className="knot-year display"><Blank>{m.year}</Blank></p><div className="knot-text"><h3>{m.title}</h3><p><Blank>{m.text}</Blank></p></div></li>)}</ol>
        </div>
      </section>
      <section className="values" data-tone="dark">
        <Heading>{a.values.heading}</Heading>
        <div className="val-grid">
          <ul>{a.values.items.map((x, i) => <li key={x.word} data-on={i === v} onPointerEnter={(e) => e.pointerType === "mouse" && setV(i)}><h3 className="display">{x.word}</h3><p>{x.text}</p></li>)}</ul>
          <div className="val-photo" aria-hidden="true">{a.values.items.map((x, i) => <div key={x.word} data-on={i === v}><Photo id={x.photo} sizes="(max-width: 860px) 640px, 45vw" decorative /></div>)}</div>
        </div>
      </section>
      <section className="founder" data-tone="light">
        <div className="founder-photo"><Photo id={a.founder.photo} sizes="(max-width: 860px) 640px, 45vw" /></div>
        <div><Heading>{a.founder.heading}</Heading><p className="founder-name"><strong><Blank>{a.founder.name}</Blank></strong><span><Blank>{a.founder.role}</Blank></span></p>{a.founder.paragraphs.map((p) => <p key={p} className="lead"><Blank>{p}</Blank></p>)}</div>
      </section>
      <section className="invite" data-tone="light"><Heading>{a.invite.heading}</Heading><div><p className="lead">{a.invite.text}</p><TLink href="/quote" className="btn solid">{a.invite.button}</TLink></div></section>
    </div>
  );
}
