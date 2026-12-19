"use client";

import { useEffect, useState } from "react";
import { Mail } from "lucide-react";
import { apiJson } from "@/lib/client-api";

type Status = { configured: boolean; connected: boolean; connection: { email: string; connectedAt: string; scopes: string[] } | null };

export function MailboxSettings() {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => { if (new URLSearchParams(window.location.search).get("mailbox") === "error") setError("Google mailbox connection did not complete. Check the OAuth client, test-user access, and requested permissions, then try again."); apiJson<Status>("/api/mailbox/status").then(setStatus).catch((cause) => setError(cause instanceof Error ? cause.message : "Could not read mailbox status.")); }, []);
  async function connect() {
    setBusy(true); setError("");
    try {
      const result = await apiJson<{ url: string }>("/api/mailbox/google/start", { method: "POST" });
      if (!result.url.startsWith("https://accounts.google.com/")) throw new Error("Unexpected Google authorization URL.");
      window.location.assign(result.url);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not start Gmail connection."); setBusy(false); }
  }
  async function disconnect() {
    setBusy(true); setError(""); setNotice("");
    try { const result = await apiJson<{ providerRevoked: boolean }>("/api/mailbox/disconnect", { method: "POST" }); setStatus((current) => current ? { ...current, connected: false, connection: null } : null); setNotice(result.providerRevoked ? "Mailbox disconnected and Google access revoked." : "Mailbox removed from LeadPilot. Revoke LeadPilot access in your Google account if it remains listed there."); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not disconnect mailbox."); }
    finally { setBusy(false); }
  }
  return <div className="panel setting-card mailbox-card"><div className="setting-icon"><Mail size={24} /></div><span className="eyebrow">MAILBOX</span><h2>Gmail connection</h2>{status?.connected ? <><p>Connected as <strong>{status.connection?.email}</strong>. The connection is stored server-side. Sending and inbox sync are still being built.</p><span className="setting-state">Connected · {status.connection && new Date(status.connection.connectedAt).toLocaleDateString()}</span><button type="button" className="button" disabled={busy} onClick={() => void disconnect()}>{busy ? "Disconnecting…" : "Disconnect Gmail"}</button></> : <><p>{status?.configured ? "Authorize the mailbox you want LeadPilot to use. Google will show the requested read and send permissions." : "The Google OAuth client and server encryption key are not configured yet. Add them to the backend environment before connecting."}</p><button type="button" className="button" disabled={!status?.configured || busy} onClick={() => void connect()}>{busy ? "Opening Google…" : "Connect Gmail"}</button><span className="setting-state">Not connected</span></>}{error && <p className="form-error" role="alert">{error}</p>}{notice && <p className="form-success" role="status">{notice}</p>}</div>;
}
