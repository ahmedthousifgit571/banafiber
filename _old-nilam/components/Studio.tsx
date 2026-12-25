"use client";
import "@fontsource-variable/anek-malayalam/standard.css";
import { useEffect, useRef } from "react";
import { site } from "@/content/site";
import { Hillside, STILLS } from "@/lib/scene/hillside";

/** Bare scene used to export stills: see "Re-rendering the images" in the README. */
export default function Studio() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const h = new Hillside(ref.current!, "high");
    h.resize(innerWidth, innerHeight);
    Promise.all([h.build(), document.fonts.load("700 100px 'Anek Malayalam Variable'")]).then(() => { h.setTitle(site.name, "'Anek Malayalam Variable'"); Object.assign(window, { ready: true }); });
    Object.assign(window, { hill: h, STILLS });
    return () => h.dispose();
  }, []);
  return <canvas ref={ref} style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh" }} />;
}
