"use client";
import Lenis from "lenis";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type AnchorHTMLAttributes, type ReactNode } from "react";
import { site } from "@/content/site";
import { contour, gsap, reduced, ScrollTrigger } from "@/lib/motion";

type Ctx = {
  go: (href: string) => void;
  scrollTo: (target: string | number) => void;
  /** Called by a page when it is ready to be seen. Pass 0 to 1 to drive the loader. */
  progress: (p: number) => void;
  open: boolean;
};
const ShellCtx = createContext<Ctx>(null!);
export const useShell = () => useContext(ShellCtx);

const BANDS = ["#6f9a72", "#3f7258", "#245142", "#0e332b"];

export function Shell({ children }: { children: ReactNode }) {
  const router = useRouter(), path = usePathname();
  const lenis = useRef<Lenis | null>(null);
  const paths = useRef<(SVGPathElement | null)[]>([]), wrap = useRef<HTMLDivElement>(null), label = useRef<HTMLDivElement>(null), count = useRef<HTMLSpanElement>(null);
  const hole = useRef({ r: 0 }), load = useRef({ v: 0 }), pending = useRef<string | null>(null), hash = useRef("");
  const [open, setOpen] = useState(false);
  const opened = useRef(false);

  const draw = useCallback(() => {
    const w = innerWidth, h = innerHeight, R = Math.hypot(w, h) * 0.66;
    paths.current.forEach((p, i) => {
      if (!p) return;
      const r = Math.max(0, hole.current.r * (1 + 0.24 * 3) - i * 0.24) * R; // outer bands trail the inner ones
      const rr = r * (1 - (3 - i) * 0.02);
      p.setAttribute("d", `M0 0H${w}V${h}H0Z${contour(w / 2, h * 0.52, rr, 1.4 + i * 0.35, 0.86)}`);
    });
  }, []);

  const reveal = useCallback(() => {
    if (opened.current) return;
    opened.current = true;
    ScrollTrigger.refresh();
    const w = wrap.current!;
    gsap.to(label.current, { opacity: 0, duration: 0.35, ease: "power1.out" });
    if (reduced()) { gsap.to(w, { opacity: 0, duration: 0.3, onComplete: () => gsap.set(w, { visibility: "hidden" }) }); setOpen(true); lenis.current?.start(); return; }
    gsap.to(hole.current, {
      r: 1.05, duration: 1.7, delay: 0.15, ease: "power3.inOut", onUpdate: draw,
      onComplete: () => gsap.set(w, { visibility: "hidden" }),
    });
    gsap.delayedCall(0.75, () => { setOpen(true); lenis.current?.start(); });
  }, [draw]);

  const progress = useCallback((p: number) => {
    if (opened.current) return;
    gsap.to(load.current, {
      v: p, duration: 0.7, ease: "power2.out", overwrite: true,
      onUpdate: () => {
        if (count.current) count.current.textContent = String(Math.round(load.current.v * 100));
        label.current?.style.setProperty("--load", String(load.current.v));
      },
      onComplete: () => { if (p >= 1) reveal(); },
    });
  }, [reveal]);

  const go = useCallback((href: string) => {
    const [to, h] = href.split("#");
    if ((to || "/").split("?")[0] === location.pathname && !to.includes("?")) {
      lenis.current?.scrollTo(h ? `#${h}` : 0, { duration: 1.6 }) ?? document.getElementById(h ?? "")?.scrollIntoView();
      return;
    }
    if (pending.current) return;
    pending.current = to; hash.current = h ?? "";
    const w = wrap.current!;
    lenis.current?.stop(); setOpen(false);
    gsap.set(w, { visibility: "visible", opacity: 1 });
    if (reduced()) { hole.current.r = 0; draw(); router.push(href); return; }
    gsap.fromTo(hole.current, { r: 1.05 }, { r: 0, duration: 0.95, ease: "power3.inOut", onUpdate: draw, onComplete: () => router.push(href) });
  }, [draw, router]);

  const scrollTo = useCallback((t: string | number) => {
    if (lenis.current) lenis.current.scrollTo(t, { duration: 1.6 });
    else if (typeof t === "number") scrollTo_(t); else document.querySelector(t)?.scrollIntoView();
  }, []);

  useEffect(() => {
    if (reduced()) return;
    const l = new Lenis({ lerp: 0.095, wheelMultiplier: 0.95, anchors: false });
    lenis.current = l; l.stop();
    l.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => l.raf(t * 1000);
    gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(tick); l.destroy(); lenis.current = null; };
  }, []);

  useEffect(() => {
    history.scrollRestoration = "manual";
    draw();
    const f = () => draw();
    addEventListener("resize", f);
    return () => removeEventListener("resize", f);
  }, [draw]);

  // A new route has mounted: reset scroll, then open the wipe.
  useEffect(() => {
    window.scrollTo(0, 0);
    lenis.current?.scrollTo(0, { immediate: true, force: true });
    const navigated = pending.current !== null || opened.current;
    pending.current = null;
    if (navigated) { opened.current = false; load.current.v = 0; }
    const t = setTimeout(() => {
      if (path !== "/") progress(1);
      if (hash.current) { const h = hash.current; hash.current = ""; requestAnimationFrame(() => { ScrollTrigger.refresh(); lenis.current?.scrollTo(`#${h}`, { immediate: true, force: true }); }); }
    }, 80);
    return () => clearTimeout(t);
  }, [path, progress]);

  const value = useMemo(() => ({ go, scrollTo, progress, open }), [go, scrollTo, progress, open]);
  return (
    <ShellCtx.Provider value={value}>
      {children}
      <div className="wipe" ref={wrap} aria-hidden={open}>
        <svg>{BANDS.map((c, i) => <path key={c} ref={(e) => { paths.current[i] = e; }} fill={c} fillRule="evenodd" />)}</svg>
        <div className="wipe-label" ref={label} role="status">
          <span className="wipe-mark" lang="ml">{site.mark}</span>
          <span className="sr">Loading</span>
          <span className="wipe-count"><span ref={count}>0</span>%</span>
        </div>
      </div>
    </ShellCtx.Provider>
  );
}
const scrollTo_ = (y: number) => window.scrollTo(0, y);

/** Link that plays the contour wipe before changing page. */
export function TLink({ href, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const { go } = useShell();
  return (
    <Link href={href} {...rest} onClick={(e) => {
      onClick?.(e);
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault(); go(href);
    }} />
  );
}
