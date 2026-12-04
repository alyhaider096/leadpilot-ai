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
        description="Lead search will turn your ideal customer profile into a reviewable shortlist backed by sources."
      />
      <div className="lead-banner">
        <div className="lead-banner-icon">
          <Search size={25} />
        </div>
        <div>
          <span className="eyebrow">NEXT MODULE</span>
          <h2>Live discovery needs a data source</h2>
          <p>
            There are no sample leads here. The company search, qualification,
            and contact discovery APIs are the next backend milestone.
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
      <div className="lead-principle">
        <CheckCircle2 size={21} />
        <div>
          <strong>Every lead should explain itself.</strong>
          <span>
            The review screen will show fit criteria, company URL, research
            notes, contact status, and what remains uncertain.
          </span>
        </div>
        <Link href="/agents" className="text-link">
          See research agent <ArrowUpRight size={16} />
        </Link>
      </div>
    </div>
  );
}
