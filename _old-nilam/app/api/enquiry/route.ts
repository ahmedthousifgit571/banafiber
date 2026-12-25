import { NextResponse } from "next/server";

/** Receives the visit form. Connect your email service or CRM where marked. */
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const text = (k: string) => String(body?.[k] ?? "").trim().slice(0, 300);
  const enquiry = { name: text("name"), email: text("email"), phone: text("phone"), month: text("month"), plot: text("plot") };
  if (!enquiry.name || !/^\S+@\S+\.\S+$/.test(enquiry.email)) return NextResponse.json({ error: "Name and email are required" }, { status: 422 });

  // TODO: send `enquiry` to your inbox or CRM. Until then it is only printed in the server log.
  console.info("New visit request", enquiry);
  return NextResponse.json({ ok: true });
}
