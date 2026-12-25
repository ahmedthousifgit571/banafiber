import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/anek-malayalam/standard.css";
import "@/styles/site.css";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Shell } from "@/components/Shell";
import { site } from "@/content/site";

export const metadata: Metadata = { title: site.title, description: site.description };
export const viewport: Viewport = { themeColor: "#0e332b" };

export default function Root({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <noscript><style>{`.wipe{display:none!important}.heading{visibility:visible!important}`}</style></noscript>
        <Shell><Header /><main>{children}</main><Footer /></Shell>
      </body>
    </html>
  );
}
