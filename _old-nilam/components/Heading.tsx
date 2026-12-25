"use client";
import { useRef } from "react";
import { gsap, reduced, SplitText, useGSAP } from "@/lib/motion";
import { useShell } from "./Shell";

/** Headline whose letters open from condensed to wide as they arrive. */
export function Heading({ as: Tag = "h2", className = "", children }: { as?: "h1" | "h2" | "h3"; className?: string; children: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const { open } = useShell();
  useGSAP(() => {
    if (!open || reduced()) { if (open) gsap.set(ref.current, { autoAlpha: 1 }); return; }
    let split: SplitText | undefined;
    document.fonts.ready.then(() => {
      if (!ref.current) return;
      split = SplitText.create(ref.current, { type: "lines,words", mask: "lines", linesClass: "h-line" });
      gsap.set(ref.current, { autoAlpha: 1 });
      gsap.fromTo(split.words, { yPercent: 105, "--w": 75 }, {
        yPercent: 0, "--w": 112, duration: 1.25, ease: "power3.out", stagger: 0.045,
        scrollTrigger: { trigger: ref.current, start: "top 86%" }, onComplete: () => split?.revert(),
      });
    });
    return () => split?.revert();
  }, { dependencies: [open], scope: ref });
  return <Tag ref={ref} className={`heading ${className}`}>{children}</Tag>;
}
