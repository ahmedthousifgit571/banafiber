"use client";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { houseTypes, plots, statusLabel, type HouseType } from "@/content/site";
import { Heading } from "./Heading";
import { Plan } from "./Plan";
import { TLink } from "./Shell";

const TYPES = Object.keys(houseTypes) as HouseType[];

export function PlotList() {
  const [type, setType] = useState<HouseType | "all">("all"), [free, setFree] = useState(false), [cur, setCur] = useState(plots[0].id);
  useEffect(() => { const t = new URLSearchParams(location.search).get("type") as HouseType; if (TYPES.includes(t)) { setType(t); setFree(true); } }, []);
  const list = useMemo(() => plots.filter((p) => (type === "all" || p.type === type) && (!free || p.status === "available")), [type, free]);
  const active = list.find((p) => p.id === cur) ?? list[0];
  return (
    <section className="plots" data-tone="light">
      <div className="plots-main">
        <Heading as="h1">Eleven plots, three houses</Heading>
        <div className="filters">
          <div role="group" aria-label="House type">
            {(["all", ...TYPES] as const).map((t) => <button key={t} aria-pressed={type === t} onClick={() => setType(t)}>{t === "all" ? "All houses" : houseTypes[t].name}</button>)}
          </div>
          <label><input type="checkbox" checked={free} onChange={(e) => setFree(e.target.checked)} />Available only</label>
        </div>
        <ul className="plot-rows">
          {list.map((p) => (
            <li key={p.id} data-active={p.id === active?.id || undefined} onPointerEnter={() => setCur(p.id)}>
              <button onClick={() => setCur(p.id)} aria-pressed={p.id === active?.id}>
                <span className="r-id">{p.id}</span><span className="r-name">{houseTypes[p.type].name}<small>{p.note}</small></span>
                <span className="r-alt">{p.altitude.toLocaleString("en")} m</span><span className="r-status" data-status={p.status}>{statusLabel[p.status]}</span>
              </button>
            </li>
          ))}
        </ul>
        {!list.length && <p className="empty">No plots match. Turn off “Available only” or choose another house.</p>}
      </div>
      {active && (
        <aside className="plots-side" data-drawn>
          <div className="side-img" key={active.type}><Image src={`/renders/${active.type}.jpg`} alt={houseTypes[active.type].name} fill sizes="(min-width: 900px) 40vw, 100vw" priority /></div>
          <div className="side-info">
            <Plan type={active.type} title={houseTypes[active.type].name} key={`p-${active.type}`} />
            <div><h2>Plot {active.id}</h2><p>{houseTypes[active.type].area} indoors, {houseTypes[active.type].bedrooms} bedrooms. {houseTypes[active.type].price}.</p>
              {active.status !== "sold" ? <TLink className="btn" href={`/visit?plot=${active.id}`}>Visit plot {active.id}</TLink> : <p>This plot is sold.</p>}</div>
          </div>
        </aside>
      )}
    </section>
  );
}
