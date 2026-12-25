import type { Metadata } from "next";
import { Contact } from "@/components/Contact";
import { Quote } from "@/components/Quote";
import { site } from "@/content/site";
export const metadata: Metadata = { title: `Contact ${site.name}` };
export default function Page() { return <><Contact /><Quote details={false} /></>; }
