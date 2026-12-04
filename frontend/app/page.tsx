import Link from "next/link";
import {
  ArrowUpRight,
  Bot,
  CircleCheck,
  Compass,
  MailCheck,
  Search,
  ShieldCheck,
} from "lucide-react";
import { ConnectionNotice } from "@/components/ui";
import { getAgentProfiles } from "@/lib/backend";

export default async function OverviewPage() {
  const { profiles, connected } = await getAgentProfiles();
  const active = profiles.filter(
    (profile) => profile.status === "active",
  ).length;
  const planned = profiles.filter(
    (profile) => profile.status === "planned",
  ).length;

  return (
    <div className="page-shell">
      <div className="topline">
        <span className="topline-label">WORKSPACE OVERVIEW</span>
        <span className="topline-right">
          <span
            className={`small-indicator ${connected ? "online" : "offline"}`}
          />
          {connected ? "API connected" : "API offline"}
        </span>
      </div>
      <div className="overview-greeting">
        <div>
          <span className="eyebrow">GOOD TO SEE YOU</span>
          <h1>Your pipeline starts with the right leads.</h1>
          <p>
            Research, qualify, and review prospects in one place. Here is what
            is ready today.
          </p>
        </div>
      </div>
      <ConnectionNotice connected={connected} />

      <section className="hero-card" aria-labelledby="hero-title">
        <div className="hero-copy">
          <div className="hero-kicker">
            <Compass size={16} /> LEAD DISCOVERY
          </div>
          <h2 id="hero-title">Find companies that actually fit.</h2>
          <p>
            Define your ideal customer, search trusted sources, and see the
            evidence behind every recommended lead.
          </p>
          <Link href="/leads" className="button button-light">
            View discovery plan <ArrowUpRight size={17} />
          </Link>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="orbit orbit-three" />
          <div className="orbit-center">
            <Search size={28} />
          </div>
          <div className="orbit-chip chip-one">
            <span className="chip-dot" /> Company fit
          </div>
          <div className="orbit-chip chip-two">
            <span className="chip-dot" /> Source evidence
          </div>
          <div className="orbit-chip chip-three">
            <span className="chip-dot" /> Human review
          </div>
        </div>
      </section>

      <div className="section-header">
        <div>
          <span className="eyebrow">AT A GLANCE</span>
          <h2>System status</h2>
        </div>
        <Link href="/agents" className="text-link">
          View AI team <ArrowUpRight size={16} />
        </Link>
      </div>
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon teal">
            <Bot size={22} />
          </div>
          <span className="stat-label">Active workflows</span>
          <strong>{connected ? active : "—"}</strong>
          <span className="stat-foot">From your backend</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon blue">
            <Compass size={22} />
          </div>
          <span className="stat-label">Planned agents</span>
          <strong>{connected ? planned : "—"}</strong>
          <span className="stat-foot">Awaiting implementation</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon violet">
            <MailCheck size={22} />
          </div>
          <span className="stat-label">Email validation</span>
          <strong className="stat-word">
            {connected ? "Ready" : "Offline"}
          </strong>
          <span className="stat-foot">Syntax and domain MX checks</span>
        </div>
      </div>

      <div className="overview-bottom">
        <section className="panel next-steps">
          <div className="panel-header">
            <div>
              <span className="eyebrow">BUILD PATH</span>
              <h2>What comes next</h2>
            </div>
          </div>
          <div className="step-row">
            <div className="step-icon done">
              <CircleCheck size={20} />
            </div>
            <div>
              <strong>Verify email domains</strong>
              <span>Validation workflow is available now.</span>
            </div>
            <span className="step-tag done-tag">Ready</span>
          </div>
          <div className="step-row">
            <div className="step-icon">
              <Search size={20} />
            </div>
            <div>
              <strong>Connect a lead source</strong>
              <span>
                Search companies and decision makers using an authorized data
                provider.
              </span>
            </div>
            <span className="step-tag">Next</span>
          </div>
          <div className="step-row">
            <div className="step-icon">
              <ShieldCheck size={20} />
            </div>
            <div>
              <strong>Review qualified leads</strong>
              <span>Score fit, show sources, and approve before outreach.</span>
            </div>
            <span className="step-tag">Planned</span>
          </div>
        </section>
        <section className="panel quick-action">
          <div className="quick-action-icon">
            <MailCheck size={24} />
          </div>
          <span className="eyebrow">AVAILABLE TOOL</span>
          <h2>Check an email address</h2>
          <p>
            Test syntax and recipient domain mail records before adding a
            contact.
          </p>
          <Link href="/deliverability" className="button button-primary">
            Open validator <ArrowUpRight size={17} />
          </Link>
        </section>
      </div>
    </div>
  );
}
