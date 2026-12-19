"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiJson } from "@/lib/client-api";
import { ArrowRight, CheckCircle2, CircleDot, Compass, MailCheck, Sparkles } from "lucide-react";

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
      router.replace("/overview");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-experience">
      <div className="auth-scene" aria-label="LeadPilot workflow illustration">
        <video className="auth-video" autoPlay muted loop playsInline aria-hidden="true" poster="/lead-flow-poster.svg"><source src="/lead-flow.mp4" type="video/mp4" /></video>
        <div className="auth-scene-orbit orbit-a" /><div className="auth-scene-orbit orbit-b" />
        <div className="auth-scene-head"><span><CircleDot size={18} /> LeadPilot AI</span><small>YOUR BUSINESS DEVELOPMENT WORKSPACE</small></div>
        <div className="auth-scene-copy"><span><Sparkles size={14} /> FROM SIGNAL TO CONVERSATION</span><h2>Make every lead<br />worth a closer look.</h2><p>Research the right companies. See the evidence. Know your next move.</p></div>
        <div className="auth-glass-preview" aria-hidden="true"><div className="auth-glass-top"><span><CircleDot size={12} /> LEADPILOT / RESEARCH</span><span>WORKSPACE PREVIEW</span></div><div className="auth-glass-content"><div><small>NEW COMPANY</small><strong>Review with context</strong><p>Source evidence stays beside every decision.</p></div><div className="auth-glass-status"><span>Source captured</span><span>Fit needs review</span></div></div><div className="auth-glass-track"><i /><i /><i /></div></div>
        <div className="auth-flow" aria-hidden="true"><div className="auth-flow-card flow-one"><Compass size={17} /><div><small>01 / DISCOVER</small><strong>Find a company</strong></div></div><div className="auth-flow-line" /><div className="auth-flow-card flow-two"><CheckCircle2 size={17} /><div><small>02 / QUALIFY</small><strong>Check the fit</strong></div></div><div className="auth-flow-line" /><div className="auth-flow-card flow-three"><MailCheck size={17} /><div><small>03 / CONNECT</small><strong>Start a conversation</strong></div></div></div>
        <div className="auth-scene-bottom">Built around real evidence <ArrowRight size={15} /></div>
      </div>
      <div className="auth-form-side"><div className="auth-wrap">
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
      </div></div>
    </div>
  );
}
