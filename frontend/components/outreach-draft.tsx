"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { apiJson } from "@/lib/client-api";

type Draft = { recipient: null; subject: string; body: string; model: { name: string | null; used: boolean }; sources: { url: string | null; role: string }[]; reviewNote: string; sendAvailable: false };

export function OutreachDraft({ leadId, status }: { leadId: string; status: string }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function generate() {
    setBusy(true); setError("");
    try { setDraft(await apiJson<Draft>(`/api/outreach/leads/${leadId}/draft`, { method: "POST" })); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not prepare draft."); }
    finally { setBusy(false); }
  }
  return <section className="panel lead-detail-panel outreach-panel"><span className="eyebrow">OUTREACH AGENT</span><h2>Prepare the first conversation.</h2><p>A draft uses your saved business profile and an approved lead. It never chooses an email address or sends a message.</p>{status === "APPROVED" ? <button type="button" className="button button-primary" disabled={busy} onClick={() => void generate()}><Sparkles size={16} /> {busy ? "Preparing draft…" : draft ? "Regenerate draft" : "Prepare email draft"}</button> : <p className="pipeline-empty">Approve this company in the lead review queue to unlock a draft.</p>}{error && <p className="form-error" role="alert">{error}</p>}{draft && <div className="draft-preview"><div><span>TO</span><strong>Choose and verify a recipient later</strong></div><div><span>SUBJECT</span><strong>{draft.subject}</strong></div><div className="draft-body"><span>MESSAGE</span><pre>{draft.body}</pre></div><p>{draft.reviewNote}</p><small>Focus chosen by {draft.model.used ? draft.model.name : "the safe fallback"}. This preview is not saved or sent.</small><details><summary>Sources considered</summary>{draft.sources.filter((source) => source.url).map((source, index) => <a key={`${source.url}-${index}`} href={source.url!} target="_blank" rel="noreferrer">{source.role}</a>)}</details></div>}</section>;
}
