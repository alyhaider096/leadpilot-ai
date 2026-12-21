"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, RefreshCw } from "lucide-react";

type Mailbox = { connected: boolean; connection?: { email: string; provider: string } | null };
type Providers = { providers: { provider: "tavily" | "openai" | "apollo"; source: "workspace" | "server" | null }[] };
type Setup = { mailbox: Mailbox | null; providers: Providers | null; signedOut: boolean };
const labels = { tavily: "Tavily", openai: "OpenAI", apollo: "Apollo" };

async function readStatus<T>(path: string): Promise<{ data: T | null; signedOut: boolean }> {
  try {
    const response = await fetch(path, { cache: "no-store" });
    return { data: response.ok ? await response.json() as T : null, signedOut: response.status === 401 };
  } catch {
    return { data: null, signedOut: false };
  }
}

export function IntegrationSummary() {
  const [setup, setSetup] = useState<Setup>();
  const [busy, setBusy] = useState(true);
  const [notice, setNotice] = useState("");

  const refresh = useCallback(async (manual = false) => {
    setBusy(true);
    if (manual) setNotice("");
    const [mailbox, providers] = await Promise.all([
      readStatus<Mailbox>("/api/mailbox/status"),
      readStatus<Providers>("/api/discovery/providers"),
    ]);
    setSetup({ mailbox: mailbox.data, providers: providers.data, signedOut: mailbox.signedOut && providers.signedOut });
    setBusy(false);
    if (manual) setNotice(mailbox.data && providers.data ? "Checked saved setup." : "Some setup details could not be loaded.");
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);
  if (setup?.signedOut) return null;

  const mailbox = setup?.mailbox;
  return (
    <section className="integration-summary panel" aria-label="Workspace integrations" aria-busy={busy}>
      <div className="integration-summary-head">
        <div><h2>Workspace setup</h2><p>Saved for this workspace across sign-ins.</p></div>
        <div className="integration-summary-actions">
          <button type="button" className="button" onClick={() => void refresh(true)} disabled={busy}><RefreshCw size={15} /> {busy ? "Checking…" : "Check setup"}</button>
          <Link className="text-link" href="/settings">Manage <ArrowUpRight size={15} /></Link>
        </div>
      </div>
      <dl className="integration-summary-grid">
        <div data-provider="mailbox">
          <dt>Mailbox</dt>
          <dd>{mailbox?.connected && mailbox.connection ? mailbox.connection.email : mailbox ? "Not connected" : setup ? "Status unavailable" : "Checking…"}</dd>
          {mailbox?.connection && <small>{mailbox.connection.provider === "zoho" ? "Zoho Mail" : "Gmail"} connected</small>}
        </div>
        {Object.entries(labels).map(([provider, label]) => {
          const item = setup?.providers?.providers?.find(entry => entry.provider === provider);
          return <div key={provider} data-provider={provider}><dt>{label}</dt><dd>{item?.source === "workspace" ? "Workspace key saved" : item?.source === "server" ? "Server default available" : setup?.providers ? "No key saved" : setup ? "Status unavailable" : "Checking…"}</dd></div>;
        })}
      </dl>
      {notice && <p className="integration-summary-note" role="status">{notice}</p>}
    </section>
  );
}
