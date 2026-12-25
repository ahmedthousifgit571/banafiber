import type { Metadata } from "next";
import { AboutPage } from "@/components/AboutPage";
import { site } from "@/content/site";
export const metadata: Metadata = { title: `About ${site.name}` };
export default function Page() { return <AboutPage />; }
