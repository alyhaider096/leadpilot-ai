"use client";

import { FormEvent, useState } from "react";
import { AlertCircle, ArrowRight, LoaderCircle } from "lucide-react";

type Action = "failed" | "delayed" | "delivered";
type BounceResult = {
  classification: "hard" | "soft" | "blocked" | "delivered" | "unknown";
  nextAction: "suppress_address" | "pause_and_review" | "wait_for_provider" | "none";
  reason: string;
  appResendAllowed: false;
};

const examples = {
  invalid: { label: "Invalid mailbox", action: "failed" as Action, smtpCode: "550", enhancedStatus: "5.1.1" },
  full: { label: "Mailbox full", action: "failed" as Action, smtpCode: "552", enhancedStatus: "5.2.2" },
  delay: { label: "Delivery delayed", action: "delayed" as Action, smtpCode: "421", enhancedStatus: "4.3.2" },
  policy: { label: "Policy block", action: "failed" as Action, smtpCode: "554", enhancedStatus: "5.7.1" },
  delivered: { label: "Delivered notification", action: "delivered" as Action, smtpCode: "250", enhancedStatus: "2.0.0" },
  unknown: { label: "Unclear 5xx failure", action: "failed" as Action, smtpCode: "550", enhancedStatus: "" },
};
type ExampleKey = keyof typeof examples | "custom";

const actionLabels: Record<BounceResult["nextAction"], string> = {
  suppress_address: "Suppress this address after matching the event to the sent message.",
  pause_and_review: "Pause follow-ups and review the original provider event.",
  wait_for_provider: "Wait for the provider's final status. Do not resend from LeadPilot.",
  none: "No bounce action is recommended from this notification.",
};

export function BounceAnalyzer() {
  const [example, setExample] = useState<ExampleKey>("invalid");
  const [action, setAction] = useState<Action>("failed");
  const [smtpCode, setSmtpCode] = useState("550");
  const [enhancedStatus, setEnhancedStatus] = useState("5.1.1");
  const [diagnostic, setDiagnostic] = useState("");
  const [result, setResult] = useState<BounceResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function chooseExample(key: ExampleKey) {
    setExample(key);
    if (key === "custom") return;
    const chosen = examples[key];
    setAction(chosen.action);
    setSmtpCode(chosen.smtpCode);
    setEnhancedStatus(chosen.enhancedStatus);
    setDiagnostic("");
    setResult(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);
    try {
      const response = await fetch("/api/classify-bounce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          ...(smtpCode.trim() ? { smtpCode: Number(smtpCode) } : {}),
          ...(enhancedStatus.trim() ? { enhancedStatus: enhancedStatus.trim() } : {}),
          ...(diagnostic.trim() ? { diagnostic: diagnostic.trim() } : {}),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? data.message ?? "Classification failed.");
      setResult(data as BounceResult);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Classification failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="panel bounce-panel">
      <span className="eyebrow">POST-SEND STATUS PREVIEW</span>
      <h2>Understand a delivery notification</h2>
      <p>Choose a sample or enter the structured fields from a delivery report. This preview does not read your mailbox, change a contact, or resend an email.</p>
      <form className="bounce-form" onSubmit={submit}>
        <div className="field-grid">
          <label className="field field-wide">Example
            <select value={example} onChange={(event) => chooseExample(event.target.value as ExampleKey)}>
              {Object.entries(examples).map(([key, value]) => <option value={key} key={key}>{value.label}</option>)}
              <option value="custom">Custom values</option>
            </select>
          </label>
          <label className="field">DSN action
            <select value={action} onChange={(event) => { setExample("custom"); setAction(event.target.value as Action); }}>
              <option value="failed">Failed</option><option value="delayed">Delayed</option><option value="delivered">Delivered</option>
            </select>
          </label>
          <label className="field">SMTP code
            <input inputMode="numeric" pattern="[245][0-9]{2}" maxLength={3} value={smtpCode} onChange={(event) => { setExample("custom"); setSmtpCode(event.target.value); }} placeholder="550" />
          </label>
          <label className="field">Enhanced status
            <input maxLength={11} value={enhancedStatus} onChange={(event) => { setExample("custom"); setEnhancedStatus(event.target.value); }} placeholder="5.1.1" />
          </label>
          <label className="field field-wide">Diagnostic text (optional context)
            <textarea rows={2} maxLength={1000} value={diagnostic} onChange={(event) => { setExample("custom"); setDiagnostic(event.target.value); }} placeholder="Only the structured codes drive the classification." />
          </label>
        </div>
        <button className="button button-primary" type="submit" disabled={loading}>
          {loading ? <><LoaderCircle size={17} className="spin" /> Checking status</> : <>Classify notification <ArrowRight size={16} /></>}
        </button>
      </form>
      {error && <div className="form-error" role="alert"><AlertCircle size={18} /> {error}</div>}
      {result && <div className={`bounce-result bounce-${result.classification}`} role="status">
        <strong>{result.classification.toUpperCase()}</strong>
        <p>{result.reason}</p>
        <span><b>Next step</b> · {actionLabels[result.nextAction]}</span>
      </div>}
    </section>
  );
}
