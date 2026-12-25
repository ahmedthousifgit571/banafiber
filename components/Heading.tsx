"use client";
import { useRef } from "react";
import { gsap, reduced, SplitText, useGSAP } from "@/lib/motion";
import { useShell } from "./Shell";
/** Headline drawn in letter by letter, alternating up and down like warp threads. */
export function Heading({ as: Tag = "h2", className = "", children }: { as?: "h1" | "h2" | "h3"; className?: string; children: string }) {
  const ref = useRef<HTMLHeadingElement>(null), { open } = useShell();
  useGSAP(() => {
    if (!open) return; if (reduced()) { gsap.set(ref.current, { autoAlpha: 1 }); return; }
    let s: SplitText | undefined, dead = false;
    document.fonts.ready.then(() => { if (dead || !ref.current) return;
      s = SplitText.create(ref.current, { type: "lines,words,chars", mask: "lines", linesClass: "line" }); gsap.set(ref.current, { autoAlpha: 1 });
      gsap.from(s.chars, { yPercent: (i: number) => (i % 2 ? 110 : -110), duration: 1.15, ease: "power4.out", stagger: 0.016, scrollTrigger: { trigger: ref.current, start: "top 88%" }, onComplete: () => s?.revert() }); });
    return () => { dead = true; s?.revert(); };
  }, { dependencies: [open], scope: ref });
  return <Tag ref={ref} className={`display ${className}`}>{children}</Tag>;
}
