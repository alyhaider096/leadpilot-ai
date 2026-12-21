import { IntegrationSummary } from "@/components/integration-summary";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2, CircleDot, Clock3, Search } from "lucide-react";
import { SalesAnalytics, type SalesAnalyticsData } from "@/components/sales-analytics";
import { BACKEND_URL, requireSession, sessionToken } from "@/lib/session";

type Overview = { analytics?: SalesAnalyticsData; counts: { total: number; discovered: number; qualified: number; approved: number; rejected: number; contacted: number }; recent: { id: string; companyName: string; status: string; discoveredAt: string; sourceUrl: string }[] };

export default async function OverviewPage() {
  const account = await requireSession();
  const token = await sessionToken();
  let overview: Overview | null = null;
  try {
    const response = await fetch(`${BACKEND_URL}/api/overview`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (response.ok) overview = await response.json() as Overview;
  } catch { /* Display a clear unavailable state below. */ }
  const counts = overview?.counts;
  return <div className="page-shell crm-overview">
    <div className="topline"><span className="topline-label">WORKSPACE / OVERVIEW</span><span className="topline-right"><span className={`small-indicator ${overview ? "online" : "offline"}`} />{overview ? "Data connected" : "Data unavailable"}</span></div>
    <div className="crm-head"><div><span className="eyebrow">GOOD TO SEE YOU</span><h1>Make your next move clear.</h1><p>{account.organization.name} · A focused view of the businesses in your pipeline.</p></div><Link href="/leads" className="button button-primary">Review leads <ArrowUpRight size={17} /></Link></div>
    {!overview && <div className="connection-notice" role="alert">The CRM data could not load. Start the NestJS API and refresh this page.</div>}
    <IntegrationSummary />
    <section className="crm-metrics" aria-label="Pipeline counts">
      <div><span>TOTAL COMPANIES</span><strong>{counts?.total ?? "—"}</strong><small>Saved in your workspace</small><Search size={19} /></div>
      <div><span>IN REVIEW</span><strong>{counts?.discovered ?? "—"}</strong><small>Need a decision</small><Clock3 size={19} /></div>
      <div><span>APPROVED</span><strong>{counts?.approved ?? "—"}</strong><small>Accepted for next steps</small><CheckCircle2 size={19} /></div>
      <div><span>CONTACTED</span><strong>{counts?.contacted ?? "—"}</strong><small>Recorded contact stage</small><CircleDot size={19} /></div>
    </section>
    {overview?.analytics && <SalesAnalytics data={overview.analytics} counts={overview.counts} />}
    <section className="crm-overview-grid"><div className="panel crm-queue"><div className="crm-panel-head"><div><span className="eyebrow">RECENT RESEARCH</span><h2>Company queue</h2></div><Link href="/leads" className="text-link">All leads <ArrowRight size={15} /></Link></div>
      {overview && overview.recent.length === 0 ? <div className="empty-state"><strong>Your pipeline begins with one company.</strong><p>Save its website and a fact you observed. LeadPilot will keep the source beside your decision.</p><Link href="/leads" className="text-link">Add a sourced lead <ArrowRight size={15} /></Link></div> : <div>{overview?.recent.map((lead) => <div className="crm-company" key={lead.id}><div><strong>{lead.companyName}</strong><span>{new Date(lead.discoveredAt).toLocaleDateString()} · {lead.status.toLowerCase()}</span></div><a href={lead.sourceUrl} target="_blank" rel="noreferrer" aria-label={`Source for ${lead.companyName}`}><ArrowUpRight size={17} /></a></div>)}</div>}
    </div><aside className="panel crm-next"><span className="eyebrow">YOUR NEXT STEP</span><h2>Build a pipeline with context.</h2><p>Add a real company, keep its source evidence, and review whether it fits your business. Automated discovery and outreach will build on this CRM.</p><Link href="/settings" className="text-link">Refine your target profile <ArrowRight size={16} /></Link></aside></section>
  </div>;
}
