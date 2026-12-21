"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MeetingInvitation } from "./meeting-invitation";
import { apiJson } from "@/lib/client-api";

type Evidence = {
  id: string;
  url: string;
  observation: string;
  confidence: string;
};
type Email = { subject: string; body: string; recipient: string };
type Flow = Omit<Email, "recipient"> & { recipient: string | null; state: string; sentMailId?: string | null; reply?: string; replyIntent?: string; meetingAt?: string };
type Snapshot = { flow: Flow | null; sender: string | null; pilotOn: boolean };
const blank = { subject: "", body: "", recipient: "" };

export function OutreachDraft({
  leadId,
  status,
  evidence,
  targetIndustry,
  targetGeography,
}: {
  leadId: string;
  status: string;
  evidence: Evidence[];
  targetIndustry?: string | null;
  targetGeography?: string | null;
}) {
  const router = useRouter();
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [email, setEmail] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [contacts, setContacts] = useState<{email: string;sourceUrl:string}[]>();
  const [note, notify] = useState("");
  const [source, choose] = useState("");
  const [quote, setQuote] = useState("");
  const [solution, setSolution] = useState("");
  const [industry, setIndustry] = useState(targetIndustry ?? "");
  const [geography, setGeography] = useState(targetGeography ?? "");
  const [employeeCount, setEmployeeCount] = useState("");
  const [reply, setReply] = useState("");
  const [replyIntent, setReplyIntent] = useState("unclassified");
  const [time, setTime] = useState("");
  const [confirm, setConfirm] = useState(false);
  const selected = evidence.find((e) => e.id === source);
  const path = "/api/flow/" + leadId;
  const { flow, sender, pilotOn } = snapshot ?? {};
  const saved =
    flow?.state === "DRAFT" &&
    flow.recipient === email.recipient &&
    flow.body === email.body &&
    flow.subject === email.subject;
  async function read() {
    const data = await apiJson<Snapshot>(path, {
      method: "POST",
      body: JSON.stringify({ kind: "read" }),
    });
    setSnapshot(data);
    if (data.flow) {
      const { subject, body, recipient } = data.flow;
      setEmail({ subject, body, recipient: recipient ?? "" });
    }
  }
  useEffect(() => {
    void read().catch(() => notify("Unable to load saved outreach."));
  }, [path]);
  useEffect(() => {
    if (flow?.state !== "ACCEPTED") return;
    const timer = window.setInterval(() => { void read().catch(() => undefined); }, 15000);
    return () => window.clearInterval(timer);
  }, [path, flow?.state]);
  async function run(kind: string, fields: object = {}) {
    setBusy(true);
    notify("");
    setConfirm(false);
    try {
      const result = await apiJson<{
        notice?: string; contacts?: {email:string;sourceUrl:string}[]; draftBy?: string;
        body: string;
        subject: string;
      }>(path, { method: "POST", body: JSON.stringify({ kind, ...fields }) });
      if (kind === "contacts") setContacts(result.contacts ?? []);
      else if (kind === "compose" || kind === "generate")
        setEmail({ ...email, subject: result.subject, body: result.body });
      else {
        if (kind !== "research") await read();
        router.refresh();
      }
      notify(
        result.notice ?? "Draft prepared. Check the wording and recipient.",
      );
    } catch (e) {
      notify(e instanceof Error ? e.message : "Action failed.");
      if (kind === "send") await read().catch(() => undefined);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel lead-detail-panel lead-flow">
      <h2>Research and outreach</h2>
      <p>
        Check the company website for services, past projects and published
        results. Headings identify search topics. Missing results remain
        unknown. The date in the timeline is when we checked. Verify dates and
        claims on the original page.
      </p>
      {!(targetIndustry && targetGeography) && <button
        disabled={busy}
        className="button button-primary"
        onClick={() => run("research")}
      >
        Build company report (3 Tavily searches)
      </button>}
      {!(targetIndustry && targetGeography) && ["DISCOVERED", "QUALIFIED"].includes(status) && (
        <>
          <h3>Check fit against your business profile</h3>
          <label className="field">
            Industry
            <input
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
            />
          </label>
          <label className="field">
            Location
            <input
              value={geography}
              onChange={(e) => setGeography(e.target.value)}
            />
          </label>
          <label className="field">
            Employee count (if confirmed)
            <input type="number" min="1" step="1" value={employeeCount} onChange={event => setEmployeeCount(event.target.value)} placeholder="Unknown" />
          </label>
          <button
            className="button button-primary"
            disabled={busy || !industry || !geography}
            onClick={() => run("score", { industry, geography, ...(employeeCount ? { employeeCount: Number(employeeCount) } : {}) })}
          >
            Score existing evidence
          </button>
          <button
            type="button"
            className="button button-primary"
            disabled={busy || !industry || !geography}
            onClick={() => run("review", { industry, geography, ...(employeeCount ? { employeeCount: Number(employeeCount) } : {}) })}
          >
            Research and qualify together
          </button>
          <a className="text-link" href="/leads">
            Review and approve in Leads
          </a>
        </>
      )}
      {status === "APPROVED" &&
        snapshot &&
        (!flow || flow.state === "DRAFT") && (
          <>
            <h3>Personalize the first email</h3>
            <button type="button" className="button button-primary" disabled={busy || !evidence.some(item => item.confidence === "VERIFIED")} onClick={() => run("generate")}>Draft from business knowledge</button>
            {!evidence.some(item => item.confidence === "VERIFIED") && <p>Check a source below to enable a grounded draft.</p>}
            <label className="field">
              Source
              <select
                value={source}
                onChange={(e) => {
                  choose(e.target.value);
                  setQuote("");
                }}
              >
                <option value="">Choose evidence</option>
                {evidence.map((e, i) => (
                  <option key={e.id} value={e.id}>
                    {i + 1}. {e.url}
                  </option>
                ))}
              </select>
            </label>
            {selected && (
              <>
                <p>{selected.observation}</p>
                <a
                  className="text-link"
                  href={selected.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  Verify on original page
                </a>
                {selected.confidence !== "VERIFIED" && <button type="button" className="button" disabled={busy} onClick={() => run("verify_source", { evidenceId: selected.id })}>I checked this source</button>}
              </>
            )}
            <label className="field">
              Exact excerpt you checked (10 to 180 characters)
              <input
                value={quote}
                maxLength={180}
                onChange={(e) => setQuote(e.target.value)}
              />
            </label>
            <label className="field">
              How could your business help?
              <input
                value={solution}
                maxLength={180}
                onChange={(e) => setSolution(e.target.value)}
              />
            </label>
            <button
              className="button button-primary"
              disabled={
                busy ||
                !solution ||
                quote.length < 10 ||
                !selected?.observation.includes(quote)
              }
              onClick={() =>
                run("compose", { evidenceId: source, quote, solution })
              }
            >
              Prepare personalized draft
            </button>
            <h3>Review email</h3>
          <button type="button" className="button" disabled={busy} onClick={() => run("contacts")}>Find emails on the company website</button>
          {contacts && (contacts.length ? <ul>{contacts.map(contact => <li key={contact.email}>
            <button type="button" className="button" onClick={() => {setEmail({...email, recipient:contact.email});setConfirm(false);}}>Use {contact.email}</button>{" "}
            <a className="text-link" href={contact.sourceUrl} target="_blank" rel="noreferrer">Check source</a>
          </li>)}</ul> : <p>No published email on this company domain appeared in the search excerpts.</p>)}

            {(["recipient", "subject", "body"] as const).map((k) => (
              <label key={k} className="field">
                {k === "recipient"
                  ? "Recipient email"
                  : k === "body"
                    ? "Message"
                    : "Subject"}
                {k === "body" ? (
                  <textarea
                    rows={10}
                    value={email.body}
                    onChange={(e) =>
                      setEmail({ ...email, body: e.target.value })
                    }
                  />
                ) : (
                  <input
                    value={email[k]}
                    onChange={(e) =>
                      setEmail({ ...email, [k]: e.target.value })
                    }
                  />
                )}
              </label>
            ))}
            <button
              className="button button-primary"
              disabled={busy || saved}
              onClick={() => run("save", email)}
            >
              Save draft
            </button>
            {pilotOn && sender && saved && <button type="button" className="button" disabled={busy} onClick={() => { if (window.confirm("Queue this exact message to " + email.recipient + "?")) void run("queue", { ...email, sender, approved: true }); }}>Approve and queue with pilot</button>}
            {sender && saved ? (
              <>
                {confirm ? (
                  <button
                    className="button button-primary"
                    disabled={busy}
                    onClick={() =>
                      run("send", { ...email, sender, approved: true })
                    }
                  >
                    Approve and send from {sender} to {email.recipient}
                  </button>
                ) : (
                  <button
                    className="button button-primary"
                    disabled={busy}
                    onClick={() => setConfirm(true)}
                  >
                    Review Zoho send
                  </button>
                )}
              </>
            ) : (
              !sender && (
                <a className="text-link" href="/settings">
                  Connect Zoho in Settings to send
                </a>
              )
            )}
          </>
        )}
      {flow && flow.state !== "DRAFT" && (
        <>
          <h3>
            {flow.state === "ACCEPTED"
              ? "Accepted by Zoho"
              : flow.state === "QUEUED" ? "Approved and queued" : "Check Zoho Sent before taking further action"}
          </h3>
          <p>
            {flow.recipient} / {flow.subject}
          </p>
          <p style={{ whiteSpace: "pre-wrap" }}>{flow.body}</p>
          {flow.state === "QUEUED" && <button type="button" className="button" disabled={busy} onClick={() => run("cancel_queue")}>Cancel queued send</button>}
        </>
      )}
      {flow?.state === "ACCEPTED" && (
        <>
          <h3>Conversation</h3>
          {flow.sentMailId ? <><button type="button" className="button" disabled={busy} onClick={() => run("sync")}>Sync this conversation</button><p>Zoho matches replies by sender and message ID. Scheduled sync runs every five minutes when enabled.</p></> : <p>This send has no Zoho message ID. You can record a reply manually.</p>}
          {flow.reply && <a href="/settings" className="text-link">Open reply drafts in Settings</a>}
          {flow.reply ? (
            <p style={{ whiteSpace: "pre-line" }}>{flow.replyIntent && <strong>{flow.replyIntent} · </strong>}{flow.reply}</p>
          ) : (
            <>
              <label className="field">
                Reply received
                <textarea
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                />
              </label>
              <label className="field">
                Reply intent
                <select value={replyIntent} onChange={event => setReplyIntent(event.target.value)}>
                  {["unclassified", "interested", "not interested", "question", "meeting request", "opt-out"].map(intent => <option key={intent}>{intent}</option>)}
                </select>
              </label>
              <button
                className="button button-primary"
                disabled={busy || !reply}
                onClick={() => run("reply", { reply, intent: replyIntent })}
              >
                Record reply
              </button>
            </>
          )}
          {flow.meetingAt ? (
            <><p>Meeting recorded for {new Date(flow.meetingAt).toLocaleString()}</p><MeetingInvitation leadId={leadId} /></>
          ) : (
            <>
              <label className="field">
                Confirmed meeting in local time (no invite sent)
                <input
                  type="datetime-local"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </label>
              <button
                className="button button-primary"
                disabled={busy || !time}
                onClick={() =>
                  run("meeting", { meetingAt: new Date(time).toISOString() })
                }
              >
                Record confirmed meeting
              </button>
            </>
          )}
        </>
      )}
      <div role="status">{busy ? "Working..." : note}</div>
    </section>
  );
}
