"use client";

import { FormEvent, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
  MailCheck,
  Server,
  ShieldCheck,
} from "lucide-react";

type ValidationResult = {
  email: string;
  valid: boolean;
  checks: { syntax: boolean; mx: boolean | null };
  reason?: string;
};

export function EmailValidator() {
  const [email, setEmail] = useState("");
  const [result, setResult] = useState<ValidationResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResult(null);
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/validate-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Validation failed.");
      setResult(data as ValidationResult);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Validation failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="validator-layout">
      <section className="panel validator-panel">
        <div className="validator-icon">
          <MailCheck size={25} />
        </div>
        <h2>Validate an email</h2>
        <p>Check the address format and its domain’s mail records.</p>
        <form onSubmit={handleSubmit} className="validator-form">
          <label htmlFor="email">Email address</label>
          <div className="input-with-icon">
            <MailCheck size={18} />
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@company.com"
              autoComplete="email"
              required
              maxLength={320}
            />
          </div>
          <button
            className="button button-primary"
            disabled={loading}
            type="submit"
          >
            {loading ? (
              <>
                <LoaderCircle size={17} className="spin" /> Checking
              </>
            ) : (
              "Check address"
            )}
          </button>
        </form>
        {error && (
          <div className="form-error" role="alert">
            <AlertCircle size={18} /> {error}
          </div>
        )}
        {result && (
          <div
            className={`validation-result ${result.valid ? "result-valid" : "result-invalid"}`}
            role="status"
          >
            <div className="result-heading">
              {result.valid ? (
                <CheckCircle2 size={22} />
              ) : (
                <AlertCircle size={22} />
              )}
              <div>
                <strong>
                  {result.valid
                    ? "Address format and domain MX passed"
                    : "Address or domain check incomplete"}
                </strong>
                <span>{result.email}</span>
              </div>
            </div>
            <div className="result-checks">
              <div>
                <span>Address syntax</span>
                <strong>{result.checks.syntax ? "Passed" : "Failed"}</strong>
              </div>
              <div>
                <span>Mail exchange records</span>
                <strong>
                  {result.checks.mx === null
                    ? "Not checked"
                    : result.checks.mx
                      ? "Found"
                      : "Unavailable"}
                </strong>
              </div>
            </div>
            <p>Mailbox existence and message delivery are unverified.</p>
          </div>
        )}
      </section>
      <aside className="validator-side">
        <div className="side-callout">
          <ShieldCheck size={23} />
          <h3>What this checks</h3>
          <p>
            Syntax is checked first. For well-formed addresses, the backend
            looks up the recipient domain’s MX records.
          </p>
        </div>
        <div className="side-callout">
          <Server size={23} />
          <h3>What this cannot prove</h3>
          <p>
            MX records show that a domain is configured for mail. They do not
            prove a particular mailbox exists or that a message will be
            delivered.
          </p>
        </div>
      </aside>
    </div>
  );
}
