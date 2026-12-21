"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Compass, Globe2, Loader2, Plus, Search } from "lucide-react";
import { apiJson } from "@/lib/client-api";

type Candidate = { providerId: string; companyName: string; website: string | null; sourceUrl: string; observation: string; city: string; category: string; fitSignal?: string; needSourceUrl?: string; locationStatus?: "supported" | "review"; address?: string | null; phone?: string | null; fitScore?: number; leadId?: string; websiteResearch?: Research };
type Result = { targetIndustry?: string; targetGeography?: string; credits?: number | null; market?: {city:string;region:string;country:string}; provider: string; candidates: Candidate[]; searchedAt: string; note: string };
type Research = { provider: string; observations: { sourceUrl: string; title: string; observation: string; confidence: string }[]; credits: number | null; note: string };

const webMarkets = {
  "United Kingdom": ["London", "Manchester", "Birmingham", "Leeds", "Liverpool", "Bristol", "Sheffield", "Newcastle", "Nottingham", "Leicester", "Oxford", "Cambridge", "Glasgow", "Edinburgh", "Cardiff", "Belfast"],
  "United States": ["Austin", "Dallas", "Houston", "New York", "Los Angeles", "Chicago", "San Francisco", "San Diego", "Seattle", "Boston", "Denver", "Miami", "Atlanta", "Phoenix", "Philadelphia", "Detroit", "Portland", "Charlotte"],
  Pakistan: ["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar", "Quetta", "Sialkot", "Gujranwala", "Hyderabad", "Bahawalpur", "Sargodha", "Sukkur"],
  India: ["Mumbai", "Delhi", "Bengaluru", "Hyderabad", "Pune", "Chennai", "Kolkata", "Ahmedabad", "Jaipur", "Surat", "Indore", "Lucknow", "Kochi", "Chandigarh", "Nagpur", "Noida", "Gurugram"],
} as const;

const sourceHelp = {
  map: "Find public business listings by type and city.",
  combined: "Find businesses on the map and research one published website with Tavily.",
  web: "Search company websites using your criteria.",
  apollo: "Look up decision-makers for a company already in your CRM.",
};

const businessTypes = [
  "Hospitals", "Dental clinics", "Medical clinics", "Physiotherapy clinics", "Care homes",
  "Cleaning companies", "Property management companies", "Real estate agencies", "Construction companies",
  "Web design agencies", "Marketing agencies", "Accounting firms", "Law firms", "Recruitment agencies",
  "Logistics companies", "Manufacturers", "Hotels", "Restaurants", "Gyms", "Beauty salons",
  "Retail stores", "E-commerce businesses", "Training providers", "Private schools",
];

export function DiscoveryWorkspace() {
  const [mode, setMode] = useState<keyof typeof sourceHelp>("map");
  const [profile, setProfile] = useState<{targetIndustries:string[];targetGeographies:string[];employeeMin?:number|null;employeeMax?:number|null} | null>(null);
  const [brief, setBrief] = useState("");
  const [industry, setIndustry] = useState("");
  const [targetCity, setTargetCity] = useState("");
  const [region, setRegion] = useState("");
  const [market, setMarket] = useState<keyof typeof webMarkets | "" | "other">("");
  const [customCountry, setCustomCountry] = useState("");
  const country = market === "other" ? customCountry : market;
  const suggestedCities = market && market !== "other" ? webMarkets[market] : (profile?.targetGeographies ?? []);

  const [checked, setChecked] = useState<string[]>([]);
  const [autoReview, setAutoReview] = useState(false);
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
    event.preventDefault();
    if (mode === "apollo") return;
    setBusy(true); setError(""); setNotice(""); setResult(null); setSaved({}); setResearch({}); setChecked([]);
    try {
      const web = mode === "web";
      const found = await apiJson<Result>(web ? "/api/discovery/tavily" : "/api/discovery/local", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ industry: industry.trim(), city: targetCity.trim(), region: region.trim(), country: country.trim(), ...(web ? { brief: brief.trim() || undefined } : { researchListing: mode === "combined", autoReview: mode === "combined" && autoReview, brief: brief.trim() || undefined }) }),
      });
      setResult({ ...found, targetIndustry: industry.trim(), targetGeography: targetCity.trim() });
    }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Search failed."); }
    finally { setBusy(false); }
  }
  async function researchCompany(candidate: Candidate) {
    if (!candidate.website) return;
    setResearching(candidate.providerId); setError("");
    try {
      const data = await apiJson<Research>("/api/discovery/research", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ companyName: candidate.companyName, targetIndustry: result?.targetIndustry, targetGeography: result?.targetGeography, website: candidate.website }) });
      setResearch((current) => ({ ...current, [candidate.providerId]: data }));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Website research failed."); }
    finally { setResearching(null); }
  }
  async function save(candidate: Candidate) {
    setSaving(candidate.providerId); setError(""); setNotice("");
    try {
      const { lead } = await apiJson<{ lead: { id: string } }>("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ companyName: candidate.companyName, website: candidate.website ?? undefined, sourceUrl: candidate.sourceUrl, observation: result?.market ? "Search target: " + candidate.category + " · " + (result?.market ? [result.market.city, result.market.region || result.market.city, result.market.country].join(", ") : candidate.city) + ". Reviewer confirmed company and location. Source excerpt: " + candidate.observation : candidate.observation, confidence: "HYPOTHESIS", excerpts: (research[candidate.providerId] ?? candidate.websiteResearch)?.observations }) });
      setSaved((items) => ({ ...items, [candidate.providerId]: lead.id })); setNotice(`${candidate.companyName} saved. Research and fit review are queued.`);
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
        <label className="field discovery-source">
          Source
          <select aria-describedby="discovery-source-help" value={mode} onChange={event => {
            setMode(event.target.value as typeof mode); setResult(null); setError(""); setNotice(""); setAutoReview(false);
          }}>
            <option value="map">OpenStreetMap</option>
            <option value="combined">Map + Tavily</option>
            <option value="web">Tavily web search</option>
            <option value="apollo">Apollo contacts</option>
          </select>
          <small id="discovery-source-help">{sourceHelp[mode]}</small>
        </label>
      </div>
      {mode === "apollo" ? (
        <div className="discovery-waiting">
          <span className="discovery-icon"><Search size={20} /></span>
          <div>
            <h2>Find a decision-maker</h2>
            <p>Open a qualified or approved company and choose “Find up to 5 matches.” Apollo searches by company domain and your target buyer roles.</p>
            <Link href="/pipeline" className="text-link">Open the pipeline <ArrowUpRight size={15} /></Link>
            <p><Link href="/settings" className="text-link">Manage Apollo key in Settings</Link></p>
          </div>
        </div>
      ) : <>
      <div className="discovery-offers"><span>Search ideas</span>{profile && <button type="button" className="button" onClick={() => { setIndustry(profile.targetIndustries[0] ?? ""); setTargetCity(profile.targetGeographies[0] ?? ""); setRegion(""); setMarket(""); }}>Use target profile</button>}{["Hospitals", "Dental clinics", "Doctors", "Gyms", "Cleaning companies", "Real estate agencies"].map(idea => <button type="button" className="button" key={idea} onClick={() => setIndustry(idea)}>{idea}</button>)}</div>
      <div className="discovery-inputs">
        <label className="field">Business type<input required minLength={2} maxLength={100} value={industry} onChange={event => setIndustry(event.target.value)} list="discovery-industries" placeholder="Dental clinics" /></label>
        <datalist id="discovery-industries">{[...new Set([...(profile?.targetIndustries ?? []), ...businessTypes])].map(value => <option key={value} value={value}/>)}</datalist>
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
        {market === "other" && <label className="field">{mode === "web" ? "Country name" : "Two-letter country code"}<input required minLength={2} maxLength={80} value={customCountry} onChange={event => setCustomCountry(event.target.value)} /></label>}
        <label className="field">City or area<input required minLength={2} maxLength={80} value={targetCity} onChange={event => setTargetCity(event.target.value)} list="discovery-markets" placeholder="Enter a city or area" /></label>
        <datalist id="discovery-markets">{suggestedCities.map(value => <option key={value} value={value}/>)}</datalist>
        <label className="field">Region or state<input required={mode === "web"} minLength={2} maxLength={80} value={region} onChange={event => setRegion(event.target.value)} placeholder="Greater Manchester" /></label>
      </div>
      {profile && (profile.employeeMin != null || profile.employeeMax != null) && <p className="discovery-note">Target headcount {profile.employeeMin ?? "Any"} to {profile.employeeMax ?? "Any"}. Confirm actual company size during lead review.</p>}
      <label className="field discovery-brief">
        Describe the leads you want
        <textarea rows={4} maxLength={450} value={brief} onChange={event => setBrief(event.target.value)}
          placeholder="Example: Independent cleaning firms that serve offices and have a quote request form. We can offer automated follow-up and job scheduling." />
        <small>{mode === "map" ? "For website leads, businesses with no website listed appear first. Check the listing before contacting them." : mode === "combined" ? "The map finds businesses in your city. Tavily checks one business website against the brief." : "These details guide Tavily search."}</small>
      </label>
      {mode === "combined" && tavilyConfigured && <label className="discovery-check"><input type="checkbox" checked={autoReview} onChange={event => setAutoReview(event.target.checked)} /> Automatically save a corroborated match to CRM review when it clears 60/100.</label>}
      <div className="discovery-form-foot">
        <p className="discovery-note">{mode !== "web" ? <><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a> · {mode === "combined" ? (tavilyConfigured ? "At most one Tavily search per run" : "Connect Tavily to use this source") : "Free Overpass search"}</> : tavilyConfigured ? <><span className="discovery-online" /> Tavily connected <span className="discovery-note-divider">·</span> Up to 12 web results per search · 2 searches per hour</> : "Tavily requires a server API key."}</p>
        <button className="button button-primary" disabled={busy || (mode !== "map" && !tavilyConfigured)}>{busy ? <><Loader2 className="spin" size={16} /> Searching…</> : <><Search size={16} /> Find companies</>}</button>
      </div>
      </>}
      </fieldset>
    </form>
    {error && <p role="alert" className="form-error">{error}</p>}{notice && <p role="status" className="form-success">{notice} <Link href="/leads">Review leads</Link></p>}
    {mode !== "apollo" && !result && !error && <section className="discovery-waiting" aria-live="polite" aria-busy={busy}>
      <span className="discovery-icon">{busy ? <Loader2 className="spin" size={21} /> : <Compass size={21} />}</span>
      <div><h2>{busy ? "Searching for companies" : "Search results"}</h2><p>{busy ? "Checking public sources for matching businesses." : "Run a search to review company websites, location evidence, and contact status."}</p></div>
    </section>}
    {result && <section className="discovery-results"><div className="crm-panel-head"><div><span className="eyebrow">SOURCE RESULTS</span><h2>{result.candidates.length} candidates</h2></div><small>{new Date(result.searchedAt).toLocaleString()}</small></div><p>{result.provider} · {result.credits != null && result.credits + " search credit(s). "}{result.note}</p>
      {result.candidates.length ? <div className="discovery-grid">{result.candidates.map((candidate) => {
        const researchResult = research[candidate.providerId] ?? candidate.websiteResearch;
        const savedId = saved[candidate.providerId] ?? candidate.leadId;
        return <article className="panel discovery-card" key={candidate.providerId}>
        <span className="eyebrow">{candidate.category} · {candidate.city}</span><h3>{candidate.companyName}</h3>{candidate.fitScore != null && <p className="discovery-status">Source match · {candidate.fitScore}/100 <span title="Category, map area, company website identity and published contact details.">ⓘ</span></p>}{candidate.address && <p className="discovery-status">{candidate.address}</p>}{candidate.phone && <p className="discovery-status">Listed phone · {candidate.phone}</p>}{candidate.locationStatus && <p className="discovery-status">{candidate.locationStatus === "supported" ? "Location mentioned in source" : "Location needs checking"} · Decision-maker unknown</p>}{!candidate.website && <p className="discovery-status">No website listed in this source. Verify before treating it as a sales opportunity.</p>}{candidate.fitSignal && <p className="discovery-status"><strong>Buying need</strong> · {candidate.fitSignal} {candidate.needSourceUrl && <a href={candidate.needSourceUrl} target="_blank" rel="noreferrer">Cited page</a>}</p>}<details className="discovery-evidence"><summary>Source excerpt</summary><p>{candidate.observation}</p></details>
        <div className="discovery-links"><a href={candidate.sourceUrl} target="_blank" rel="noreferrer">{candidate.locationStatus ? "Open cited source" : "Map source"} <ArrowUpRight size={13} /></a>{candidate.website && <a href={candidate.website} target="_blank" rel="noreferrer">Website <ArrowUpRight size={13} /></a>}</div>
        {candidate.website && <button type="button" className="button research-button" disabled={!tavilyConfigured || researching !== null} onClick={() => void researchCompany(candidate)}><Search size={15} /> {researching === candidate.providerId ? "Researching…" : tavilyConfigured ? "Research website" : "Tavily key needed"}</button>}
        {researchResult && <div className="research-observations"><strong>Website findings · review sources</strong>{researchResult.observations.length ? researchResult.observations.map((item) => <div key={item.sourceUrl}><a href={item.sourceUrl} target="_blank" rel="noreferrer">{item.title} <ArrowUpRight size={12} /></a><p>{item.observation}</p></div>) : <p>No relevant pages found on this domain.</p>}</div>}
        {!savedId && <label className="discovery-check"><input type="checkbox" checked={checked.includes(candidate.providerId)} onChange={event => setChecked(current => event.target.checked ? [...current, candidate.providerId] : current.filter(id => id !== candidate.providerId))} /> I checked the company and location</label>}
        {savedId ? <Link className="discovery-saved" href={"/leads/" + savedId}><Check size={15} /> Open saved lead <ArrowUpRight size={14} /></Link> : <button type="button" className="button discovery-save" disabled={!checked.includes(candidate.providerId) || researching===candidate.providerId || saving !== null} onClick={() => void save(candidate)}>{saving === candidate.providerId ? "Saving…" : <><Plus size={15} /> Save for review</>}</button>}
      </article>})}</div> : <div className="empty-state"><p>No named businesses matched this source and search area. Try a nearby city or a more specific business type, or add a sourced lead manually.</p><Link href="/leads" className="text-link">Add a sourced lead</Link></div>}
    </section>}
  </div>;
}
