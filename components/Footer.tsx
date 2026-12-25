"use client";
import { useEffect, useRef, useState } from "react";
import { contact, footer, nav, site, social } from "@/content/site";
import { gsap, reduced } from "@/lib/motion";
import type { Floss } from "@/lib/floss";
import { watchTilt } from "@/lib/tilt";
import { Photo } from "./Photo";
import { TLink, useShell } from "./Shell";
/** Loose fibre drifts through the dark, in front of the company's name. Move a mouse or a finger to stir it. */
export function Footer() {
  const root = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null), front = useRef<HTMLCanvasElement>(null), { top } = useShell(), [fail, setFail] = useState(false);
  useEffect(() => {
    const el = root.current!, c = canvas.current!, calm = reduced(), touch = matchMedia("(hover: none)").matches; let s: Floss | null = null, dead = false, seen = false, armed = true, y = scrollY, idle = 0;
    const size = () => { s?.resize(c.clientWidth, c.clientHeight); if (calm) s?.render(0, 0, true); };
    const boot = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; boot.disconnect();
      import("@/lib/floss").then(({ Floss }) => { if (dead) return; s = new Floss(c, front.current!, touch || innerWidth < 900); size(); s.render(0, 0, true); }).catch((err) => { console.warn(err); if (!dead) setFail(true); }); }, { rootMargin: "150%" }); boot.observe(el);
    const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; y = scrollY; if (!seen) armed = true; }); watch.observe(el);
    const tick = (_: number, ms: number) => {
      if (!s || !seen || calm) return; const r = el.getBoundingClientRect(); if (armed && r.top < innerHeight * 0.72) { armed = false; s.burst(); }
      const moved = scrollY - y; y = scrollY; if (armed) return; if (touch && s.pointer.on && performance.now() - idle > 1400) s.pointer.on = false; s.render(Math.min(ms / 1000, 0.034), moved);
    };
    const to = (x: number, yy: number) => { if (!s || !seen) return; const r = c.getBoundingClientRect(); s.pointer.x = ((x - r.left) / r.width) * 2 - 1; s.pointer.y = 1 - ((yy - r.top) / r.height) * 2; s.pointer.on = true; idle = performance.now(); };
    const mouse = (e: PointerEvent) => { if (e.pointerType === "mouse") to(e.clientX, e.clientY); }, finger = (e: TouchEvent) => { const t = e.touches[0]; if (t) to(t.clientX, t.clientY); };
    const still = touch ? watchTilt((a, b) => { if (s) { s.lean.x = a * 0.5; s.lean.y = b * 0.4; } }) : () => {};
    gsap.ticker.add(tick); addEventListener("resize", size); addEventListener("pointermove", mouse, { passive: true }); addEventListener("touchstart", finger, { passive: true }); addEventListener("touchmove", finger, { passive: true });
    return () => { dead = true; boot.disconnect(); watch.disconnect(); still(); gsap.ticker.remove(tick); removeEventListener("resize", size); removeEventListener("pointermove", mouse); removeEventListener("touchstart", finger); removeEventListener("touchmove", finger); s?.dispose(); };
  }, []);
  return (
    <footer ref={root} className="footer" data-tone="dark">
      <div className="foot-stage" aria-hidden="true">{fail ? <Photo id="twist" decorative /> : <canvas ref={canvas} />}</div>
      <div className="foot-stage foot-front" aria-hidden="true"><canvas ref={front} /></div>
      <div className="foot-body">
        <div className="foot-call"><h2 className="display">{footer.heading}</h2><p className="lead">{footer.text}</p><div><TLink href="/quote" className="btn">{footer.button}</TLink><a className="btn" href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noreferrer">{contact.whatsappText}</a></div></div>
        <p className="foot-name display" aria-hidden="true">{site.name}</p>
        <div className="foot-cols">
          <address>{site.address.map((l) => <span key={l}>{l}</span>)}</address>
          <ul><li><a href={`tel:${site.phone.replace(/\s/g, "")}`}>{site.phone}</a></li><li><a href={`mailto:${site.email}`}>{site.email}</a></li><li><a href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noreferrer">WhatsApp</a></li></ul>
          <ul>{nav.map((n) => <li key={n.href}><TLink href={n.href}>{n.label}</TLink></li>)}</ul>
          <ul>{social.map((n) => <li key={n.label}><a href={n.href}>{n.label}</a></li>)}</ul>
          <button onClick={top}>Back to the top</button>
        </div>
      </div>
    </footer>
  );
}
