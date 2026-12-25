"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { hero, site } from "@/content/site";
import { stage } from "@/lib/stage";

const MIN = 5.5, MAX = 20.5, W = 320, H = 116, R = 236;
const A = Math.asin((W / 2 - 14) / R); // half angle of the arc
const at = (h: number) => {
  const a = -A + ((h - MIN) / (MAX - MIN)) * A * 2;
  const r = (v: number) => Math.round(v * 100) / 100; // server and browser must print the same value
  return { x: r(W / 2 + Math.sin(a) * R), y: r(26 + R - Math.cos(a) * R) };
};
const clock = (h: number) => {
  const m = Math.round((h * 60) / 10) * 10;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

/** The sun's path. Dragging it changes the hour in the 3D scene. */
export function HourDial() {
  const [hour, setHour] = useState(site.openingHour);
  const svg = useRef<SVGSVGElement>(null), drag = useRef(false);
  useEffect(() => stage.ready((h) => { h.hour = hour; }), [hour]);

  const move = useCallback((x: number) => {
    const b = svg.current!.getBoundingClientRect();
    const px = Math.min(Math.max(((x - b.left) / b.width) * W, 14), W - 14);
    const a = Math.asin((px - W / 2) / R);
    setHour(MIN + ((a + A) / (A * 2)) * (MAX - MIN));
  }, []);

  const p = at(hour), s = at(MIN), e = at(MAX), night = hour < 6 || hour > 18.6;
  const line = hero.hours.find((h) => hour < h.until)?.text;
  return (
    <div className="dial" data-night={night}>
      <div className="dial-read"><time>{clock(hour)}</time><span>{line}</span></div>
      <div className="dial-arc">
        <svg ref={svg} viewBox={`0 0 ${W} ${H}`} aria-hidden="true"
          onPointerDown={(ev) => { drag.current = true; ev.currentTarget.setPointerCapture(ev.pointerId); move(ev.clientX); }}
          onPointerMove={(ev) => drag.current && move(ev.clientX)}
          onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }}>
          <rect width={W} height={H} fill="transparent" />
          <path d={`M${s.x} ${s.y}A${R} ${R} 0 0 1 ${e.x} ${e.y}`} className="dial-track" />
          <path d={`M${s.x} ${s.y}A${R} ${R} 0 0 1 ${p.x} ${p.y}`} className="dial-done" />
          {[6, 9, 12, 15, 18].map((h) => { const t = at(h); return <text key={h} x={t.x} y={t.y + 26} textAnchor="middle">{h}</text>; })}
          <circle cx={p.x} cy={p.y} r="20" className="dial-halo" /><circle cx={p.x} cy={p.y} r="9" className="dial-sun" />
        </svg>
        <input type="range" min={MIN} max={MAX} step={0.25} value={hour} onChange={(ev) => setHour(+ev.target.value)} aria-label="Hour of day" aria-valuetext={clock(hour)} />
      </div>
      <p className="dial-hint">{hero.dialLabel}</p>
    </div>
  );
}
