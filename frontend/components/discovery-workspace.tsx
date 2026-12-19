"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Compass, Loader2, Plus } from "lucide-react";
import { apiJson } from "@/lib/client-api";

type Candidate = { providerId: string; companyName: string; website: string | null; sourceUrl: string; observation: string; city: string; category: string };
type Result = { provider: string; candidates: Candidate[]; searchedAt: string; note: string };
const cities = [{ value: "karachi", label: "Karachi" }, { value: "lahore", label: "Lahore" }, { value: "dubai", label: "Dubai" }, { value: "manchester", label: "Manchester" }];
const categories = [{ value: "clinic", label: "Clinics" }, { value: "dentist", label: "Dental practices" }, { value: "estate_agent", label: "Property agencies" }, { value: "hotel", label: "Hotels" }];

export function DiscoveryWorkspace() {
  const [city, setCity] = useState("karachi");
  const [category, setCategory] = useState("clinic");
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice(""); setResult(null); setSaved([]);
    try {
      setResult(await apiJson<Result>("/api/discovery/search", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ city, category }) }));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Search failed."); }
    finally { setBusy(false); }
  }
  async function save(candidate: Candidate) {
    setSaving(candidate.providerId); setError(""); setNotice("");
    try {
      await apiJson("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ companyName: candidate.companyName, website: candidate.website ?? undefined, sourceUrl: candidate.sourceUrl, observation: candidate.observation, confidence: "HYPOTHESIS" }) });
      setSaved((items) => [...items, candidate.providerId]); setNotice(`${candidate.companyName} added to your review queue.`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save company. It may already be in your CRM."); }
    finally { setSaving(null); }
  }
  return <div className="page-shell discovery-page"><div className="topline"><span className="topline-label">WORKSPACE / DISCOVERY</span><span className="topline-right">Bounded public-source search</span></div><div className="crm-head"><div><span className="eyebrow">RESEARCH PREVIEW</span><h1>Find companies worth reviewing.</h1><p>Search public business listings, inspect the source, then choose what belongs in your CRM.</p></div><Compass size={32} /></div><form className="panel discovery-form" onSubmit={search}><label className="field">City<select value={city} onChange={(event) => setCity(event.target.value)}>{cities.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label><label className="field">Business type<select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label><button className="button button-primary" disabled={busy}>{busy ? <><Loader2 size={16} /> Searching…</> : <>Search sources <ArrowUpRight size={16} /></>}</button></form><p className="discovery-note">Source: © OpenStreetMap contributors via Overpass. Map listings can be missing or outdated. No email addresses are inferred, and no outreach starts from this search.</p>{error && <p role="alert" className="form-error">{error}</p>}{notice && <p role="status" className="form-success">{notice} <Link href="/leads">Review leads</Link></p>}{result && <section className="discovery-results"><div className="crm-panel-head"><div><span className="eyebrow">SOURCE RESULTS</span><h2>{result.candidates.length} candidates</h2></div><small>{new Date(result.searchedAt).toLocaleString()}</small></div><p>{result.note}</p>{result.candidates.length ? <div className="discovery-grid">{result.candidates.map((candidate) => <article className="panel discovery-card" key={candidate.providerId}><span className="eyebrow">{candidate.category} · {candidate.city}</span><h3>{candidate.companyName}</h3><p>{candidate.observation}</p><div className="discovery-links"><a href={candidate.sourceUrl} target="_blank" rel="noreferrer">Map source <ArrowUpRight size={13} /></a>{candidate.website && <a href={candidate.website} target="_blank" rel="noreferrer">Website <ArrowUpRight size={13} /></a>}</div><button type="button" className="button" disabled={saving !== null || saved.includes(candidate.providerId)} onClick={() => void save(candidate)}>{saved.includes(candidate.providerId) ? <><Check size={15} /> Saved for review</> : saving === candidate.providerId ? "Saving…" : <><Plus size={15} /> Save for review</>}</button></article>)}</div> : <div className="empty-state"><p>No matching public listings were returned for this city and type. Try another category or add a company manually.</p><Link href="/leads" className="text-link">Add a sourced lead</Link></div>}</section>}</div>;
}
