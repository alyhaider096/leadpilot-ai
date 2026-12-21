"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiJson } from "@/lib/client-api";

type Summary = { modelUsed: boolean; lines: {label: string; text: string; links?: string[]}[] };
export function LeadReviewSummary({ id, reviewState, summary }: { id: string; reviewState: string | null; summary: Summary | null }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = reviewState === "PENDING" || reviewState === "RUNNING";

  useEffect(() => {
    if (!pending) return;
    const timer = window.setInterval(() => router.refresh(), 6000);
    return () => window.clearInterval(timer);
  }, [pending, router]);

  async function queue() {
    setBusy(true);
    setError("");
    try {
      await apiJson("/api/flow/" + id, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "review_saved" }) });
      router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not queue the review."); }
    finally { setBusy(false); }
  }

  return <section aria-label="Automatic qualification summary" aria-busy={pending || busy} className="lead-auto-review">
    {pending && <p role="status">Research and fit review {reviewState === "PENDING" ? "queued" : "running"}.</p>}
    {summary && <dl className="lead-summary-lines">{summary.lines.map(line => <div key={line.label}>
      <dt>{line.label}</dt><dd>{line.text}{line.links?.map((link, index) => <a key={link} href={link} target="_blank" rel="noreferrer"> Source {index + 1}</a>)}</dd>
    </div>)}</dl>}
    {summary && <small>{summary.modelUsed ? "Ollama selected the report excerpts. Qualification uses evidence rules." : "Saved sources and evidence rules."}</small>}
    {(!reviewState || reviewState === "FAILED") && <button type="button" className="button" disabled={busy} onClick={() => void queue()}>Review from saved sources</button>}
    {error && <p role="alert" className="form-error">{error}</p>}
  </section>;
}

export function VerifyLeadSource({ leadId, evidenceId }: { leadId: string; evidenceId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function verify() {
    setBusy(true); setMessage("");
    try {
      await apiJson("/api/flow/" + leadId, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "verify_source", evidenceId }) });
      router.refresh();
    } catch (cause) { setMessage(cause instanceof Error ? cause.message : "Could not mark the source reviewed."); }
    finally { setBusy(false); }
  }
  return <><button type="button" className="button" disabled={busy} onClick={() => void verify()}>I checked this source</button>
    {message && <p role="alert">{message}</p>}</>;
}
