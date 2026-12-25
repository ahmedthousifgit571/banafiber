"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { nav, site } from "@/content/site";
import { TLink } from "./Shell";

/** Header text switches colour to suit whichever [data-tone] section is under it. */
export function Header() {
  const path = usePathname();
  const [tone, setTone] = useState("dark"), [hidden, setHidden] = useState(false);
  useEffect(() => {
    let raf = 0, last = scrollY;
    const check = () => {
      raf = 0;
      // Steps aside while reading down, returns on the way up. Always visible over the 3D scene.
      const y = scrollY, over = document.getElementById("top")?.getBoundingClientRect().bottom ?? 0;
      if (Math.abs(y - last) > 6) { setHidden(y > last && y > 120 && over < 80); last = y; }
      for (const s of document.querySelectorAll<HTMLElement>("[data-tone]")) {
        const r = s.getBoundingClientRect();
        if (r.top <= 40 && r.bottom > 40) { setTone(s.dataset.tone!); return; }
      }
    };
    const f = () => { raf ||= requestAnimationFrame(check); };
    f(); addEventListener("scroll", f, { passive: true }); addEventListener("resize", f);
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", f); removeEventListener("resize", f); };
  }, [path]);
  return (
    <header className="header" data-on={tone} data-hidden={hidden}>
      <TLink href="/" className="header-mark" aria-label={`${site.name}, home`}><span lang="ml">{site.mark}</span></TLink>
      <nav aria-label="Main">
        {nav.map((n) => (
          <TLink key={n.href} href={n.href} className="nav-link" aria-current={path === n.href ? "page" : undefined}>{n.label}</TLink>
        ))}
      </nav>
    </header>
  );
}
