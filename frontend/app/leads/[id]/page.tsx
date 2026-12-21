import { LeadReviewSummary, VerifyLeadSource } from "@/components/lead-review-summary";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Globe2, FileText } from "lucide-react";
import { notFound } from "next/navigation";
import { BACKEND_URL, requireSession, sessionToken } from "@/lib/session";
import { LeadEvidenceChart } from "@/components/lead-evidence-chart";
import { ApolloContacts } from "@/components/apollo-contacts";
import { OutreachDraft } from "@/components/outreach-draft";

type Evidence = { id: string; url: string; observation: string; confidence: string; checkedAt: string };
type Lead = { id: string; reviewState: string | null; reviewSummary: { modelUsed: boolean; lines: { label: string; text: string; links?: string[] }[] } | null; targetIndustry: string | null; targetGeography: string | null; companyName: string; domain: string | null; website: string | null; status: string; rationale: string | null; fitScore: number | null; discoveredAt: string; evidence: Evidence[] };

const statusLabels: Record<string, string> = { DISCOVERED: "To review", QUALIFIED: "Qualified", APPROVED: "Approved", CONTACTED: "Contacted", REJECTED: "Rejected" };
const topics: Record<string, string> = { services: "Services", "about history": "Company background", "services case studies results": "Case studies" };
const confidenceLabels: Record<string, string> = { VERIFIED: "Verified", HYPOTHESIS: "Needs verification", UNKNOWN: "Unknown" };

function EvidenceRow({ item, leadId }: { item: Evidence; leadId: string }) {
  const host = URL.canParse(item.url) ? new URL(item.url).hostname.replace(/^www\./, "") : "Saved source";
  const prefix = item.observation.match(/^\[([^\]]+)\]\s+(.+?)\s+-\s+/);
  const heading = prefix ? topics[prefix[1]] ?? "Research excerpt" : "Saved observation";
  const description = prefix ? item.observation.slice(prefix[0].length) : item.observation;
  return (
    <details className="lead-source" open={item.confidence === "VERIFIED"}>
      <summary>
        <span className="lead-source-label"><strong>{heading}</strong><small>{host}</small></span>
        <span className="lead-confidence" data-level={item.confidence}>{confidenceLabels[item.confidence] ?? item.confidence}</span>
      </summary>
      <div className="lead-source-body">
        {prefix && <strong>{prefix[2]}</strong>}
        <p>{description}</p>
        <div><time dateTime={item.checkedAt}>Checked {new Date(item.checkedAt).toLocaleDateString()}</time><a href={item.url} target="_blank" rel="noreferrer">Original source <ArrowUpRight size={14} /></a>{item.confidence !== "VERIFIED" && <VerifyLeadSource leadId={leadId} evidenceId={item.id} />}</div>
      </div>
    </details>
  );
}

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireSession();
  const { id } = await params;
  const token = await sessionToken();
  const response = await fetch(BACKEND_URL + "/api/leads/" + encodeURIComponent(id), {
    headers: { Authorization: "Bearer " + token }, cache: "no-store",
  }).catch(() => null);
  if (response?.status === 404) notFound();
  const lead = response?.ok ? ((await response.json()) as { lead: Lead }).lead : null;
  if (!lead) return <div className="page-shell"><Link href="/pipeline" className="text-link"><ArrowLeft size={15} /> Back to pipeline</Link><p className="connection-notice" role="alert">Lead details could not load. Check the API and refresh.</p></div>;

  const evidence = [...lead.evidence].sort((a, b) =>
    Number(b.confidence === "VERIFIED") - Number(a.confidence === "VERIFIED") ||
    Date.parse(b.checkedAt) - Date.parse(a.checkedAt)
  );
  return (
    <div className="page-shell lead-detail lead-record">
      <Link href="/pipeline" className="lead-back text-link"><ArrowLeft size={16} /> Pipeline</Link>
      <header className="lead-record-header">
        <div>
          <span className="eyebrow">Company record</span>
          <h1>{lead.companyName}</h1>
          <div className="lead-record-meta">
            {lead.website ? <a href={lead.website} target="_blank" rel="noreferrer"><Globe2 size={15} />{lead.domain ?? "Company website"}<ArrowUpRight size={13} /></a> : <span>No website recorded</span>}
            <time dateTime={lead.discoveredAt}>Added {new Date(lead.discoveredAt).toLocaleDateString()}</time>
          </div>
        </div>
        <span className="lead-confidence lead-stage" data-stage={lead.status}>{statusLabels[lead.status] ?? lead.status}</span>
      </header>
      <nav className="lead-record-nav" aria-label="Lead record sections">
        <a href="#lead-review">Fit and review</a><a href="#lead-sources">Research</a><a href="#lead-outreach">Outreach</a>
      </nav>
      <div className="lead-detail-grid">
        <aside id="lead-review" className="panel lead-detail-panel lead-review-card">
          <h2>Fit and review</h2>
          <p>{lead.rationale ?? "Review the company’s sources before scoring or approving this lead."}</p>
          <LeadEvidenceChart score={lead.fitScore} evidence={evidence} />
          <LeadReviewSummary id={lead.id} reviewState={lead.reviewState} summary={lead.reviewSummary} />
          <Link href="/leads" className="text-link">Open lead review queue <ArrowUpRight size={15} /></Link>
        </aside>
        <section id="lead-sources" className="panel lead-detail-panel">
          <div className="lead-section-heading"><h2>Company research</h2><span><FileText size={15} /> {evidence.length} sources</span></div>
          {evidence.length ? evidence.map(item => <EvidenceRow key={item.id} item={item} leadId={lead.id} />) : <p>No evidence saved yet.</p>}
        </section>
      </div>
      <div id="lead-outreach" className="lead-outreach-section">
        {lead.domain && ["QUALIFIED", "APPROVED", "CONTACTED"].includes(lead.status) && <ApolloContacts leadId={lead.id} />}
        <OutreachDraft key={lead.id} evidence={evidence} leadId={lead.id} status={lead.status} targetIndustry={lead.targetIndustry} targetGeography={lead.targetGeography} />
      </div>
    </div>
  );
}
