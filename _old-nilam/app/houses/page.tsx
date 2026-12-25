import type { Metadata } from "next";
import { PlotList } from "@/components/PlotList";
import { site } from "@/content/site";
export const metadata: Metadata = { title: `Houses at ${site.name}` };
export default function Page() { return <PlotList />; }
