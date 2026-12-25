"use client";
import Image from "next/image";
import { useState } from "react";
import { photos, type Photo as P, type PhotoId } from "@/content/photos";
/** Shows the local copy at once, then fades in the full-size photo. */
export function Photo({ id, sizes = "(max-width: 860px) 640px, 100vw", eager = false, decorative = false }: { id: PhotoId; sizes?: string; eager?: boolean; decorative?: boolean }) {
  const p: P = photos[id], [big, setBig] = useState<"wait" | "ok" | "fail">("wait");
  return (
    <span className="photo">
      <Image src={p.file} alt={decorative ? "" : p.alt} fill sizes={sizes} loading={eager ? "eager" : "lazy"} draggable={false} />
      {p.remote && big !== "fail" && <Image src={p.remote} alt="" aria-hidden fill sizes={sizes} quality={85} draggable={false} style={{ opacity: big === "ok" ? 1 : 0 }} onLoad={() => setBig("ok")} onError={() => setBig("fail")} />}
    </span>
  );
}
