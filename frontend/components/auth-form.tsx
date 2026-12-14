"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiJson } from "@/lib/client-api";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const registering = mode === "register";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiJson(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          ...(registering ? { businessName } : {}),
        }),
      });
      router.replace("/leads");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <Link href="/" className="brand">
        <span className="brand-mark">
          <span />
        </span>
        LeadPilot<span className="brand-ai">AI</span>
      </Link>
      <section className="panel auth-card">
        <span className="eyebrow">BUSINESS WORKSPACE</span>
        <h1>{registering ? "Create your workspace" : "Welcome back"}</h1>
        <p>
          {registering
            ? "Set up a private place to save and review potential customers."
            : "Sign in to your leads and business profile."}
        </p>
        <form onSubmit={submit} className="stack-form">
          {registering && (
            <label className="field">
              Business name
              <input
                required
                minLength={2}
                maxLength={120}
                value={businessName}
                onChange={(event) => setBusinessName(event.target.value)}
                autoComplete="organization"
              />
            </label>
          )}
          <label className="field">
            Email
            <input
              required
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
            />
          </label>
          <label className="field">
            Password
            <input
              required
              type="password"
              minLength={registering ? 12 : undefined}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={registering ? "new-password" : "current-password"}
            />
          </label>
          {registering && (
            <span className="form-hint">Use at least 12 characters.</span>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="button button-primary" disabled={busy}>
            {busy ? "Please wait…" : registering ? "Create account" : "Sign in"}
          </button>
        </form>
        <p className="auth-switch">
          {registering ? "Already have an account?" : "New to LeadPilot?"}{" "}
          <Link href={registering ? "/login" : "/register"}>
            {registering ? "Sign in" : "Create a workspace"}
          </Link>
        </p>
      </section>
    </div>
  );
}
