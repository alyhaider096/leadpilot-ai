import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { BACKEND_URL, requireSession, sessionToken } from "@/lib/session";

type Lead = {
  id: string;
  companyName: string;
  status: string;
  flow?: { state: string; subject: string; recipient: string | null };
};

export default async function DraftsPage() {
  await requireSession();
  const token = await sessionToken();
  let leads: Lead[] | null = null;
  try {
    const response = await fetch(BACKEND_URL + "/api/leads", {
      headers: { Authorization: "Bearer " + token },
      cache: "no-store",
    });
    if (response.ok) leads = (await response.json() as { leads: Lead[] }).leads;
  } catch { /* Keep an unavailable state separate from an empty queue. */ }
  const drafts = leads?.filter(lead => lead.flow?.state === "DRAFT") ?? [];
  const ready = leads?.filter(lead => lead.status === "APPROVED" && !lead.flow) ?? [];
  return (
    <div className="page-shell">
      <header className="discovery-heading">
        <div><span className="eyebrow">OUTREACH</span><h1>Draft review</h1><p>Review your saved messages and find approved companies that still need a draft.</p></div>
        <Link href="/discovery" className="discovery-queue">Find leads <ArrowUpRight size={16} /></Link>
      </header>
      {!leads ? <div className="connection-notice" role="alert">The draft queue is temporarily unavailable.</div> : <>
        <section className="panel lead-detail-panel">
          <h2>Saved drafts · {drafts.length}</h2>
          {!drafts.length && <p>No saved drafts yet.</p>}
          {drafts.map(lead => <div className="crm-company" key={lead.id}>
            <div><strong>{lead.companyName}</strong><span>{lead.flow?.subject}</span><span>{lead.flow?.recipient ?? "Recipient needed"}</span></div>
            <Link className="text-link" href={"/leads/" + lead.id}>Review draft <ArrowUpRight size={16} /></Link>
          </div>)}
        </section>
        <section className="panel lead-detail-panel lead-flow">
          <h2>Ready to draft · {ready.length}</h2>
          {!ready.length && <p>No approved companies are waiting for a draft.</p>}
          {ready.map(lead => <Link key={lead.id} className="text-link" href={"/leads/" + lead.id}>{lead.companyName} <ArrowUpRight size={16} /></Link>)}
        </section>
      </>}
    </div>
  );
}
