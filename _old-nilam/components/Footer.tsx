"use client";
import { useRef } from "react";
import { nav, site, social } from "@/content/site";
import { gsap, reduced, useGSAP } from "@/lib/motion";
import { TLink, useShell } from "./Shell";

export function Footer() {
  const root = useRef<HTMLElement>(null), { scrollTo } = useShell();
  useGSAP(() => {
    if (reduced()) return;
    gsap.fromTo(".foot-name span", { "--w": 75, yPercent: 45 }, { "--w": 125, yPercent: 0, ease: "none", stagger: 0.04, scrollTrigger: { trigger: root.current, start: "top 80%", end: "bottom bottom", scrub: true } });
  }, { scope: root });
  return (
    <footer ref={root} className="footer" data-tone="dark">
      <div className="foot-cols">
        <address>{site.address.map((l) => <span key={l}>{l}</span>)}</address>
        <ul><li><a href={`tel:${site.phone.replace(/\s/g, "")}`}>{site.phone}</a></li><li><a href={`mailto:${site.email}`}>{site.email}</a></li></ul>
        <ul>{nav.map((n) => <li key={n.href}><TLink href={n.href}>{n.label}</TLink></li>)}</ul>
        <ul>{social.map((s) => <li key={s.label}><a href={s.href}>{s.label}</a></li>)}</ul>
        <button onClick={() => scrollTo(0)}>Back to the top</button>
      </div>
      <p className="foot-name" aria-hidden="true">{[...site.name].map((c, i) => <span key={i}>{c}</span>)}</p>
    </footer>
  );
}
