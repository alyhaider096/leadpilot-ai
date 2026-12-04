import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Database,
  Search,
  UserRoundCheck,
} from "lucide-react";
import Link from "next/link";
import { PageHeading } from "@/components/ui";

const stages = [
  {
    icon: Building2,
    title: "Define the ideal customer",
    description:
      "Capture what the business sells, target industries, locations, company size, buyer roles, and exclusions.",
  },
  {
    icon: Database,
    title: "Discover real companies",
    description:
      "Query a connected lead data provider and retain each source and search filter.",
  },
  {
    icon: UserRoundCheck,
    title: "Qualify and review",
    description:
      "Check company fit, find a relevant person, and show evidence before any outreach is approved.",
  },
];

export default function LeadsPage() {
  return (
    <div className="page-shell">
      <div className="topline">
        <span className="topline-label">WORKSPACE / LEADS</span>
        <span className="topline-right">Discovery workspace</span>
      </div>
      <PageHeading
        eyebrow="LEAD DISCOVERY"
        title="Find the right businesses."
        description="Start with what your business sells, then research companies with evidence of a real opportunity. Here is one Agenryx Lab example."
      />
      <div className="lead-banner">
        <div className="lead-banner-icon">
          <Search size={25} />
        </div>
        <div>
          <span className="eyebrow">NEXT MODULE</span>
          <h2>Live discovery needs a data source</h2>
          <p>
            This page shows a researched example, not an automated lead list.
            Company search and deeper opportunity checks are the next backend milestone.
          </p>
        </div>
      </div>
      <div className="section-header">
        <div>
          <span className="eyebrow">HOW IT WILL WORK</span>
          <h2>From target to shortlist</h2>
        </div>
      </div>
      <div className="stage-grid">
        {stages.map((stage, index) => (
          <div className="stage-card" key={stage.title}>
            <div className="stage-top">
              <span className="stage-number">0{index + 1}</span>
              <stage.icon size={23} />
            </div>
            <h3>{stage.title}</h3>
            <p>{stage.description}</p>
          </div>
        ))}
      </div>
      <div className="section-header example-heading">
        <div>
          <span className="eyebrow">WORKED EXAMPLE</span>
          <h2>Finding a lead for Agenryx Lab</h2>
        </div>
        <span className="count-label">Research example · 4 Dec 2026</span>
      </div>
      <div className="lead-example-grid">
        <section className="panel lead-example-card">
          <span className="eyebrow">THE BUSINESS AND OFFER</span>
          <h3>Agenryx Lab</h3>
          <p>
            Agenryx builds AI receptionists and connected booking workflows for
            appointment-based teams. This example explores dental clinics in
            Dubai as one possible customer segment.
          </p>
          <dl className="lead-example-facts">
            <dt>Offer</dt><dd>AI receptionist, enquiry qualification and booking handoff</dd>
            <dt>Example target</dt><dd>Dubai dental clinics with a meaningful, observable appointment-flow gap</dd>
            <dt>Search</dt><dd>Discover clinics → inspect official sites → check demand and contact path</dd>
          </dl>
          <a className="text-link" href="https://www.agenryxlab.com/solutions/ai-receptionist" target="_blank" rel="noreferrer">
            View Agenryx offer <ArrowUpRight size={16} />
          </a>
        </section>
        <section className="panel lead-example-card">
          <div className="lead-example-top">
            <span className="eyebrow">ONE RESEARCH CANDIDATE</span>
            <span className="lead-hold">HOLD · NEEDS REVIEW</span>
          </div>
          <h3>KERVA Dental Clinic</h3>
          <p>
            Its official Dubai site says appointment requests are confirmed by
            phone or WhatsApp and that submitting the form does not reserve a
            time slot. This supports a question about the booking workflow,
            not a claim that the clinic is losing patients.
          </p>
          <dl className="lead-example-facts">
            <dt>Observed</dt><dd>Dubai location, dental services, appointment-request form and public contact route</dd>
            <dt>Unknown</dt><dd>Demand, independent ownership, decision maker, response delay and outreach eligibility</dd>
            <dt>Decision</dt><dd>Keep in research. Do not score as an accepted lead or draft outreach yet.</dd>
          </dl>
          <a className="text-link" href="https://kerva.net/" target="_blank" rel="noreferrer">
            Inspect source <ArrowUpRight size={16} />
          </a>
        </section>
      </div>
      <div className="lead-principle">
        <CheckCircle2 size={21} />
        <div>
          <strong>Company fit is only the first check.</strong>
          <span>
            The current qualification preview scores industry and geography.
            Agenryx also needs evidence of demand, an operational gap,
            contactability and a relevant solution before a lead is accepted.
          </span>
        </div>
        <Link href="/agents/qualification" className="text-link">
          Try basic fit scoring <ArrowUpRight size={16} />
        </Link>
      </div>
    </div>
  );
}
