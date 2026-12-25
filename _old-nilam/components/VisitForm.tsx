"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { houseTypes, plots, visit } from "@/content/site";

type Errors = Partial<Record<"name" | "email" | "form", string>>;

export function VisitForm() {
  const [month, setMonth] = useState<string | null>(null), [plot, setPlot] = useState(""), [errors, setErrors] = useState<Errors>({}), [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const done = useRef<HTMLDivElement>(null);
  useEffect(() => { const p = new URLSearchParams(location.search).get("plot"); if (p && plots.some((x) => String(x.id) === p && x.status !== "sold")) setPlot(p); }, []);
  useEffect(() => { if (state === "done") done.current?.focus(); }, [state]);
  const note = visit.months.find((m) => m.label === month);

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget, data = Object.fromEntries(new FormData(f)) as Record<string, string>, err: Errors = {};
    if (!data.name?.trim()) err.name = "Enter your name so we know who to expect.";
    if (!/^\S+@\S+\.\S+$/.test(data.email ?? "")) err.email = "Enter an email address, like name@example.com.";
    setErrors(err);
    if (err.name || err.email) { (f.elements.namedItem(err.name ? "name" : "email") as HTMLElement).focus(); return; }
    setState("sending");
    try {
      const r = await fetch("/api/enquiry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (!r.ok) throw new Error(String(r.status));
      setState("done");
    } catch { setErrors({ form: "The request didn't go through. Check your connection and try again." }); setState("idle"); }
  }

  if (state === "done") return <div className="form-done" ref={done} tabIndex={-1}><h3>{visit.success}</h3><p>{visit.successBody}</p></div>;
  return (
    <form className="form" onSubmit={send} noValidate>
      <fieldset className="months">
        <legend>Month</legend>
        <div className="month-row">
          {visit.months.map((m) => (
            <label key={m.label} title={m.note}>
              <input type="radio" name="month" value={m.label} checked={month === m.label} onChange={() => setMonth(m.label)} />
              <span className="bar"><i style={{ height: `${8 + m.rain * 92}%` }} /></span><span>{m.label}</span>
            </label>
          ))}
        </div>
        <p className="month-note" aria-live="polite">{note ? note.note : "Bars show how much rain to expect"}</p>
      </fieldset>
      <div className="field"><label htmlFor="v-name">Name</label><input id="v-name" name="name" autoComplete="name" aria-invalid={!!errors.name} aria-describedby={errors.name ? "e-name" : undefined} />{errors.name && <p id="e-name" className="err">{errors.name}</p>}</div>
      <div className="field"><label htmlFor="v-email">Email</label><input id="v-email" name="email" type="email" autoComplete="email" aria-invalid={!!errors.email} aria-describedby={errors.email ? "e-email" : undefined} />{errors.email && <p id="e-email" className="err">{errors.email}</p>}</div>
      <div className="field"><label htmlFor="v-phone">Phone, if you prefer a call</label><input id="v-phone" name="phone" type="tel" autoComplete="tel" /></div>
      <div className="field"><label htmlFor="v-plot">Plot</label>
        <select id="v-plot" name="plot" value={plot} onChange={(e) => setPlot(e.target.value)}>
          <option value="">Not sure yet</option>
          {plots.filter((p) => p.status !== "sold").map((p) => <option key={p.id} value={p.id}>{`Plot ${p.id}, ${houseTypes[p.type].name.toLowerCase()}`}</option>)}
        </select></div>
      {errors.form && <p className="err" role="alert">{errors.form}</p>}
      <button className="btn btn-solid" disabled={state === "sending"}>{state === "sending" ? visit.sending : visit.submit}</button>
    </form>
  );
}
