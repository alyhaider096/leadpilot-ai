"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Compass, Globe2, Loader2, Plus, Search } from "lucide-react";
import { apiJson } from "@/lib/client-api";

type Candidate = { providerId: string; companyName: string; website: string | null; sourceUrl: string; observation: string; city: string; category: string; locationStatus?: "supported" | "review" };
type Result = { credits?: number | null; market?: {city:string;region:string;country:string}; provider: string; candidates: Candidate[]; searchedAt: string; note: string };
type Research = { provider: string; observations: { sourceUrl: string; title: string; observation: string; confidence: string }[]; credits: number | null; note: string };
const cities = [{ value: "karachi", label: "Karachi" }, { value: "lahore", label: "Lahore" }, { value: "dubai", label: "Dubai" }, { value: "manchester", label: "Manchester" }];
const categories = [{ value: "clinic", label: "Clinics" }, { value: "dentist", label: "Dental practices" }, { value: "estate_agent", label: "Property agencies" }, { value: "hotel", label: "Hotels" }];

const webMarkets = {
  "United Kingdom": ["Manchester", "London", "Birmingham", "Leeds"],
  "United States": ["Austin", "Dallas", "Houston", "New York"],
  Pakistan: ["Karachi", "Lahore", "Islamabad", "Rawalpindi"],
  India: ["Mumbai", "Delhi", "Bengaluru", "Hyderabad"],
} as const;

export function DiscoveryWorkspace() {
  const [mode, setMode] = useState<"web" | "map">("web");
  const [profile, setProfile] = useState<{targetIndustries:string[];targetGeographies:string[]} | null>(null);
  const [industry, setIndustry] = useState("");
  const [targetCity, setTargetCity] = useState("");
  const [region, setRegion] = useState("");
  const [market, setMarket] = useState<keyof typeof webMarkets | "" | "other">("");
  const [customCountry, setCustomCountry] = useState("");
  const country = market === "other" ? customCountry : market;
  const suggestedCities = market && market !== "other" ? webMarkets[market] : (profile?.targetGeographies ?? []);

  const [checked, setChecked] = useState<string[]>([]);
  const [city, setCity] = useState("karachi");
  const [category, setCategory] = useState("clinic");
  const [result, setResult] = useState<Result | null>(null);
  const [research, setResearch] = useState<Record<string, Research>>({});
  const [busy, setBusy] = useState(false);
  const [researching, setResearching] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [tavilyConfigured, setTavilyConfigured] = useState(false);
  useEffect(() => { apiJson<{ tavilyConfigured: boolean }>("/api/discovery/providers").then((value) => setTavilyConfigured(value.tavilyConfigured)).catch(() => undefined); }, []);

  useEffect(() => {
    apiJson<{profile: typeof profile}>("/api/business-profile").then(value => setProfile(value.profile)).catch(() => undefined);
  }, []);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice(""); setResult(null); setSaved({}); setResearch({}); setChecked([]);
    try {
      const web = mode === "web";
      setResult(await apiJson<Result>(web ? "/api/discovery/tavily" : "/api/discovery/search", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(web ? { industry: industry.trim(), city: targetCity.trim(), region: region.trim(), country: country.trim() } : { city, category }),
      }));
    }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Search failed."); }
    finally { setBusy(false); }
  }
  async function researchCompany(candidate: Candidate) {
    if (!candidate.website) return;
    setResearching(candidate.providerId); setError("");
    try {
      const data = await apiJson<Research>("/api/discovery/research", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ companyName: candidate.companyName, website: candidate.website }) });
      setResearch((current) => ({ ...current, [candidate.providerId]: data }));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Website research failed."); }
    finally { setResearching(null); }
  }
  async function save(candidate: Candidate) {
    setSaving(candidate.providerId); setError(""); setNotice("");
    try {
      const { lead } = await apiJson<{ lead: { id: string } }>("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ companyName: candidate.companyName, website: candidate.website ?? undefined, sourceUrl: candidate.sourceUrl, observation: candidate.locationStatus ? "Search target: " + candidate.category + " · " + (result?.market ? [result.market.city,result.market.region,result.market.country].join(", ") : candidate.city) + ". Reviewer confirmed company and location. Source excerpt: " + candidate.observation : candidate.observation, confidence: "HYPOTHESIS", excerpts: research[candidate.providerId]?.observations }) });
      setSaved((items) => ({ ...items, [candidate.providerId]: lead.id })); setNotice(`${candidate.companyName} added to your review queue.`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save company. It may already be in your CRM."); }
    finally { setSaving(null); }
  }

  return <div className="page-shell discovery-page">
    <header className="discovery-heading">
      <div><span className="eyebrow">PROSPECTING</span><h1>Find leads</h1><p>Find companies in your target market and save the ones worth pursuing.</p></div>
      <Link href="/leads" className="discovery-queue">Lead review queue <ArrowUpRight size={16} /></Link>
    </header>
    <form className="panel discovery-form" onSubmit={search}>
      <fieldset disabled={busy || saving !== null || researching !== null} className="discovery-fields">
      <div className="discovery-form-head">
        <div className="discovery-form-title"><span className="discovery-icon"><Globe2 size={21} /></span><div><h2>Search criteria</h2><p>Choose where to look and which businesses to find.</p></div></div>
        <label className="field discovery-source">Source<select value={mode} onChange={event => setMode(event.target.value === "map" ? "map" : "web")}><option value="web">Tavily · public websites</option><option value="map">OpenStreetMap · local listings</option></select></label>
      </div>
      {mode === "web" && <div className="discovery-offers"><span>Search ideas</span>{["Hospitals", "Dental clinics", "Cleaning companies", "Web design agencies", "Property management companies"].map(idea => <button type="button" className="button" key={idea} onClick={() => setIndustry(idea)}>{idea}</button>)}</div>}
      <div className="discovery-inputs">
      {mode === "web" ? <>
        <label className="field">Business type<input required minLength={2} maxLength={100} value={industry} onChange={event => setIndustry(event.target.value)} list="discovery-industries" placeholder="Dental clinics" /></label>
        <datalist id="discovery-industries">{profile?.targetIndustries.map(value => <option key={value} value={value}/>)}</datalist>
        <label className="field">Country
          <select required value={market} onChange={event => {
            setMarket(event.target.value as typeof market);
            setTargetCity("");
            setRegion("");
          }}>
            <option value="" disabled>Select a country</option>
            {Object.keys(webMarkets).map(value => <option key={value} value={value}>{value}</option>)}
            <option value="other">Other country</option>
          </select>
        </label>
        {market === "other" && <label className="field">Country name<input required minLength={2} maxLength={80} value={customCountry} onChange={event => setCustomCountry(event.target.value)} /></label>}
        <label className="field">City or area<input required minLength={2} maxLength={80} value={targetCity} onChange={event => setTargetCity(event.target.value)} list="discovery-markets" placeholder="Enter a city or area" /></label>
        <datalist id="discovery-markets">{suggestedCities.map(value => <option key={value} value={value}/>)}</datalist>
        <label className="field">Region or state<input required minLength={2} maxLength={80} value={region} onChange={event => setRegion(event.target.value)} placeholder="Greater Manchester" /></label>
      </> : <>
      <label className="field">City<select value={city} onChange={(event) => setCity(event.target.value)}>{cities.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
      <label className="field">Business type<select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
      </>}
      </div>
      <div className="discovery-form-foot">
        <p className="discovery-note">{mode === "map" ? "© OpenStreetMap contributors via Overpass" : tavilyConfigured ? <><span className="discovery-online" /> Tavily connected <span className="discovery-note-divider">·</span> Up to 12 web results per search</> : "Tavily requires a server API key."}</p>
        <button className="button button-primary" disabled={busy || (mode === "web" && !tavilyConfigured)}>{busy ? <><Loader2 className="spin" size={16} /> Searching…</> : <><Search size={16} /> Find companies</>}</button>
      </div>
      </fieldset>
    </form>
    {error && <p role="alert" className="form-error">{error}</p>}{notice && <p role="status" className="form-success">{notice} <Link href="/leads">Review leads</Link></p>}
    {!result && !error && <section className="discovery-waiting" aria-live="polite" aria-busy={busy}>
      <span className="discovery-icon">{busy ? <Loader2 className="spin" size={21} /> : <Compass size={21} />}</span>
      <div><h2>{busy ? "Searching for companies" : "Search results"}</h2><p>{busy ? "Checking public sources for matching businesses." : "Run a search to review company websites, location evidence, and contact status."}</p></div>
    </section>}
    {result && <section className="discovery-results"><div className="crm-panel-head"><div><span className="eyebrow">SOURCE RESULTS</span><h2>{result.candidates.length} candidates</h2></div><small>{new Date(result.searchedAt).toLocaleString()}</small></div><p>{result.provider} · {result.credits != null && result.credits + " search credit(s). "}{result.note}</p>
      {result.candidates.length ? <div className="discovery-grid">{result.candidates.map((candidate) => <article className="panel discovery-card" key={candidate.providerId}>
        <span className="eyebrow">{candidate.category} · {candidate.city}</span><h3>{candidate.companyName}</h3>{candidate.locationStatus && <p className="discovery-status">{candidate.locationStatus === "supported" ? "Location mentioned in source" : "Location needs checking"} · Decision-maker unknown</p>}<details className="discovery-evidence"><summary>Source excerpt</summary><p>{candidate.observation}</p></details>
        <div className="discovery-links"><a href={candidate.sourceUrl} target="_blank" rel="noreferrer">{candidate.locationStatus ? "Open cited source" : "Map source"} <ArrowUpRight size={13} /></a>{candidate.website && <a href={candidate.website} target="_blank" rel="noreferrer">Website <ArrowUpRight size={13} /></a>}</div>
        {candidate.website && <button type="button" className="button research-button" disabled={!tavilyConfigured || researching !== null} onClick={() => void researchCompany(candidate)}><Search size={15} /> {researching === candidate.providerId ? "Researching…" : tavilyConfigured ? "Research website" : "Tavily key needed"}</button>}
        {research[candidate.providerId] && <div className="research-observations"><strong>Website findings · review sources</strong>{research[candidate.providerId].observations.length ? research[candidate.providerId].observations.map((item) => <div key={item.sourceUrl}><a href={item.sourceUrl} target="_blank" rel="noreferrer">{item.title} <ArrowUpRight size={12} /></a><p>{item.observation}</p></div>) : <p>No relevant pages found on this domain.</p>}</div>}
        {candidate.locationStatus && !Boolean(saved[candidate.providerId]) && <label className="discovery-check"><input type="checkbox" checked={checked.includes(candidate.providerId)} onChange={event => setChecked(current => event.target.checked ? [...current, candidate.providerId] : current.filter(id => id !== candidate.providerId))} /> I checked the company and location</label>}
        {saved[candidate.providerId] ? <Link className="discovery-saved" href={"/leads/" + saved[candidate.providerId]}><Check size={15} /> Open saved lead <ArrowUpRight size={14} /></Link> : <button type="button" className="button discovery-save" disabled={(Boolean(candidate.locationStatus) && !checked.includes(candidate.providerId)) || researching===candidate.providerId || saving !== null || Boolean(saved[candidate.providerId])} onClick={() => void save(candidate)}>{saving === candidate.providerId ? "Saving…" : <><Plus size={15} /> Save for review</>}</button>}
      </article>)}</div> : <div className="empty-state"><p>No candidate company sites matched this search. Try a nearby city or a more specific business type, or add a sourced lead manually.</p><Link href="/leads" className="text-link">Add a sourced lead</Link></div>}
    </section>}
  </div>;
}
