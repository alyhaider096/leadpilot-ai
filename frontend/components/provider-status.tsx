"use client";

import { FormEvent, useEffect, useState } from "react";
import { apiJson } from "@/lib/client-api";

const labels = { tavily: "Tavily", openai: "OpenAI", apollo: "Apollo" } as const;
type Provider = keyof typeof labels;
type Status = { providers: { provider: Provider; source: "workspace" | "server" | null; model: string | null }[] };

export function ProviderStatus() {
  const [state, setState] = useState<Status>();
  const [provider, setProvider] = useState<Provider>("tavily");
  const [key, setKey] = useState("");
  const [model, setModel] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const current = state?.providers.find(item => item.provider === provider);

  useEffect(() => {
    apiJson<Status>("/api/discovery/providers")
      .then(setState)
      .catch(() => setError("Could not load provider settings."));
  }, []);

  async function update(action: "save" | "remove") {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const fields = action === "save" ? { apiKey: key, ...(provider === "openai" ? { model } : {}) } : {};
      const updated = await apiJson<Status>("/api/provider-keys", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, provider, ...fields }),
      });
      setState(updated);
      setKey("");
      setMessage(action === "save" ? "Workspace key saved. The next request will use it." : "Workspace key removed.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update provider settings.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h2>Research and drafting</h2>
      <p>Add an API key for this workspace. A saved key takes priority over any server default.</p>
      <ul className="provider-states">
        {state?.providers.map(item => <li key={item.provider}>
          <span>{labels[item.provider]}</span>
          <strong>{item.source === "workspace" ? "Workspace key saved" : item.source === "server" ? "Server default" : "Key needed"}</strong>
        </li>)}
      </ul>
      <form className="stack-form provider-key-form" onSubmit={(event: FormEvent) => { event.preventDefault(); void update("save"); }}>
        <label className="field">Provider
          <select value={provider} disabled={busy} onChange={event => {
            const next = event.target.value as Provider;
            setProvider(next);
            setKey("");
            setModel(state?.providers.find(item => item.provider === next)?.model ?? "");
            setError("");
            setMessage("");
          }}>
            {Object.entries(labels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <label className="field">API key
          <input type="password" autoComplete="off" spellCheck={false} required minLength={8} maxLength={1024} value={key} disabled={busy} placeholder={current?.source === "workspace" ? "Enter a replacement key" : "Paste API key"} onChange={event => setKey(event.target.value)} />
        </label>
        {provider === "openai" && <label className="field">OpenAI model ID
          <input required maxLength={120} value={model} disabled={busy} onChange={event => setModel(event.target.value)} />
        </label>}
        <div className="provider-key-actions">
          <button className="button button-primary" disabled={busy || !state}>{busy ? "Updating…" : "Save workspace key"}</button>
          {current?.source === "workspace" && <button type="button" className="button" disabled={busy} onClick={() => void update("remove")}>Remove key</button>}
        </div>
      </form>
      {error && <p role="alert" className="form-error">{error}</p>}
      {message && <p role="status" className="form-success">{message}</p>}
    </>
  );
}
