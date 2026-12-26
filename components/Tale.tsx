"use client";
import { useEffect, useRef, useState } from "react";
import { tale } from "@/content/tale";
import { gsap, reduced, ScrollTrigger, useGSAP } from "@/lib/motion";
import { watchTilt } from "@/lib/tilt";
import { start, type Unravel } from "@/lib/unravel";
import { useShell } from "./Shell";
import "@/styles/tale.css";

/** Each word sits in its own mask, so lines can rise into place. */
const Words = ({ text }: { text: string }) => <>{text.split(" ").map((w, i) => <span key={i}><span className="tw"><span>{w}</span></span>{" "}</span>)}</>;

/** Sets the stage for the arrival: everything off screen, in shade and out of focus. */
const hush = (s: Unravel) => { Object.assign(s.play, { warp: 0, rows: 0, body: 0, handle: 0, stitch: 0, dolly: 0 }); Object.assign(s.yard, { sun: 0, focus: 0, gust: 0 }); for (const t of s.yard.things) t.e = 0; };

/** The story before the ship. Scrolling takes a bag apart, back to the plant, then makes it again. */
export function Tale() {
  const root = useRef<HTMLElement>(null), pin = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), veil = useRef<HTMLDivElement>(null);
  const scene = useRef<Unravel | null>(null), st = useRef(start()), seen = useRef(true), { open, glide } = useShell(), [ready, setReady] = useState(false), [flat, setFlat] = useState(false);

  useEffect(() => {
    if (reduced()) { setFlat(true); return; }
    let dead = false, s: Unravel | null = null; const size = () => s?.resize(pin.current!.clientWidth, pin.current!.clientHeight), still = watchTilt((x, y) => s?.pointer.set(x, y)), poke = (e: PointerEvent) => { if (seen.current) s?.yard.poke((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2, innerWidth / innerHeight); };
    (async () => {
      try { const { Unravel } = await import("@/lib/unravel"); if (dead) return;
        s = new Unravel(canvas.current!, matchMedia("(max-width: 820px), (pointer: coarse)").matches); s.state = st.current; hush(s); size(); await s.load(); if (dead) return;
        s.render(0.016); void s.more().catch(() => {}); scene.current = s; if (seen.current) s.start(); setReady(true);
      } catch (e) { console.warn("Story scene unavailable, showing it as text instead.", e); if (!dead) setFlat(true); }
    })();
    addEventListener("resize", size); addEventListener("pointermove", poke, { passive: true });
    return () => { dead = true; scene.current = null; s?.dispose(); removeEventListener("resize", size); removeEventListener("pointermove", poke); still(); };
  }, []);
  useEffect(() => { if (flat) ScrollTrigger.refresh(); }, [flat]);

  useGSAP(() => {
    if (!open || flat) return;
    const words = gsap.utils.toArray<HTMLElement>(".tale-open .tw > span");
    gsap.fromTo(words.slice(0, 2), { yPercent: 115 }, { yPercent: 0, duration: 1.2, ease: "power4.out", stagger: 0.09, delay: 0.25 });
    gsap.fromTo(words.slice(2), { yPercent: 115 }, { yPercent: 0, duration: 1.2, ease: "power4.out", stagger: 0.09, delay: 1.5 });
    gsap.fromTo([".tale-open p", ".tale-skip"], { opacity: 0 }, { opacity: 1, duration: 0.9, delay: 2.3 });
  }, { dependencies: [open, flat], scope: root });
  // The first seconds: sun comes through the leaves, things land, and threads fly in and weave the bag
  useGSAP(() => {
    const s = scene.current; if (!open || !ready || !s) return; const p = s.play, y = s.yard, [leaf, hank, twine, shuttle] = y.things;
    const tl = gsap.timeline({ onUpdate: () => { if (scrollY > 30) tl.timeScale(4); } });
    tl.to(p, { dolly: 1, duration: 3.4, ease: "power3.out" }, 0).to(y, { focus: 1, duration: 1.6, ease: "power2.out" }, 0.05).to(y, { sun: 1, duration: 2.3, ease: "power1.inOut" }, 0).to(y, { gust: 1, duration: 2.6, ease: "none" }, 0.1)
      .to(leaf, { e: 1, duration: 1.35, ease: "power4.out" }, 0).to(hank, { e: 1, duration: 1.1, ease: "power3.out" }, 0.55).to(twine, { e: 1, duration: 2.1, ease: "power3.out" }, 0.5).to(shuttle, { e: 1, duration: 1.7, ease: "power3.out" }, 0.9)
      .to(p, { warp: 1, duration: 1, ease: "power2.out" }, 0.3).to(p, { rows: 1, duration: 1.75, ease: "sine.inOut" }, 0.75).to(p, { body: 1, duration: 1.4, ease: "sine.inOut" }, 1.45)
      .to(p, { handle: 1, duration: 0.8, ease: "back.out(1.25)" }, 2.45).to(p, { stitch: 1, duration: 1.5, ease: "power1.inOut" }, 2.7);
  }, { dependencies: [open, ready] });

  useGSAP(() => {
    if (flat) return; const s = st.current, caps = gsap.utils.toArray<HTMLElement>(".tale-step"), bg = pin.current!;
    ScrollTrigger.create({ trigger: root.current, start: "top bottom", end: "bottom top", onToggle: (t) => { seen.current = t.isActive; root.current?.toggleAttribute("data-live", t.isActive); if (t.isActive) scene.current?.start(); else scene.current?.stop(); } });
    const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: 0.7 } });
    const move = (to: Partial<typeof s>, a: number, b: number, ease = "sine.inOut") => tl.to(s, { ...to, duration: b - a, ease }, a);
    const say = (i: number, a: number, b?: number) => { const w = caps[i].querySelectorAll(".tw > span"), p = caps[i].querySelector("p");
      tl.set(caps[i], { visibility: "visible" }, a).fromTo(w, { yPercent: 115 }, { yPercent: 0, duration: 0.34, ease: "power3.out", stagger: 0.035 }, a).fromTo(p, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.34, ease: "power2.out" }, a + 0.14);
      if (b) tl.to(caps[i], { opacity: 0, y: -50, duration: 0.3, ease: "power2.in" }, b).set(caps[i], { visibility: "hidden" }, b + 0.3); };
    const ground = (c: string, a: number, b: number) => tl.to(bg, { backgroundColor: c, duration: b - a }, a);

    // Apart: into the cloth, the cloth into strands, the strands back to the plant
    tl.to(".tale-open", { opacity: 0, y: -70, duration: 0.45, ease: "power1.in" }, 0.2).set(".tale-open", { visibility: "hidden" }, 0.66);
    move({ free: 0 }, 0.15, 0.8); move({ zoom: 1 }, 0.2, 1.6); move({ tilt: 1 }, 0.7, 2); move({ body: 0 }, 0.6, 1.12, "none"); move({ tint: 0.8 }, 0.8, 1.5); ground("#231308", 0.3, 1.1); move({ yard: 0 }, 0.85, 1.2, "none"); say(0, 1.25, 2);
    move({ pull: 1 }, 1.95, 2.75, "none"); move({ cloth: 0 }, 2.25, 3.15); say(1, 2.75, 3.5);
    move({ farm: 1 }, 3.3, 4, "none"); move({ near: 0.55 }, 3.3, 5.2, "none"); move({ part: 1 }, 3.55, 4.45); say(2, 4.1, 4.95);
    move({ part: 0 }, 4.7, 5.35); move({ hung: 1 }, 4.85, 5.45, "none"); move({ part: 1 }, 5.4, 6); move({ part: 0 }, 6.05, 6.6); move({ near: 1 }, 5.2, 7, "none"); say(3, 5.6, 6.3);
    // Together: strands into thread, thread into cloth, cloth into a bag
    ground("#16261a", 5.8, 6); move({ gone: 1 }, 6.25, 7, "none"); move({ gather: 1 }, 6.35, 7.15); move({ twist: 1 }, 6.7, 8.1, "none"); say(4, 7, 7.75);
    tl.set(s, { rows: 0, zoom: 0.5, tilt: 0, random: 0, handle: 0, back: 0, stitch: 0, hang: 1 }, 7).set(s, { pull: 0 }, 7.05);
    move({ tilt: 0.55 }, 7.1, 7.6); move({ cloth: 1 }, 7.9, 8.7); ground("#24170c", 7.9, 8.6); move({ rows: 1 }, 8.45, 9.9, "none"); move({ zoom: 0.16, tilt: 0 }, 8.7, 10); say(5, 8.65, 9.5);
    move({ tint: 0 }, 9.1, 9.9); move({ body: 1 }, 9.2, 10.15, "none"); move({ side: 1 }, 9.3, 10.1); ground("#12301f", 9.3, 10.4); move({ back: 1 }, 10, 10.5, "power2.out");
    move({ zoom: 0.36, follow: 1 }, 10.15, 10.7); move({ stitch: 1 }, 10.35, 11.95, "sine.inOut"); say(6, 10.35, 11.6); move({ zoom: 0, follow: 0 }, 11.45, 12.2); move({ handle: 1 }, 11.75, 12.35, "power3.out");
    move({ side: 0.7, free: 1 }, 12.2, 12.9); ground("#0b2b36", 12.1, 12.9); say(7, 12.3); move({ lift: 1 }, 13.1, 14.4, "power1.in"); tl.to(".tale-skip", { opacity: 0, visibility: "hidden", duration: 0.2 }, 12.6);
    tl.fromTo(".tale-shade", { opacity: 0 }, { opacity: 1, duration: 0.5 }, 0.9).to(".tale-shade", { opacity: 0.8, duration: 0.5 }, 9.8).to(".tale-shade", { opacity: 0.35, duration: 0.6 }, 11.9);
  }, { dependencies: [flat], scope: root });

  const skip = () => { const y = root.current!.offsetTop + root.current!.offsetHeight - innerHeight;
    gsap.timeline().to(veil.current, { autoAlpha: 1, duration: 0.4, ease: "power2.inOut" }).add(() => glide(y, 0)).to(veil.current, { autoAlpha: 0, duration: 0.7, ease: "power2.inOut" }, "+=0.15"); };

  return (
    <section ref={root} className="tale" data-tone="dark" data-flat={flat || undefined} aria-label="How a bag is made from a banana plant">
      <div className="tale-pin" ref={pin}>
        {flat ? <img className="tale-still" src={tale.photos.bag.file} alt={tale.photos.bag.alt} width={455} height={821} /> : <canvas ref={canvas} role="img" aria-label={tale.photos.bag.alt} />}
        <div className="tale-shade" aria-hidden="true" />
        <div className="tale-open"><h2 className="display">{tale.open.map((t) => <span key={t}><Words text={t} /></span>)}</h2><p>{tale.lead}</p></div>
        {tale.steps.map((x) => <div className="tale-step" key={x.heading}><h3 className="display"><Words text={x.heading} /></h3><p>{x.text}</p></div>)}
        <button className="tale-skip" onClick={skip}>{tale.skip}</button>
      </div>
      <div className="tale-veil" ref={veil} aria-hidden="true" />
    </section>
  );
}
