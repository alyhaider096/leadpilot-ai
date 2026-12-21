"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiJson } from "@/lib/client-api";

type Mode = "OFF" | "REVIEW" | "AUTOPILOT";
type Reply = { leadId: string; messageId: string; sender: string; subject: string; body: string; draft: string | null; intent: string; state: string };
type Inbox = { mode: Mode; inboxPermission: boolean; schedulerConfigured: boolean; recent: Reply[] };
const endpoint = "/api/mailbox/replies";
const labels = { OFF: "Pilot off · manual sync", REVIEW: "Pilot off · sync for review", AUTOPILOT: "Pilot on" };

export function ZohoReplySettings({ reconnect }: { reconnect: () => void }) {
  const [inbox, setInbox] = useState<Inbox | null>(null);
  const [mode, setMode] = useState<Mode>("OFF");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    apiJson<Inbox>(endpoint).then(value => { setInbox(value); setMode(value.mode); })
      .catch(cause => setError(cause instanceof Error ? cause.message : "Could not load reply settings."));
  }, []);

  async function perform(action: "mode" | "sync" | "draft" | "send", reply?: Reply) {
    if (action === "send" && (!reply?.draft || !window.confirm("Send this exact saved reply to " + reply.sender + "?"))) return;
    if (action === "mode" && mode === "AUTOPILOT" && !window.confirm("Turn on the pilot for approved queued outreach, acknowledgments and requested booking links?")) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const payload = action === "mode" ? { mode } : reply ? { leadId: reply.leadId, messageId: reply.messageId, ...(action === "send" ? { text: reply.draft, confirm: true } : {}) } : undefined;
      const result = await apiJson<{ imported?: number; accepted?: boolean }>(endpoint + "/" + action, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      const latest = await apiJson<Inbox>(endpoint);
      setInbox(latest); setMode(latest.mode);
      setNotice(action === "sync" ? (result.imported ?? 0) + " new replies matched." : action === "mode" ? "Reply mode saved." : action === "send" ? (result.accepted ? "Zoho accepted the reply." : "Check Zoho Sent for this reply.") : "Reply draft saved.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not complete the Zoho action."); }
    finally { setBusy(false); }
  }

  return <section className="zoho-reply-settings" aria-busy={busy}>
    <h3>Zoho reply workflow</h3>
    {inbox && !inbox.inboxPermission && <><p>Grant message-read access to receive replies from tracked LeadPilot emails.</p><button type="button" className="button" onClick={reconnect}>Grant inbox access</button></>}
    {inbox?.inboxPermission && <>
      <p>Receive tracked replies from Zoho. The pilot drafts automatically, sends exact approved queued emails, and can acknowledge clear interest or share your configured booking link on request.</p>
      {!inbox.schedulerConfigured && <p>Scheduled sync is turned off on this server. You can check Zoho manually now.</p>}
      <label className="field">Automation pilot<select value={mode} onChange={event => setMode(event.target.value as Mode)} disabled={busy}>
        {Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      <div className="zoho-reply-actions">
        <button type="button" className="button button-primary" disabled={busy || mode === inbox.mode} onClick={() => void perform("mode")}>Save reply mode</button>
        <button type="button" className="button" disabled={busy} onClick={() => void perform("sync")}>Check Zoho now</button>
      </div>
    </>}
    {inbox?.recent.map(reply => <details key={reply.leadId + ":" + reply.messageId} className="zoho-reply-record">
      <summary>{reply.subject || "Zoho reply"} · {reply.state === "UNKNOWN" ? "Check Zoho Sent" : reply.state === "SENT" ? "Acknowledged" : reply.intent}</summary>
      <p>{reply.sender}</p><p>{reply.body}</p>
      {reply.draft && <><strong>{reply.state === "SENT" ? "Sent acknowledgment" : "Saved reply text"}</strong><p>{reply.draft}</p></>}
      <div className="zoho-reply-actions"><Link className="text-link" href={"/leads/" + reply.leadId}>Open lead</Link>
      {reply.state === "RECEIVED" && !["opt-out", "not interested"].includes(reply.intent) && <button type="button" className="button" disabled={busy} onClick={() => void perform("draft", reply)}>Generate reply draft</button>}
      {reply.state === "RECEIVED" && reply.draft && <button type="button" className="button button-primary" disabled={busy} onClick={() => void perform("send", reply)}>Send saved reply</button>}</div>
    </details>)}
    {error && <p role="alert" className="form-error">{error}</p>}{notice && <p role="status">{notice}</p>}
  </section>;
}
