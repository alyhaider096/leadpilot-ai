"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Plus, Search } from "lucide-react";
import { PageHeading } from "@/components/ui";
import { apiJson } from "@/lib/client-api";

type Evidence = {
  id: string;
  url: string;
  observation: string;
  confidence: "VERIFIED" | "HYPOTHESIS" | "UNKNOWN";
};
type Lead = {
  id: string;
  companyName: string;
  domain: string | null;
  sourceUrl: string;
  status: string;
  discoveredAt: string;
  evidence: Evidence[];
};
const initialForm = {
  companyName: "",
  website: "",
  sourceUrl: "",
  observation: "",
  confidence: "HYPOTHESIS",
};

export function LeadsWorkspace({ businessName }: { businessName: string }) {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [form, setForm] = useState(initialForm);
  const [filter, setFilter] = useState("ALL");
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      const result = await apiJson<{ leads: Lead[] }>(
        `/api/leads${filter === "ALL" ? "" : `?status=${filter}`}`,
      );
      setLeads(result.leads);
      setError("");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not load leads.",
      );
    } finally {
      setLoading(false);
    }
  }, [filter]);
  useEffect(() => {
    void load();
  }, [load]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiJson("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, website: form.website || undefined }),
      });
      setForm(initialForm);
      setNotice("Lead saved with its source evidence.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save lead.");
    } finally {
      setBusy(false);
    }
  }
  async function review(
    id: string,
    status: "APPROVED" | "REJECTED" | "DISCOVERED",
  ) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiJson(`/api/leads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      setNotice(`Lead marked ${status.toLowerCase()}.`);
      await load();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not update lead.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-shell">
      <div className="topline">
        <span className="topline-label">WORKSPACE / LEADS</span>
        <span className="topline-right">{businessName}</span>
      </div>
      <PageHeading
        eyebrow="LEAD WORKSPACE"
        title="Research with evidence."
        description="Save a real company and the fact you observed, or use the bounded public-source search. Review every candidate before outreach."
      />
      <div className="workspace-grid">
        <section className="panel workspace-panel">
          <div className="workspace-panel-head">
            <div>
              <span className="eyebrow">MANUAL RESEARCH</span>
              <h2>Add a company</h2>
            </div>
            <Plus size={21} />
          </div>
          <form onSubmit={create} className="stack-form">
            <label className="field">
              Company name
              <input
                required
                minLength={2}
                maxLength={180}
                value={form.companyName}
                onChange={(event) =>
                  setForm({ ...form, companyName: event.target.value })
                }
                placeholder="Company from a real source"
              />
            </label>
            <label className="field">
              Company website <span className="optional">optional</span>
              <input
                type="url"
                value={form.website}
                onChange={(event) =>
                  setForm({ ...form, website: event.target.value })
                }
                placeholder="https://company.com"
              />
            </label>
            <label className="field">
              Source URL
              <input
                required
                type="url"
                value={form.sourceUrl}
                onChange={(event) =>
                  setForm({ ...form, sourceUrl: event.target.value })
                }
                placeholder="https://source-of-fact.com"
              />
            </label>
            <label className="field">
              What did you observe?
              <textarea
                required
                minLength={10}
                maxLength={2000}
                rows={4}
                value={form.observation}
                onChange={(event) =>
                  setForm({ ...form, observation: event.target.value })
                }
                placeholder="Describe the specific fact on the source page."
              />
            </label>
            <label className="field">
              Evidence confidence
              <select
                value={form.confidence}
                onChange={(event) =>
                  setForm({ ...form, confidence: event.target.value })
                }
              >
                <option value="HYPOTHESIS">Needs checking</option>
                <option value="VERIFIED">I checked the source</option>
                <option value="UNKNOWN">Unknown</option>
              </select>
            </label>
            <p className="form-hint">
              A source link records where the fact came from; it does not verify
              the fact automatically.
            </p>
            <button className="button button-primary" disabled={busy}>
              Save lead
            </button>
          </form>
        </section>
        <section className="panel workspace-panel">
          <div className="workspace-panel-head">
            <div>
              <span className="eyebrow">REVIEW QUEUE</span>
              <h2>
                Saved leads <span className="count-label">{leads.length}</span>
              </h2>
            </div>
            <Search size={21} />
          </div>
          <div className="filter-row" aria-label="Filter leads">
            {["ALL", "DISCOVERED", "APPROVED", "REJECTED"].map((item) => (
              <button
                key={item}
                type="button"
                className={filter === item ? "filter-active" : ""}
                onClick={() => {
                  setLoading(true);
                  setFilter(item);
                }}
              >
                {item === "ALL" ? "All" : item.toLowerCase()}
              </button>
            ))}
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="form-success" role="status">
              {notice}
            </p>
          )}
          {loading ? (
            <p className="empty-note">Loading leads…</p>
          ) : leads.length === 0 ? (
            <div className="empty-state">
              <strong>No leads here yet</strong>
              <p>Add your first sourced company or choose another filter.</p>
              <Link href="/settings" className="text-link">
                Set up your business profile <ArrowUpRight size={16} />
              </Link>
            </div>
          ) : (
            <div className="lead-list">
              {leads.map((lead) => (
                <article className="lead-row" key={lead.id}>
                  <div className="lead-row-top">
                    <button
                      type="button"
                      className="lead-title"
                      onClick={() =>
                        setSelected(selected === lead.id ? null : lead.id)
                      }
                      aria-expanded={selected === lead.id}
                    >
                      {lead.companyName}
                    </button>
                    <span
                      className={`lead-status status-${lead.status.toLowerCase()}`}
                    >
                      {lead.status.toLowerCase()}
                    </span>
                  </div>
                  <span className="lead-meta">
                    {lead.domain || "No domain"} ·{" "}
                    {new Date(lead.discoveredAt).toLocaleDateString()}
                  </span>
                  {selected === lead.id && (
                    <div className="lead-details">
                      <p>{lead.evidence[0]?.observation}</p>
                      <span className="evidence-tag">
                        {lead.evidence[0]?.confidence.toLowerCase()}
                      </span>
                      <a
                        className="text-link"
                        href={lead.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Inspect source <ArrowUpRight size={15} />
                      </a>
                      <p><a className="text-link" href={"/leads/"+lead.id}>Open research and outreach</a></p>
                      <div className="review-actions">
                        <button
                          disabled={busy}
                          onClick={() => review(lead.id, "APPROVED")}
                        >
                          Approve
                        </button>
                        <button
                          disabled={busy}
                          onClick={() => review(lead.id, "REJECTED")}
                        >
                          Reject
                        </button>
                        <button
                          disabled={busy}
                          onClick={() => review(lead.id, "DISCOVERED")}
                        >
                          Return to review
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
