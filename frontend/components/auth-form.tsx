"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiJson } from "@/lib/client-api";
import {
  ArrowRight,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  Building2,
} from "lucide-react";
import Image from "next/image";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const [visible, show] = useState(false);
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
    <div className="flight">
      <section className="flight-hero">
        <Link className="flight-logo" href="/">
          <svg width="44" height="40" viewBox="0 0 48 40" aria-hidden="true">
            <path fill="#ffa9bc" d="M1 18 47 1 19 25Z" />
            <path fill="#c84b78" d="M19 25 47 1 23 39Z" />
            <path fill="#ffe2e9" d="M23 28 47 1 37 38Z" />
            <path fill="#8d3457" d="M23 28 23 39 28 32Z" />
          </svg>
          LeadPilot AI
        </Link>
        <div className="flight-copy">
          <h2>
            People connect.
            <br />
            <em>Business moves.</em>
          </h2>
          <p>Find the right leads and keep every conversation moving.</p>
        </div>
        <div className="flight-art" aria-hidden="true">
          <Image
            src="/glass-flight.png"
            alt=""
            width={1672}
            height={941}
            priority
            sizes="(max-width: 780px) 100vw, 55vw"
          />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <i
              key={i}
              style={{
                bottom: 4 + i * 4 + "%",
                animationDelay: -i * 1.7 + "s",
              }}
            />
          ))}
        </div>
      </section>
      <section className="flight-entry">
        <div>
          <h1>{registering ? "Create your workspace" : "Welcome back"}</h1>
          <p>
            {registering
              ? "Start with your business details."
              : "Sign in to your LeadPilot workspace."}
          </p>
          <form onSubmit={submit}>
            {registering && (
              <label>
                Business name
                <span>
                  <Building2 />
                  <input
                    required
                    minLength={2}
                    maxLength={120}
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    autoComplete="organization"
                  />
                </span>
              </label>
            )}
            <label>
              Work email
              <span>
                <Mail />
                <input
                  required
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </span>
            </label>
            <div>
              <label htmlFor="flight-password">Password</label>
              <span>
                <LockKeyhole />
                <input
                  id="flight-password"
                  required
                  type={visible ? "text" : "password"}
                  placeholder={
                    registering
                      ? "At least 12 characters"
                      : "Enter your password"
                  }
                  minLength={registering ? 12 : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={
                    registering ? "new-password" : "current-password"
                  }
                />
                <button
                  type="button"
                  aria-label={visible ? "Hide password" : "Show password"}
                  onClick={() => show(!visible)}
                >
                  {visible ? <EyeOff /> : <Eye />}
                </button>
              </span>
            </div>
            {error && <div role="alert">{error}</div>}
            <button disabled={busy}>
              {busy
                ? "Please wait..."
                : registering
                  ? "Create account"
                  : "Sign in"}{" "}
              <ArrowRight size={21} />
            </button>
          </form>
          <p>
            {registering ? "Already have an account?" : "New to LeadPilot?"}{" "}
            <Link href={registering ? "/login" : "/register"}>
              {registering ? "Sign in" : "Create a workspace"}
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
