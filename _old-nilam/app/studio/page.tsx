import { notFound } from "next/navigation";
import Studio from "@/components/Studio";
/** Development only: the bare 3D scene, for exporting stills. */
export default function Page() { if (process.env.NODE_ENV === "production") notFound(); return <Studio />; }
