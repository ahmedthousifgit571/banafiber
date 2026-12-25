"use client";
import { useEffect, useRef, useState } from "react";
import { rain } from "@/content/site";
import { gsap, useGSAP } from "@/lib/motion";
import { stage } from "@/lib/stage";
import { Heading } from "./Heading";

/** Synthesised rain: filtered noise plus random droplets. No audio file needed. */
function makeRain() {
  const ctx = new AudioContext(), out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
  const buf = ctx.createBuffer(2, ctx.sampleRate * 4, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = b * 0.96 + w * 0.04; d[i] = w * 0.22 + b * 1.6 + (Math.random() > 0.9993 ? w * 1.6 : 0); } }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const lo = ctx.createBiquadFilter(); lo.type = "lowpass"; lo.frequency.value = 5200;
  const hi = ctx.createBiquadFilter(); hi.type = "highpass"; hi.frequency.value = 240;
  src.connect(lo).connect(hi).connect(out); src.start();
  return { ctx, set: (v: number) => out.gain.setTargetAtTime(v, ctx.currentTime, 0.5) };
}

export function Rain() {
  const root = useRef<HTMLElement>(null), audio = useRef<ReturnType<typeof makeRain> | null>(null);
  const [on, setOn] = useState(false), [seen, setSeen] = useState(false);
  useGSAP(() => {
    let t = 0;
    const apply = () => { const h = stage.hill; if (!h) return; h.rainT = t; h.rain = Math.min(1, 0.35 + t * 1.6); };
    const enter = (active: boolean) => {
      setSeen(active); stage.show("rain", active);
      const h = stage.hill; if (!h) return;
      h.mode = active ? "rain" : "flight"; h.hourOverride = active ? 18.55 : null;
      if (active) { h.plan = 0; apply(); } else { h.rain = 0; if (root.current!.getBoundingClientRect().top > 0) h.plan = 1; }
    };
    const st = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true, onToggle: (s) => enter(s.isActive), onUpdate: (s) => { t = s.progress; apply(); } } });
    st.fromTo(".rain-copy", { yPercent: 18 }, { yPercent: -18, ease: "none" });
    return stage.ready(() => { if (st.scrollTrigger?.isActive) enter(true); });
  }, { scope: root });
  useEffect(() => { audio.current?.set(on && seen ? 0.32 : 0); }, [on, seen]);
  useEffect(() => () => { audio.current?.ctx.close(); }, []);
  return (
    <section ref={root} className="rain" data-tone="dark" id="rain">
      <div className="rain-pin">
        <div className="rain-copy">
          <Heading>{rain.heading}</Heading><p>{rain.body}</p>
          <button className="btn" aria-pressed={on} onClick={() => { audio.current ??= makeRain(); audio.current.ctx.resume(); setOn(!on); }}>{on ? rain.soundOff : rain.soundOn}</button>
        </div>
      </div>
    </section>
  );
}
