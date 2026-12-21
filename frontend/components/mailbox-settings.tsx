"use client";

import { useEffect, useState } from "react";
import { Mail } from "lucide-react";
import { apiJson } from "@/lib/client-api";

import { ZohoReplySettings } from "./zoho-reply-settings";

type Provider = "zoho" | "gmail";
type Status = { providers: Record<Provider, boolean>; connected: boolean; connection: { provider: Provider; email: string; connectedAt: string; scopes: string[] } | null };
const label: Record<Provider, string> = { zoho: "Zoho Mail", gmail: "Gmail" };
const host: Record<Provider, string> = { zoho: "https://accounts.zoho.com/", gmail: "https://accounts.google.com/" };

export function MailboxSettings() {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("mailbox") === "error") setError("Mailbox connection did not complete. Check the OAuth client, callback URL, and requested permissions, then try again.");
    apiJson<Status>("/api/mailbox/status").then(setStatus).catch((cause) => setError(cause instanceof Error ? cause.message : "Could not read mailbox status."));
  }, []);
  async function connect(provider: Provider) {
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await apiJson<{ url: string }>(`/api/mailbox/${provider === "gmail" ? "google" : "zoho"}/start`, { method: "POST" });
      if (!result.url.startsWith(host[provider])) throw new Error(`Unexpected ${label[provider]} authorization URL.`);
      window.location.assign(result.url);
    } catch (cause) { setError(cause instanceof Error ? cause.message : `Could not start ${label[provider]} connection.`); setBusy(false); }
  }
  async function disconnect() {
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await apiJson<{ providerRevoked: boolean }>("/api/mailbox/disconnect", { method: "POST" });
      const provider = status?.connection?.provider;
      setStatus((current) => current ? { ...current, connected: false, connection: null } : null);
      setNotice(result.providerRevoked ? "Mailbox disconnected and provider access revoked." : `Mailbox removed from LeadPilot. Revoke LeadPilot access in ${provider ? label[provider] : "your provider"} if it remains listed there.`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not disconnect mailbox."); }
    finally { setBusy(false); }
  }
  return <div className="panel setting-card mailbox-card">
    <div className="setting-icon"><Mail size={24} /></div><span className="eyebrow">MAILBOX</span><h2>Connect your mailbox</h2>
    {status?.connected ? <><p><strong>{status.connection?.email}</strong> is connected through {status.connection && label[status.connection.provider]}. {status.connection?.provider==="zoho"?"Send individually reviewed messages from approved leads.":"Gmail sending is unavailable."}</p><span className="setting-state">Connected · {status.connection && new Date(status.connection.connectedAt).toLocaleDateString()}</span><button type="button" className="button" disabled={busy} onClick={() => void disconnect()}>{busy ? "Disconnecting…" : "Disconnect mailbox"}</button></> : <><p>Authorize the mailbox LeadPilot will use for outreach and reply tracking. You will review messages before sending.</p><button type="button" className="button" disabled={!status?.providers.zoho || busy} onClick={() => void connect("zoho")}>{busy ? "Opening…" : "Connect Zoho Mail"}</button><button type="button" className="button" disabled={!status?.providers.gmail || busy} onClick={() => void connect("gmail")}>Connect Gmail</button>{!status?.providers.zoho && <span className="setting-state">Zoho server credentials are not configured yet.</span>}</>}
    {status?.connection?.provider === "zoho" && <ZohoReplySettings reconnect={() => void connect("zoho")} />}
    {error && <p className="form-error" role="alert">{error}</p>}{notice && <p className="form-success" role="status">{notice}</p>}
  </div>;
}
