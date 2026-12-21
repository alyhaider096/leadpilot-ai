import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { BACKEND_URL, requireSession, sessionToken } from "@/lib/session";

type Lead = { fitScore: number | null; evidence: { id: string }[]; flow?: {state:string;meetingAt?:string;reply?:string;subject?:string} | null; id: string; companyName: string; domain: string | null; status: string; sourceUrl: string; discoveredAt: string };
const stages = [
  { id: "DISCOVERED", title: "To review", description: "New research and manual entries" },
  { id: "QUALIFIED", title: "Qualified", description: "Fit assessed by current rules" },
  { id: "APPROVED", title: "Approved", description: "Accepted for next steps" },
  { id:"DRAFT", title:"Drafts", description:"Review before sending" },
  { id:"CHECK", title:"Check mailbox", description:"Send pending or uncertain" },
  { id: "CONTACTED", title: "Contacted", description: "Contact stage recorded" },
  { id:"REPLIED", title:"Replied", description:"Reply recorded" },
  { id:"MEETING", title:"Meetings", description:"Confirmed time recorded" },
  { id: "REJECTED", title: "Rejected", description: "Not a fit at this time" },
] as const;

export default async function PipelinePage() {
  await requireSession();
  const token = await sessionToken();
  let leads: Lead[] | null = null;
  try {
    const response = await fetch(`${BACKEND_URL}/api/leads`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (response.ok) leads = ((await response.json()) as { leads: Lead[] }).leads;
  } catch { /* Keep the unavailable state visible. */ }
  return <div className="page-shell pipeline-page"><div className="topline"><span className="topline-label">WORKSPACE / PIPELINE</span><span className="topline-right">Live company stages</span></div><div className="crm-head"><div><span className="eyebrow">COMPANY PIPELINE</span><h1>See where every lead stands.</h1><p>Stages reflect records saved in your workspace.</p></div><Link href="/leads" className="button button-primary">Add or review leads <ArrowUpRight size={17} /></Link></div>{!leads && <div className="connection-notice" role="alert">Pipeline data could not load. Start the NestJS API and refresh this page.</div>}<div className="pipeline-board">{stages.map((stage) => { const items = leads?.filter((lead) => (lead.flow?.meetingAt?'MEETING':lead.flow?.reply?'REPLIED':lead.status==='APPROVED'&&lead.flow?(lead.flow.state==='DRAFT'?'DRAFT':'CHECK'):lead.status) === stage.id) ?? []; return <section className="pipeline-column" key={stage.id}><div className="pipeline-column-head"><div><h2>{stage.title}</h2><p>{stage.description}</p></div><span>{leads ? items.length : "—"}</span></div>{items.length ? items.map((lead) => <Link href={`/leads/${lead.id}`} className="pipeline-lead" key={lead.id}><strong>{lead.companyName}</strong><small>{lead.domain ?? "No domain saved"}</small><dl className="pipeline-lead-facts"><div><dt>Fit score</dt><dd>{lead.fitScore == null ? "Unscored" : lead.fitScore + "/100"}</dd></div><div><dt>Sources</dt><dd>{lead.evidence.length}</dd></div></dl>{stage.id === "DRAFT" && lead.flow?.subject && <small>{lead.flow.subject}</small>}<span>{stage.id === "DRAFT" ? "Review draft" : "View lead"} <ArrowUpRight size={13} /></span></Link>) : <p className="pipeline-empty">{leads ? "No companies in this stage." : "Data unavailable."}</p>}</section>; })}</div></div>;
}
