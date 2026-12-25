"use client";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { rangesIntro, type Piece, type RangeId } from "@/content/ranges";
import { gsap, reduced, ScrollTrigger, useGSAP } from "@/lib/motion";
import { TLink } from "./Shell";
import { Viewer } from "./Viewer";
/** A wall of pieces in columns that drift at different speeds. Any piece opens full screen. */
export function Gallery({ items, range }: { items: Piece[]; range: RangeId }) {
  const root = useRef<HTMLDivElement>(null), [group, setGroup] = useState("All"), [cols, setCols] = useState(3), [view, setView] = useState<{ i: number; from: DOMRect } | null>(null);
  const groups = useMemo(() => ["All", ...new Set(items.map((x) => x.group))], [items]), shown = useMemo(() => (group === "All" ? items : items.filter((x) => x.group === group)), [group, items]);
  useEffect(() => { const q = matchMedia("(max-width: 860px)"), f = () => setCols(q.matches ? 2 : 3); f(); q.addEventListener("change", f); return () => q.removeEventListener("change", f); }, []);
  const stacks = useMemo(() => { const out = Array.from({ length: cols }, () => ({ h: 0, list: [] as { p: Piece; i: number }[] })); shown.forEach((p, i) => { const s = out.reduce((a, b) => (b.h < a.h - 0.01 ? b : a)); s.list.push({ p, i }); s.h += p.pic.h / p.pic.w + 0.28; }); return out; }, [shown, cols]);
  useGSAP(() => {
    if (reduced()) return;
    gsap.utils.toArray<HTMLElement>(".wall-col").forEach((c, i) => { const d = [0, 1, 0.45][i % 3] * (cols === 2 ? 46 : 130); if (d) gsap.fromTo(c, { y: d }, { y: -d * 0.4, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true } }); });
    gsap.utils.toArray<HTMLElement>(".piece").forEach((p, i) => { const im = p.querySelector("img"); gsap.timeline({ scrollTrigger: { trigger: p, start: "top 94%" } }).fromTo(p.querySelector(".piece-pic"), { clipPath: i % 2 ? "inset(100% 0% 0% 0%)" : "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.15, ease: "power3.inOut" }).fromTo(im, { scale: 1.22 }, { scale: 1, duration: 1.4, ease: "power3.out" }, 0.1).from(p.querySelector(".piece-name"), { autoAlpha: 0, y: 14, duration: 0.6 }, 0.6); });
    ScrollTrigger.refresh();
  }, { scope: root, dependencies: [stacks], revertOnUpdate: true });
  const pick = (g: string) => { if (g === group) return; if (reduced()) { setGroup(g); return; } gsap.to(root.current!.querySelector(".wall-cols"), { autoAlpha: 0, duration: 0.22, onComplete: () => { setGroup(g); gsap.set(root.current!.querySelector(".wall-cols"), { autoAlpha: 1 }); } }); };
  const rect = useCallback((i: number) => root.current?.querySelector(`[data-i="${i}"] .piece-pic`)?.getBoundingClientRect() ?? null, []);
  return (
    <div ref={root} className="wall" data-tone="light">
      <div className="wall-bar" role="group" aria-label="Show">{groups.map((g) => <button key={g} aria-pressed={g === group} onClick={() => pick(g)}>{g}</button>)}</div>
      <div className="wall-cols" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {stacks.map((s, c) => <div className="wall-col" key={c}>{s.list.map(({ p, i }) => (
          <button className="piece" key={p.id} data-i={i} aria-label={`Look at ${p.name}`} onClick={(e) => setView({ i, from: e.currentTarget.querySelector(".piece-pic")!.getBoundingClientRect() })}>
            <span className="piece-pic" style={{ aspectRatio: `${p.pic.w}/${p.pic.h}` }}><Image src={p.pic.src} alt={p.name} width={p.pic.w} height={p.pic.h} sizes="(max-width: 860px) 50vw, 32vw" draggable={false} /></span>
            <span className="piece-name">{p.name}</span>
          </button>
        ))}</div>)}
      </div>
      <div className="wall-end"><p>{rangesIntro.note}</p><TLink className="btn" href={`/quote?product=${range}`}>{rangesIntro.ask}</TLink></div>
      {view && <Viewer items={shown} range={range} start={view.i} from={view.from} rect={rect} close={() => setView(null)} />}
    </div>
  );
}
