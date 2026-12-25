"use client";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);
  ScrollTrigger.config({ ignoreMobileResize: true });
}
export const reduced = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export { gsap, ScrollTrigger, SplitText, useGSAP };

/** Closed blob that wobbles like a contour line. */
export function contour(cx: number, cy: number, r: number, seed: number, squash = 1) {
  if (r <= 0) return "";
  const n = 40, p: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + 0.09 * Math.sin(a * 3 + seed) + 0.06 * Math.sin(a * 5 - seed * 1.7) + 0.025 * Math.sin(a * 9 + seed * 2.3);
    p.push([cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k * squash]);
  }
  let d = "";
  for (let i = 0; i < n; i++) {
    const a = p[i], b = p[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    d += i === 0 ? `M${mx.toFixed(1)} ${my.toFixed(1)}` : `Q${a[0].toFixed(1)} ${a[1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  const a = p[0], b = p[1];
  return d + `Q${a[0].toFixed(1)} ${a[1].toFixed(1)} ${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}Z`;
}
