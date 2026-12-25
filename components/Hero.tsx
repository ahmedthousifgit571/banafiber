"use client";
import { useEffect, useRef, useState } from "react";
import { hero, site } from "@/content/site";
import { gsap, reduced, ScrollTrigger, SplitText, useGSAP } from "@/lib/motion";
import type { Passage } from "@/lib/passage";
import { watchTilt } from "@/lib/tilt";
import { Photo } from "./Photo";
import { useShell } from "./Shell";

export function Hero() {
  const root = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null), scene = useRef<Passage | null>(null), st = useRef({ zoom: 0, dark: 0, grow: 0, spin: 0, open: 0, reveal: 0, drift: 0 }), seen = useRef(true);
  const { progress, open } = useShell(), [fail, setFail] = useState(false);
  useEffect(() => {
    let dead = false, s: Passage | null = null;
    const size = () => s?.resize(canvas.current!.clientWidth, canvas.current!.clientHeight);
    const still = watchTilt((x, y) => s?.pointer.set(x, y));
    (async () => {
      try { progress(0.1); const { Passage } = await import("@/lib/passage"); if (dead) return;
        s = new Passage(canvas.current!, matchMedia("(max-width: 820px), (pointer: coarse)").matches); s.intro = reduced() ? 1 : 0; size();
        await s.load((p) => !dead && progress(0.15 + p * 0.8)); if (dead) return; Object.assign(s.state, st.current); s.state = st.current; scene.current = s; if (seen.current) s.start();
      } catch (e) { console.warn("Opening scene unavailable, showing a photo instead.", e); if (!dead) setFail(true); }
      if (!dead) progress(1);
    })();
    addEventListener("resize", size);
    return () => { dead = true; scene.current = null; s?.dispose(); removeEventListener("resize", size); still(); };
  }, [progress]);
  useGSAP(() => {
    if (!open) return; const n = root.current!.querySelector(".hero-name")!; if (scene.current) gsap.to(scene.current, { intro: 1, duration: 2.6, ease: "power3.out" });
    if (reduced()) { gsap.set(".hero-name, .hero-intro", { autoAlpha: 1 }); return; }
    const s = SplitText.create(n, { type: "chars", mask: "chars" }); gsap.set(n, { autoAlpha: 1 });
    gsap.from(s.chars, { yPercent: (i: number) => (i % 2 ? 105 : -105), duration: 1.5, ease: "power4.out", stagger: 0.035, onComplete: () => s.revert() });
    gsap.fromTo(".hero-intro", { autoAlpha: 0, x: -24 }, { autoAlpha: 1, x: 0, duration: 1, delay: 0.7, ease: "power3.out" });
  }, { dependencies: [open], scope: root });
  useGSAP(() => {
    const s = st.current, steps = gsap.utils.toArray<HTMLElement>(".step"); gsap.set(steps, { autoAlpha: 0 });
    ScrollTrigger.create({ trigger: root.current, start: "top bottom", end: "bottom top", onToggle: (t) => { seen.current = t.isActive; if (t.isActive) scene.current?.start(); else scene.current?.stop(); } });
    const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: reduced() ? true : 0.6 } });
    const show = (i: number, a: number, b?: number) => { tl.fromTo(steps[i], { autoAlpha: 0, y: 48 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: "power2.out" }, a); if (b) tl.to(steps[i], { autoAlpha: 0, y: -44, duration: 0.45, ease: "power2.in" }, b); };
    tl.to(".hero-front", { yPercent: -16, autoAlpha: 0, duration: 0.9, ease: "power1.in" }, 0.15).to(s, { zoom: 1, duration: 3.2, ease: "power1.in" }, 0)
      .to(s, { grow: 1, duration: 2.7, ease: "sine.inOut" }, 0.45).to(s, { dark: 1, duration: 1.7 }, 1.5);
    show(0, 1.35, 2.9);
    tl.to(s, { spin: 1, duration: 2.7, ease: "sine.inOut" }, 3); show(1, 4.7, 6.2);
    tl.to(s, { open: 1, duration: 2, ease: "power1.in" }, 6.3).to(s, { reveal: 1, duration: 1.7, ease: "sine.inOut" }, 6.5).to(s, { drift: 1, duration: 3.2 }, 6.5); show(2, 7.9); tl.to({}, { duration: 0.8 }, 9);
  }, { scope: root });
  return (
    <section ref={root} className="hero" data-tone="dark" id="top">
      <div className="hero-pin">
        {fail ? <Photo id="wake" eager decorative /> : <canvas ref={canvas} aria-hidden="true" />}
        <div className="hero-front"><p className="hero-intro">{hero.intro}</p><h1 className="hero-name">{site.name}</h1></div>
        {hero.steps.map((x) => <div className="step" key={x.heading}><h2 className="display">{x.heading}</h2><p>{x.text}</p></div>)}
      </div>
    </section>
  );
}
