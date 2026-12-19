import Link from "next/link";
import { ArrowLeft, ArrowUpRight, CheckCircle2, Clock3 } from "lucide-react";
import { notFound } from "next/navigation";
import { BACKEND_URL, requireSession, sessionToken } from "@/lib/session";
import { OutreachDraft } from "@/components/outreach-draft";

type Evidence = { id: string; url: string; observation: string; confidence: string; checkedAt: string };
type Lead = { id: string; companyName: string; domain: string | null; website: string | null; sourceUrl: string; status: string; rationale: string | null; fitScore: number | null; discoveredAt: string; evidence: Evidence[] };
export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireSession();
  const { id } = await params;
  const token = await sessionToken();
  let lead: Lead | null = null;
  let unavailable = false;
  try {
    const response = await fetch(`${BACKEND_URL}/api/leads/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (response.status === 404) notFound();
    if (response.ok) lead = ((await response.json()) as { lead: Lead }).lead;
    else unavailable = true;
  } catch (error) { if (error && typeof error === "object" && "digest" in error) throw error; unavailable = true; }
  if (!lead) return <div className="page-shell"><Link href="/leads" className="text-link"><ArrowLeft size={15} /> Back to leads</Link><div className="connection-notice" role="alert">{unavailable ? "Lead details could not load. Check the API and refresh." : "Lead not found."}</div></div>;
  return <div className="page-shell lead-detail"><div className="topline"><span className="topline-label">WORKSPACE / LEADS / DETAIL</span><span className="topline-right">{lead.status.toLowerCase()}</span></div><Link href="/pipeline" className="text-link"><ArrowLeft size={15} /> Back to pipeline</Link><div className="crm-head"><div><span className="eyebrow">COMPANY RECORD</span><h1>{lead.companyName}</h1><p>{lead.domain ?? "No domain saved"} · Added {new Date(lead.discoveredAt).toLocaleDateString()}</p></div><span className="lead-status">{lead.status}</span></div><div className="lead-detail-grid"><section className="panel lead-detail-panel"><span className="eyebrow">SOURCE TIMELINE</span><h2>What we know, with evidence.</h2>{lead.evidence.length ? lead.evidence.map((item) => <article className="evidence-item" key={item.id}><div><CheckCircle2 size={18} /><span>{item.confidence.toLowerCase()}</span><time>{new Date(item.checkedAt).toLocaleDateString()}</time></div><p>{item.observation}</p><a href={item.url} target="_blank" rel="noreferrer">Open source <ArrowUpRight size={14} /></a></article>) : <p className="pipeline-empty">No evidence saved yet.</p>}</section><aside className="panel lead-detail-panel"><span className="eyebrow">REVIEW STATE</span><h2>{lead.status.toLowerCase()}</h2><p>{lead.rationale ?? "No qualification rationale has been saved. Review the source before taking action."}</p>{lead.fitScore !== null && <p>Fit score: {lead.fitScore}</p>}<div className="lead-detail-next"><Clock3 size={17} /><span>Contacts, tasks, and meeting history are scheduled for the next CRM milestone.</span></div><Link href="/leads" className="text-link">Review this lead in the queue <ArrowUpRight size={15} /></Link></aside></div><OutreachDraft leadId={lead.id} status={lead.status} /></div>;
}
