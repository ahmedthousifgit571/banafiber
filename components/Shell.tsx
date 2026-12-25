"use client";
import Lenis from "lenis";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type AnchorHTMLAttributes, type ReactNode } from "react";
import { gsap, reduced, ScrollTrigger } from "@/lib/motion";

type Ctx = { go: (href: string) => void; top: () => void; /** Scrolls the page to a position in pixels. */ glide: (y: number, seconds?: number) => void; progress: (p: number) => void; /** Stops the page scrolling behind a full-screen view. */ hold: (on: boolean) => void; open: boolean };
const C = createContext<Ctx>(null!);
export const useShell = () => useContext(C);
const N = 22;

/** Smooth scroll, loader and page changes. Pages open and close like threads on a loom. */
export function Shell({ children }: { children: ReactNode }) {
  const router = useRouter(), path = usePathname(), lenis = useRef<Lenis | null>(null), wrap = useRef<HTMLDivElement>(null), num = useRef<HTMLSpanElement>(null), line = useRef<HTMLSpanElement>(null), label = useRef<HTMLDivElement>(null);
  const opened = useRef(false), moving = useRef(false), hash = useRef(""), load = useRef({ v: 0 }); const [open, setOpen] = useState(false);
  const strips = () => gsap.utils.toArray<HTMLElement>(".warp i", wrap.current);

  const reveal = useCallback(() => {
    if (opened.current) return; opened.current = true; ScrollTrigger.refresh();
    const s = strips(), done = () => { gsap.set(wrap.current, { visibility: "hidden" }); };
    gsap.to(label.current, { autoAlpha: 0, duration: 0.3 });
    if (reduced()) { done(); setOpen(true); return; }
    s.forEach((e, i) => gsap.set(e, { transformOrigin: i % 2 ? "50% 100%" : "50% 0%" }));
    gsap.to(s, { scaleY: 0, duration: 1.15, ease: "power4.inOut", stagger: { each: 0.028, from: "center" }, onComplete: done });
    gsap.delayedCall(0.55, () => { setOpen(true); lenis.current?.start(); });
  }, []);
  const progress = useCallback((p: number) => {
    if (opened.current) return;
    gsap.to(load.current, { v: p, duration: 0.6, ease: "power2.out", overwrite: true, onUpdate: () => { if (num.current) num.current.textContent = String(Math.round(load.current.v * 100)); if (line.current) line.current.style.transform = `scaleX(${load.current.v})`; }, onComplete: () => { if (p >= 1) reveal(); } });
  }, [reveal]);
  const jump = useCallback((h: string, now = false) => { const el = h ? document.getElementById(h) : null; if (lenis.current) lenis.current.resize(); if (lenis.current) lenis.current.scrollTo(el ?? 0, now ? { immediate: true, force: true } : { duration: 1.8 }); else if (el) el.scrollIntoView(); else window.scrollTo(0, 0); }, []);
  const glide = useCallback((y: number, seconds = 1.2) => { if (lenis.current) lenis.current.scrollTo(y, seconds ? { duration: seconds } : { immediate: true }); else window.scrollTo(0, y); }, []);
  const hold = useCallback((on: boolean) => { if (on) lenis.current?.stop(); else lenis.current?.start(); document.documentElement.style.overflow = on && !lenis.current ? "hidden" : ""; }, []);
  const go = useCallback((href: string) => {
    const [to, h = ""] = href.split("#"), base = (to || "/").split("?")[0];
    if (base === location.pathname && !to.includes("?")) return jump(h);
    if (moving.current) return; moving.current = true; hash.current = h; lenis.current?.stop(); setOpen(false);
    gsap.set(wrap.current, { visibility: "visible" }); gsap.set(label.current, { autoAlpha: 0 });
    const s = strips(); s.forEach((e, i) => gsap.set(e, { transformOrigin: i % 2 ? "50% 0%" : "50% 100%" }));
    if (reduced()) { gsap.set(s, { scaleY: 1 }); router.push(to || "/"); return; }
    gsap.to(s, { scaleY: 1, duration: 0.8, ease: "power4.inOut", stagger: { each: 0.018, from: "edges" }, onComplete: () => router.push(to || "/") });
  }, [jump, router]);

  useEffect(() => {
    if (reduced()) return;
    const l = new Lenis({ lerp: 0.09, wheelMultiplier: 0.95 }); lenis.current = l; l.stop(); l.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => l.raf(t * 1000); gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(tick); l.destroy(); lenis.current = null; };
  }, []);
  useEffect(() => {
    history.scrollRestoration = "manual";
    const again = opened.current || moving.current; moving.current = false;
    window.scrollTo(0, 0); lenis.current?.scrollTo(0, { immediate: true, force: true });
    if (again) { opened.current = false; load.current.v = 0; gsap.set(wrap.current, { visibility: "visible" }); gsap.set(strips(), { scaleY: 1 }); }
    if (!hash.current && location.hash) hash.current = location.hash.slice(1);
    const t = setTimeout(() => { if (path !== "/") progress(1); if (hash.current) { const h = hash.current; hash.current = ""; ScrollTrigger.refresh(); requestAnimationFrame(() => jump(h, true)); setTimeout(() => jump(h, true), 500); } }, 120);
    return () => clearTimeout(t);
  }, [path, progress, jump]);

  const value = useMemo(() => ({ go, top: () => jump(""), glide, progress, hold, open }), [go, jump, glide, progress, hold, open]);
  return (
    <C.Provider value={value}>
      {children}
      <div className="loader" ref={wrap} aria-hidden={open}>
        <div className="warp">{Array.from({ length: N }, (_, i) => <i key={i} />)}</div>
        <div className="loader-label" ref={label} role="status"><span className="loader-line"><span ref={line} /></span><span><span ref={num}>0</span>%</span><span className="sr">Loading</span></div>
      </div>
    </C.Provider>
  );
}
export function TLink({ href, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const { go } = useShell();
  return <Link href={href} {...rest} onClick={(e) => { onClick?.(e); if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); go(href); }} />;
}
