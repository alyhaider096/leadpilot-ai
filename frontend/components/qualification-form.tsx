"use client";

import { FormEvent, useState } from "react";
import { AlertCircle, CheckCircle2, LoaderCircle } from "lucide-react";

type FormValues = {
  targetIndustry: string;
  targetGeography: string;
  employeeMin: string;
  employeeMax: string;
  targetTitle: string;
  companyName: string;
  industry: string;
  geography: string;
  employeeCount: string;
  decisionMakerTitle: string;
  sourceUrl: string;
  observation: string;
  confidence: "VERIFIED" | "HYPOTHESIS" | "UNKNOWN";
};

type QualificationResult = {
  companyName: string;
  score: number;
  decision: "shortlist" | "review" | "reject";
  signals: Record<string, boolean | null>;
  missingFacts: string[];
  inputMatch: number;
  breakdown: { key: string; weight: number; earned: number; sources: string[] }[];
  evidencePoints: number;
  evidenceCoverage: { verified: number; total: number };
  explanation: { summary: string; fitReasons: string[]; risks: string[] };
  model: { provider: string; name: string; used: boolean };
  sources: { sourceUrl: string; confidence: string }[];
};

const initialValues: FormValues = {
  targetIndustry: "",
  targetGeography: "",
  employeeMin: "",
  employeeMax: "",
  targetTitle: "",
  companyName: "",
  industry: "",
  geography: "",
  employeeCount: "",
  decisionMakerTitle: "",
  sourceUrl: "",
  observation: "",
  confidence: "HYPOTHESIS",
};

export function QualificationForm() {
  const [values, setValues] = useState(initialValues);
  const [result, setResult] = useState<QualificationResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function setField<K extends keyof FormValues>(field: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);
    const body = {
      idealCustomer: {
        targetIndustries: [values.targetIndustry.trim()],
        targetGeographies: [values.targetGeography.trim()],
        ...(values.employeeMin ? { employeeMin: Number(values.employeeMin) } : {}),
        ...(values.employeeMax ? { employeeMax: Number(values.employeeMax) } : {}),
        decisionMakerTitles: values.targetTitle.trim() ? [values.targetTitle.trim()] : [],
      },
      candidate: {
        companyName: values.companyName.trim(),
        industry: values.industry.trim() || undefined,
        geography: values.geography.trim() || undefined,
        ...(values.employeeCount ? { employeeCount: Number(values.employeeCount) } : {}),
        decisionMakerTitle: values.decisionMakerTitle.trim() || undefined,
        evidence: [{
          sourceUrl: values.sourceUrl.trim(),
          observation: values.observation.trim(),
          confidence: values.confidence,
        }],
      },
    };
    try {
      const response = await fetch("/api/qualify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? data.message ?? "Qualification failed.");
      setResult(data as QualificationResult);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Qualification failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="qualify-layout">
      <form className="qualify-form" onSubmit={submit}>
        <section className="panel qualify-section">
          <span className="eyebrow">YOUR TARGET</span>
          <h2>Ideal customer</h2>
          <div className="field-grid">
            <label className="field">Industry <input required value={values.targetIndustry} onChange={(event) => setField("targetIndustry", event.target.value)} placeholder="e.g. Accounting" /></label>
            <label className="field">Country or region <input required value={values.targetGeography} onChange={(event) => setField("targetGeography", event.target.value)} placeholder="e.g. United Kingdom" /></label>
            <label className="field">Minimum employees <input type="number" min="0" value={values.employeeMin} onChange={(event) => setField("employeeMin", event.target.value)} placeholder="Optional" /></label>
            <label className="field">Maximum employees <input type="number" min="1" value={values.employeeMax} onChange={(event) => setField("employeeMax", event.target.value)} placeholder="Optional" /></label>
            <label className="field field-wide">Buyer title <input value={values.targetTitle} onChange={(event) => setField("targetTitle", event.target.value)} placeholder="e.g. Founder" /></label>
          </div>
        </section>
        <section className="panel qualify-section">
          <span className="eyebrow">CANDIDATE</span>
          <h2>Company facts</h2>
          <div className="field-grid">
            <label className="field">Company name <input required value={values.companyName} onChange={(event) => setField("companyName", event.target.value)} /></label>
            <label className="field">Industry <input value={values.industry} onChange={(event) => setField("industry", event.target.value)} /></label>
            <label className="field">Country or region <input value={values.geography} onChange={(event) => setField("geography", event.target.value)} /></label>
            <label className="field">Employees <input type="number" min="0" value={values.employeeCount} onChange={(event) => setField("employeeCount", event.target.value)} /></label>
            <label className="field field-wide">Decision maker title <input value={values.decisionMakerTitle} onChange={(event) => setField("decisionMakerTitle", event.target.value)} /></label>
            <label className="field field-wide">Source URL <input type="url" required value={values.sourceUrl} onChange={(event) => setField("sourceUrl", event.target.value)} placeholder="https://company.com/about" /></label>
            <label className="field field-wide">What the source says <textarea required rows={3} value={values.observation} onChange={(event) => setField("observation", event.target.value)} placeholder="Write the specific fact you found at this URL." /></label>
            <label className="field field-wide">Evidence confidence <select value={values.confidence} onChange={(event) => setField("confidence", event.target.value as FormValues["confidence"])}><option value="HYPOTHESIS">Hypothesis — needs confirmation</option><option value="VERIFIED">Verified — I checked the source</option><option value="UNKNOWN">Unknown</option></select></label>
          </div>
          <p className="result-note">The app does not open or check the source URL. Select Verified only after checking the page yourself.</p>
        </section>
        <button className="button button-primary" disabled={loading} type="submit">{loading ? <><LoaderCircle className="spin" size={17} /> Checking fit</> : "Score this company"}</button>
        {error && <div className="form-error" role="alert"><AlertCircle size={18} /> {error}</div>}
      </form>

      <aside className="qualify-results">
        {result ? <div className="panel result-panel" aria-live="polite">
          <span className="eyebrow">REVIEW PRIORITY</span>
          <div className="score-line"><strong>{result.score}<small>/100</small></strong><span className={`decision-pill decision-${result.decision}`}>{result.decision}</span></div>
          <h2>{result.companyName}</h2>
          <p className="result-note">Entered criteria match · {result.inputMatch}%<br />Reviewed sources · {result.evidenceCoverage.verified} of {result.evidenceCoverage.total}</p>
          {result.evidenceCoverage.verified === 0 && <p className="result-note">Only reviewed source evidence earns points. Buying need is assessed separately.</p>}
          <p>{result.explanation.summary}</p>
          <div className="result-divider" />
          <h3>Evidence and points</h3>
          <ul>{result.breakdown.map(item => <li key={item.key}>{item.key} · {item.earned}/{item.weight} {item.sources.map((source, index) => <a key={source} href={source} target="_blank" rel="noreferrer">Source {index + 1} </a>)}</li>)}<li>Verified industry and location · {result.evidencePoints}/10</li></ul>
          <h3>Entered criteria</h3>
          <div className="signal-list">{Object.entries(result.signals).map(([name, value]) => <div key={name}><span>{name.replace(/([A-Z])/g, " $1")}</span><strong>{name === "verifiedEvidence" ? (value ? "Source reviewed" : "No source reviewed") : value === null ? "Not provided" : value ? "Match" : "No match"}</strong></div>)}</div>
          {result.missingFacts.length > 0 && <p className="result-note">Needs more evidence: {result.missingFacts.join(", ")}.</p>}
          {result.explanation.risks.length > 0 && <p className="result-note">Model notes: {result.explanation.risks.join("; ")}</p>}
          <div className="result-divider" />
          <div className="model-used"><CheckCircle2 size={17} /> {result.model.used ? `Explained by local ${result.model.name}` : "Rules score available; local explanation unavailable"}</div>
          <a href={result.sources[0]?.sourceUrl} target="_blank" rel="noreferrer" className="source-link">Open supplied source</a>
        </div> : <div className="panel result-empty"><span className="eyebrow">RESULT PREVIEW</span><h2>Your score will appear here.</h2><p>The score is calculated from matching criteria and evidence. The model explains the outcome but cannot change the score.</p></div>}
      </aside>
    </div>
  );
}
