import type { Metadata } from "next";
import { FibreIndex } from "@/components/FibreIndex";
import { site } from "@/content/site";
export const metadata: Metadata = { title: `Fibres from ${site.name}` };
export default function Page() { return <FibreIndex />; }
