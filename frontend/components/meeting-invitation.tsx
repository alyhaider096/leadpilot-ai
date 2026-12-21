"use client";

import { FormEvent, useEffect, useState } from "react";
import { apiJson } from "@/lib/client-api";

type Invite = {
  sender: string;
  recipient: string;
  subject: string;
  body: string;
  state: "DRAFT" | "SENDING" | "ACCEPTED" | "UNKNOWN";
  updatedAt: string;
};
type Result = { invite: Invite | null };

export function MeetingInvitation({ leadId }: { leadId: string }) {
  const endpoint = "/api/meeting-invites/" + encodeURIComponent(leadId);
  const [invite, setInvite] = useState<Invite | null>();
  const [link, setLink] = useState("");
  const [timeZone, setTimeZone] = useState("");
  const [approved, setApproved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
    apiJson<Result>(endpoint).then(data => setInvite(data.invite))
      .catch(cause => setError(cause instanceof Error ? cause.message : "Could not load the invitation."));
  }, [endpoint]);

  async function update(body: object) {
    setBusy(true);
    setError("");
    setApproved(false);
    try {
      const updated = await apiJson<Result>(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      setInvite(updated.invite);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update the invitation.");
      apiJson<Result>(endpoint).then(data => setInvite(data.invite)).catch(() => undefined);
    } finally {
      setBusy(false);
    }
  }

  function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void update({ action: "draft", link, timeZone });
  }

  return (
    <div className="meeting-invitation">
      <h3>Meeting invitation</h3>
      <p>Use a Google Meet link you created for the time you agreed with this contact.</p>
      {invite !== undefined && (!invite || invite.state === "DRAFT") && (
        <form className="stack-form" onSubmit={prepare}>
          <label className="field">Google Meet guest link
            <input type="url" required maxLength={500} placeholder="https://meet.google.com/abc-defg-hij" value={link}
              onChange={event => { setLink(event.target.value); setApproved(false); }} />
          </label>
          <label className="field">Time zone in the email
            <input required maxLength={100} placeholder="Europe/London" value={timeZone}
              onChange={event => { setTimeZone(event.target.value); setApproved(false); }} />
          </label>
          <button className="button button-primary" disabled={busy}>Prepare invitation</button>
        </form>
      )}
      {invite && (
        <div className="meeting-invite-preview">
          <p><strong>{invite.subject}</strong></p>
          <p>From {invite.sender}<br />To {invite.recipient}</p>
          <p style={{ whiteSpace: "pre-wrap" }}>{invite.body}</p>
          {invite.state === "DRAFT" && <>
            <label className="discovery-check">
              <input type="checkbox" checked={approved} disabled={busy} onChange={event => setApproved(event.target.checked)} />
              I approve this invitation to the address shown.
            </label>
            <button type="button" className="button button-primary" disabled={!approved || busy}
              onClick={() => void update({ action: "send", approved: true, revision: invite.updatedAt })}>
              Send invitation through Zoho
            </button>
          </>}
          {invite.state === "ACCEPTED" && <p role="status">Invitation accepted by Zoho.</p>}
          {(invite.state === "UNKNOWN" || invite.state === "SENDING") && <p role="status">Check Zoho Sent for this invitation before taking further action.</p>}
        </div>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}
