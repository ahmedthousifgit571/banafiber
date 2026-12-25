import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/marcellus/latin-400.css";
import "@fontsource-variable/instrument-sans/index.css";
import "@/styles/site.css";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Shell } from "@/components/Shell";
import { site } from "@/content/site";
export const metadata: Metadata = { title: site.title, description: site.description };
export const viewport: Viewport = { themeColor: "#0b2b36", viewportFit: "cover" };
export default function Root({ children }: { children: ReactNode }) {
  return <html lang="en"><body><noscript><style>{`.loader{display:none!important}.display,.hero-intro{visibility:visible!important}`}</style></noscript><Shell><Header /><main>{children}</main><Footer /></Shell></body></html>;
}
