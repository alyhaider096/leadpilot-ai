"use client";

import { FormEvent, useEffect, useState } from "react";
import { KeyRound, Server, ShieldCheck } from "lucide-react";
import { PageHeading } from "@/components/ui";
import { apiJson } from "@/lib/client-api";
import { agenryxPreset } from "@/lib/agenryx-preset";
import { MailboxSettings } from "@/components/mailbox-settings";

type Profile = {
  companyName: string;
  description: string;
  website: string | null;
  targetGeographies: string[];
  targetIndustries: string[];
  employeeMin: number | null;
  employeeMax: number | null;
  decisionMakerTitles: string[];
  exclusionNotes: string | null;
};
type Form = {
  companyName: string;
  description: string;
  website: string;
  geographies: string;
  industries: string;
  employeeMin: string;
  employeeMax: string;
  titles: string;
  exclusionNotes: string;
};
const empty: Form = {
  companyName: "",
  description: "",
  website: "",
  geographies: "",
  industries: "",
  employeeMin: "",
  employeeMax: "",
  titles: "",
  exclusionNotes: "",
};
const lines = (value: string) =>
  value
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean);

export function BusinessSettings({
  email,
  businessName,
}: {
  email: string;
  businessName: string;
}) {
  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    apiJson<{ profile: Profile | null }>("/api/business-profile")
      .then(({ profile }) => {
        if (profile)
          setForm({
            companyName: profile.companyName,
            description: profile.description,
            website: profile.website ?? "",
            geographies: profile.targetGeographies.join(", "),
            industries: profile.targetIndustries.join(", "),
            employeeMin: profile.employeeMin?.toString() ?? "",
            employeeMax: profile.employeeMax?.toString() ?? "",
            titles: profile.decisionMakerTitles.join(", "),
            exclusionNotes: profile.exclusionNotes ?? "",
          });
        else setForm({ ...empty, companyName: businessName });
      })
      .catch((cause) =>
        setError(
          cause instanceof Error ? cause.message : "Could not load profile.",
        ),
      )
      .finally(() => setLoading(false));
  }, [businessName]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiJson("/api/business-profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: form.companyName,
          description: form.description,
          website: form.website || null,
          targetGeographies: lines(form.geographies),
          targetIndustries: lines(form.industries),
          employeeMin: form.employeeMin ? Number(form.employeeMin) : null,
          employeeMax: form.employeeMax ? Number(form.employeeMax) : null,
          decisionMakerTitles: lines(form.titles),
          exclusionNotes: form.exclusionNotes || null,
        }),
      });
      setNotice("Business profile saved.");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not save profile.",
      );
    } finally {
      setBusy(false);
    }
  }
  const field = (name: keyof Form, label: string, placeholder = "") => (
    <label className="field" key={name}>
      {label}
      <input
        value={form[name]}
        onChange={(event) => setForm({ ...form, [name]: event.target.value })}
        placeholder={placeholder}
      />{" "}
    </label>
  );

  return (
    <div className="page-shell">
      <div className="topline">
        <span className="topline-label">WORKSPACE / SETTINGS</span>
        <span className="topline-right">{email}</span>
      </div>
      <PageHeading
        eyebrow="BUSINESS PROFILE"
        title="Define your ideal customer."
        description="These details will guide the discovery agent when a lead source is connected. You can edit them now and save them to your private workspace."
      />
      <div className="workspace-grid">
        <section className="panel workspace-panel">
          <div className="workspace-panel-head">
            <div>
              <span className="eyebrow">YOUR BUSINESS</span>
              <h2>Target profile</h2>
            </div>
            <ShieldCheck size={21} />
          </div>
          {loading ? (
            <p className="empty-note">Loading profile…</p>
          ) : (
            <form className="stack-form" onSubmit={save}>
              {businessName.toLowerCase().includes("agenryx") && <div className="preset-panel"><strong>Agenryx Lab website brief</strong><p>Load a sourced starting profile based on the public site. Review every field before saving.</p><button type="button" className="button" onClick={() => setForm({ ...agenryxPreset })}>Use Agenryx website brief</button><a href="https://www.agenryxlab.com/" target="_blank" rel="noreferrer">Open source website</a></div>}
              <label className="field">
                Business name
                <input
                  required
                  minLength={2}
                  maxLength={120}
                  value={form.companyName}
                  onChange={(event) =>
                    setForm({ ...form, companyName: event.target.value })
                  }
                />
              </label>
              <label className="field">
                What do you sell?
                <textarea
                  required
                  minLength={10}
                  maxLength={2000}
                  rows={4}
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                />
              </label>
              <label className="field">
                Website <span className="optional">optional</span>
                <input
                  type="url"
                  value={form.website}
                  onChange={(event) =>
                    setForm({ ...form, website: event.target.value })
                  }
                  placeholder="https://your-business.com"
                />
              </label>
              {field("geographies", "Target locations", "Dubai, Manchester")}
              {field(
                "industries",
                "Target industries",
                "Dental clinics, Accountancy",
              )}
              <div className="two-fields">
                <label className="field">
                  Minimum employees
                  <input
                    type="number"
                    min="1"
                    value={form.employeeMin}
                    onChange={(event) =>
                      setForm({ ...form, employeeMin: event.target.value })
                    }
                  />
                </label>
                <label className="field">
                  Maximum employees
                  <input
                    type="number"
                    min="1"
                    value={form.employeeMax}
                    onChange={(event) =>
                      setForm({ ...form, employeeMax: event.target.value })
                    }
                  />
                </label>
              </div>
              {field(
                "titles",
                "Decision maker roles",
                "Owner, Operations manager",
              )}
              <label className="field">
                Exclusions <span className="optional">optional</span>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={form.exclusionNotes}
                  onChange={(event) =>
                    setForm({ ...form, exclusionNotes: event.target.value })
                  }
                />
              </label>
              <p className="form-hint">
                Separate locations, industries, and roles with commas. Missing
                values remain unknown during research.
              </p>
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
              <button className="button button-primary" disabled={busy}>
                {busy ? "Saving…" : "Save business profile"}
              </button>
            </form>
          )}
        </section>
        <section className="workspace-aside">
          <MailboxSettings />
          <div className="panel setting-card">
            <div className="setting-icon">
              <Server size={24} />
            </div>
            <span className="eyebrow">CURRENT DEFAULT</span>
            <h2>Local model</h2>
            <p>
              Ollama Qwen3 4B Instruct powers the optional local qualification
              explanation. Profile and lead storage work without Ollama.
            </p>
            <span className="setting-state">Configured in backend</span>
          </div>
          <div className="panel setting-card">
            <div className="setting-icon">
              <KeyRound size={24} />
            </div>
            <span className="eyebrow">PLANNED</span>
            <h2>Cloud model key</h2>
            <p>
              OpenAI and Claude connections will be added in a later module with
              server-side encrypted key storage.
            </p>
            <span className="setting-state">Not connected</span>
          </div>
        </section>
      </div>
    </div>
  );
}
