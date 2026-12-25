"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { contact, site } from "@/content/site";
import { gsap, reduced, useGSAP } from "@/lib/motion";
import { watchTilt } from "@/lib/tilt";
import { Heading } from "./Heading";
import { Photo } from "./Photo";
import { useShell } from "./Shell";
/** Four ways to reach the company, over the palms. The view shifts with the mouse or the tilt of the phone. */
export function Contact() {
  const root = useRef<HTMLElement>(null), back = useRef<HTMLDivElement>(null), { open } = useShell();
  useEffect(() => { const x = gsap.quickTo(back.current, "xPercent", { duration: 1.6, ease: "power3" }), y = gsap.quickTo(back.current, "yPercent", { duration: 1.6, ease: "power3" }); return watchTilt((a, b) => { x(a * -2.4); y(b * 2.4); }); }, []);
  useGSAP(() => {
    if (reduced()) return; const rows = gsap.utils.toArray<HTMLElement>("li a");
    if (!open) { gsap.set(rows, { "--line": 0 }); gsap.set(rows.map((r) => [...r.children]).flat(), { autoAlpha: 0 }); return; }
    rows.forEach((r, i) => gsap.timeline({ delay: 0.25 + i * 0.13 }).fromTo(r, { "--line": 0 }, { "--line": 1, duration: 1.2, ease: "power3.inOut" }).fromTo([...r.children], { x: i % 2 ? 60 : -60, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.95, ease: "power3.out", stagger: 0.06, clearProps: "transform" }, 0.3));
    gsap.fromTo(back.current, { scale: 1.2 }, { scale: 1, duration: 2.4, ease: "power3.out" });
  }, { scope: root, dependencies: [open] });
  const r = contact.rows, rows: { k: string[]; href: string; out?: boolean; body: ReactNode }[] = [
    { k: r.call, href: `tel:${site.phone.replace(/\s/g, "")}`, body: <strong>{site.phone}</strong> },
    { k: r.whatsapp, href: `https://wa.me/${site.whatsapp}`, out: true, body: <strong>{site.phone}</strong> },
    { k: r.email, href: `mailto:${site.email}`, body: <strong>{site.email}</strong> },
    { k: r.visit, href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.address.join(", "))}`, out: true, body: <address>{site.address.map((l) => <span key={l}>{l}</span>)}</address> },
  ];
  return (
    <section ref={root} className="talk" data-tone="dark">
      <div ref={back} className="talk-photo"><Photo id="palms" eager decorative /></div>
      <header><Heading as="h1">{contact.heading}</Heading><p className="lead">{contact.text}</p></header>
      <ul>{rows.map((x) => <li key={x.k[0]}><a href={x.href} {...(x.out ? { target: "_blank", rel: "noreferrer" } : {})}><span>{x.k[0]}</span>{x.body}<em>{x.k[1]}</em></a></li>)}</ul>
    </section>
  );
}
