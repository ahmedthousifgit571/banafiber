import Image from "next/image";
import type { CSSProperties } from "react";
import type { Product } from "@/content/products";
/** A cut-out product tied to a thread that runs up and out of view. */
export function Hung({ p, sizes, alt = "" }: { p: Product; sizes: string; alt?: string }) {
  const { w, h } = p.cut, mid = p.ties.reduce((a, t) => a + t[0], 0) / p.ties.length, top = Math.min(...p.ties.map((t) => t[1])), t = Math.max(w, h) / 150;
  const apex = p.ties.length > 1 ? Math.min(-0.09 * h, (top - 0.44 * (w / h) * (p.ties[1][0] - p.ties[0][0])) * h) : p.ties[0][1] * h;
  const d = `M${mid * w} -6000V${apex}` + (p.ties.length > 1 ? p.ties.map(([x, y]) => `M${mid * w} ${apex}L${x * w} ${y * h}`).join("") : "");
  return (
    <span className="hung" data-glow={p.glow} style={{ "--ar": w / h, "--k": p.size, "--tx": `${-mid * 100}%` } as CSSProperties}>
      <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true" fill="none"><path d={d} stroke="#ecd3a2" strokeWidth={t} /><path d={d} stroke="#a87c42" strokeWidth={t} strokeDasharray={`${t * 0.7} ${t * 1.5}`} />{p.ties.length > 1 && <circle cx={mid * w} cy={apex} r={t * 1.7} fill="#ecd3a2" />}</svg>
      <Image src={p.cut.src} alt={alt} width={w} height={h} sizes={sizes} draggable={false} />
    </span>
  );
}
