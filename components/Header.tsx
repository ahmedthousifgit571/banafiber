"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { nav, site } from "@/content/site";
import { TLink } from "./Shell";
export function Header() {
  const path = usePathname(), [tone, setTone] = useState("dark"), [hide, setHide] = useState(false), [solid, setSolid] = useState(false), [menu, setMenu] = useState(false);
  useEffect(() => {
    let raf = 0, last = scrollY;
    const run = () => { raf = 0; const y = scrollY; let t = "dark"; if (Math.abs(y - last) > 5) { setHide(y > last && y > innerHeight * 0.6); last = y; }
      for (const s of document.querySelectorAll<HTMLElement>("[data-tone]")) { const r = s.getBoundingClientRect(); if (r.top <= 40 && r.bottom > 40) { t = s.dataset.tone!; break; } } setTone(t); setSolid(y > (t === "light" ? 24 : innerHeight)); };
    const f = () => { raf ||= requestAnimationFrame(run); }; f(); addEventListener("scroll", f, { passive: true }); addEventListener("resize", f);
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", f); removeEventListener("resize", f); };
  }, [path]);
  useEffect(() => {
    if (!menu) return; const wide = matchMedia("(min-width: 861px)"), close = () => setMenu(false), key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    addEventListener("keydown", key); wide.addEventListener("change", close); document.documentElement.style.overflow = "hidden";
    return () => { removeEventListener("keydown", key); wide.removeEventListener("change", close); document.documentElement.style.overflow = ""; };
  }, [menu]);
  return (
    <header className="header" data-on={menu ? "dark" : tone} data-hide={hide && !menu} data-solid={solid && !menu} data-menu={menu}>
      <TLink href="/" className="brand" onClick={() => setMenu(false)}>{site.name}</TLink>
      <button className="menu-btn" aria-expanded={menu} aria-controls="nav" onClick={() => setMenu(!menu)}>{menu ? "Close" : "Menu"}</button>
      <nav id="nav" aria-label="Main">{nav.map((n) => <TLink key={n.href} href={n.href} onClick={() => setMenu(false)} aria-current={path === n.href ? "page" : undefined}>{n.label}</TLink>)}</nav>
    </header>
  );
}
