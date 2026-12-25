import type { Metadata } from "next";
import { ProductIndex } from "@/components/ProductIndex";
import { site } from "@/content/site";
export const metadata: Metadata = { title: `Products from ${site.name}` };
export default function Page() { return <ProductIndex />; }
