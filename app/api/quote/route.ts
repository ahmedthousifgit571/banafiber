import { NextResponse } from "next/server";
/** Receives the quote form. Connect your email service or CRM where marked. */
export async function POST(req: Request) {
  let b: Record<string, unknown>; try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const s = (k: string, n = 200) => String(b?.[k] ?? "").trim().slice(0, n);
  const enquiry = { direction: s("direction"), fibres: Array.isArray(b?.fibres) ? b.fibres.map(String).slice(0, 10) : [], containers: Number(b?.containers) || 0, product: s("product"), amount: s("amount", 40), name: s("name"), email: s("email"), company: s("company"), port: s("port"), note: s("note", 2000) };
  if (!enquiry.name || !/^\S+@\S+\.\S+$/.test(enquiry.email)) return NextResponse.json({ error: "Name and email are required" }, { status: 422 });
  // TODO: send `enquiry` to your inbox or CRM. Until then it is only printed in the server log.
  console.info("New quote request", enquiry);
  return NextResponse.json({ ok: true });
}
