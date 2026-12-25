import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RangePage } from "@/components/RangePage";
import { ranges } from "@/content/ranges";
import { site } from "@/content/site";
type P = { params: Promise<{ range: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => ranges.map((r) => ({ range: r.id }));
export async function generateMetadata({ params }: P): Promise<Metadata> { const { range } = await params, r = ranges.find((x) => x.id === range); return r ? { title: `${r.name} in banana fibre, ${site.name}`, description: r.text } : {}; }
export default async function Page({ params }: P) { const { range } = await params, r = ranges.find((x) => x.id === range); if (!r) notFound(); return <RangePage key={r.id} id={r.id} />; }
