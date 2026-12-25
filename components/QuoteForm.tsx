"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { products } from "@/content/products";
import { clothes, cloths, homeware, ranges, scenes } from "@/content/ranges";
import { fibres, quote } from "@/content/site";
const GROUPS = ranges.map((r) => ({ r, names: r.id === "clothing" ? clothes.map((c) => c.name) : r.id === "home" ? homeware.map((c) => c.name) : r.id === "fabric" ? cloths.map((c) => c.name) : scenes.map((s) => s.title) }));
const find = (v: string) => { const p = products.find((x) => x.id === v); if (p) return { id: p.id, name: p.name, unit: p.unit as string, min: p.min }; const [a, b] = v.split(":"), g = GROUPS.find((x) => x.r.id === a); return g && (!b || g.names.includes(b)) ? { id: v, name: b ? `${b} (${g.r.name.toLowerCase()})` : `${g.r.name}, not sure which yet`, unit: g.r.unit, min: 0 } : undefined; };
const HUES = ["#c4562f", "#1f6f83", "#d99a3c", "#e4e3dc", "#7b2f28", "#2d8f8a"];
export function QuoteForm() {
  const [dir, setDir] = useState("Buy from you"), [pick, setPick] = useState<string[]>([]), [n, setN] = useState(3), [item, setItem] = useState(""), made = find(item), [err, setErr] = useState<Record<string, string>>({}), [state, setState] = useState<"idle" | "sending" | "done">("idle"), done = useRef<HTMLDivElement>(null);
  useEffect(() => { const q = new URLSearchParams(location.search), f = q.get("fibre"), p = q.get("product"); if (p && find(p)) setItem(p); if (f && fibres.some((x) => x.id === f)) setPick([f]); }, []);
  useEffect(() => { if (state === "done") done.current?.focus(); }, [state]);
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = e.currentTarget, d = Object.fromEntries(new FormData(f)) as Record<string, string>, x: Record<string, string> = {};
    if (!d.name?.trim()) x.name = "Enter your name so we know who to reply to."; if (!/^\S+@\S+\.\S+$/.test(d.email ?? "")) x.email = "Enter an email address, like name@example.com."; setErr(x);
    const bad = Object.keys(x)[0]; if (bad) { (f.elements.namedItem(bad) as HTMLElement).focus(); return; }
    setState("sending");
    try { const r = await fetch("/api/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...d, direction: dir, fibres: pick, containers: made ? 0 : n, product: made?.name ?? "", amount: made && d.amount ? `${d.amount} ${made.unit}` : "" }) }); if (!r.ok) throw 0; setState("done"); }
    catch { setErr({ form: "The request didn't go through. Check your connection and try again." }); setState("idle"); }
  }
  if (state === "done") return <div className="done" ref={done} tabIndex={-1}><h3 className="display">{quote.success}</h3><p>{quote.successText}</p></div>;
  return (
    <form className="form" onSubmit={send} noValidate>
      <fieldset><legend>I want to</legend><div className="chips">{["Buy from you", "Sell to you"].map((d) => <label key={d}><input type="radio" name="direction" checked={dir === d} onChange={() => setDir(d)} /><span>{d}</span></label>)}</div></fieldset>
      <fieldset><legend>Fibre</legend><div className="chips">{fibres.map((f) => <label key={f.id}><input type="checkbox" checked={pick.includes(f.id)} onChange={(e) => setPick(e.target.checked ? [...pick, f.id] : pick.filter((x) => x !== f.id))} /><span>{f.name}</span></label>)}</div></fieldset>
      <div className="field wide"><label htmlFor="q-item">Finished product</label><select id="q-item" value={item} onChange={(e) => setItem(e.target.value)}><option value="">None, only fibre</option><optgroup label="Ready to order">{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>{GROUPS.map(({ r, names }) => <optgroup key={r.id} label={`${r.name}, made to order`}><option value={r.id}>Not sure which yet</option>{names.map((n) => <option key={n} value={`${r.id}:${n}`}>{n}</option>)}</optgroup>)}</select></div>
      {made ? <div className="field wide" key={made.id}><label htmlFor="q-amount">Quantity in {made.unit}{made.min ? `, from ${made.min}` : ""}</label><input id="q-amount" name="amount" type="number" inputMode="numeric" min={made.min || 1} step={made.min ? 10 : 1} defaultValue={made.min || undefined} /></div> : <div className="qty"><label htmlFor="q-n">Quantity</label><output htmlFor="q-n">{n === 24 ? "24 or more containers" : n === 1 ? "1 container" : `${n} containers`}</output>
        <div className="stack" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} data-on={i < n} style={{ background: HUES[(i * 7 + (i >> 2)) % 6], transitionDelay: `${(i % 6) * 18}ms` }} />)}</div>
        <input id="q-n" type="range" min={1} max={24} value={n} onChange={(e) => setN(+e.target.value)} /></div>}
      {([["name", "Name", "text", "name"], ["email", "Email", "email", "email"], ["company", "Company", "text", "organization"], ["port", "Destination port", "text", "off"]] as const).map(([k, l, t, a]) => <div className="field" key={k}><label htmlFor={`q-${k}`}>{l}</label><input id={`q-${k}`} name={k} type={t} autoComplete={a} aria-invalid={!!err[k]} aria-describedby={err[k] ? `e-${k}` : undefined} />{err[k] && <p className="err" id={`e-${k}`}>{err[k]}</p>}</div>)}
      <div className="field wide"><label htmlFor="q-note">Anything else, such as grade or packing</label><textarea id="q-note" name="note" rows={2} /></div>
      {err.form && <p className="err wide" role="alert">{err.form}</p>}
      <button className="btn solid" disabled={state === "sending"}>{state === "sending" ? quote.sending : quote.submit}</button>
    </form>
  );
}
