import type { Metadata } from "next";
import { Visit } from "@/components/Visit";
import { site } from "@/content/site";
export const metadata: Metadata = { title: `Plan a visit to ${site.name}` };
export default function Page() { return <Visit page />; }
