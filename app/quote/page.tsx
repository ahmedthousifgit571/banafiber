import type { Metadata } from "next";
import { Quote } from "@/components/Quote";
import { site } from "@/content/site";
export const metadata: Metadata = { title: `Get a quote from ${site.name}` };
export default function Page() { return <Quote page />; }
