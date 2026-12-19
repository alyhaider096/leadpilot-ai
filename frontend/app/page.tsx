import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, CircleDot, Compass, Mail, ShieldCheck, Sparkles } from "lucide-react";

const steps = [
  { n: "01", title: "Describe your business", copy: "Give LeadPilot your offer, target markets, and the facts that make a prospect worth your time." },
  { n: "02", title: "Research with evidence", copy: "Review companies with source links, observed signals, and open questions in one clear queue." },
  { n: "03", title: "Move the conversation", copy: "Keep decisions, contacts, and next actions together as outreach and inbox tools are connected." },
];

export default function LandingPage() {
  return <div className="landing">
    <header className="landing-nav">
      <Link href="/" className="landing-brand"><span className="landing-brand-mark"><CircleDot size={20} /></span>LeadPilot<span>AI</span></Link>
      <nav aria-label="Public navigation"><a href="#how-it-works">How it works</a><a href="#workspace">Workspace</a><a href="#roadmap">Roadmap</a></nav>
      <div className="landing-nav-actions"><Link href="/login" className="landing-signin">Sign in</Link><Link href="/register" className="landing-pill">Get started <ArrowUpRight size={15} /></Link></div>
    </header>
    <main>
      <section className="landing-hero">
        <div className="landing-glow" aria-hidden="true" />
        <span className="landing-kicker"><Sparkles size={14} /> A clearer way to build your pipeline</span>
        <h1>Find the right businesses.<br /><span>Know why they fit.</span></h1>
        <p>LeadPilot brings prospect research, evidence, qualification, and your next sales action into one calm workspace. Start with your business profile and build a pipeline you can trust.</p>
        <div className="landing-hero-actions"><Link href="/register" className="landing-cta">Create your workspace <ArrowRight size={17} /></Link><a href="#how-it-works" className="landing-secondary">See how it works <ArrowUpRight size={16} /></a></div>
        <div className="landing-proof"><span><Check size={14} /> Private business workspace</span><span><Check size={14} /> Source-first lead review</span><span><Check size={14} /> Local AI option</span></div>
        <div className="landing-preview" id="workspace" aria-label="Preview of LeadPilot workspace">
          <div className="preview-side"><div className="preview-logo">◉ <strong>LeadPilot</strong></div><div className="preview-active">▦ &nbsp; Overview</div><div>⌕ &nbsp; Leads</div><div>✧ &nbsp; AI team</div><div>⚙ &nbsp; Settings</div><div className="preview-side-foot">Your private workspace</div></div>
          <div className="preview-main"><div className="preview-top"><span>WORKSPACE / OVERVIEW</span><span><i /> API connected</span></div><div className="preview-title"><div><small>YOUR PIPELINE</small><h2>See what needs your attention.</h2><p>Every number reflects your own workspace.</p></div><div className="preview-action">Review leads ↗</div></div><div className="preview-metrics"><div><small>RESEARCHED</small><strong>—</strong><span>Companies with sources</span></div><div><small>IN REVIEW</small><strong>—</strong><span>Awaiting your decision</span></div><div><small>APPROVED</small><strong>—</strong><span>Ready for next steps</span></div></div><div className="preview-queue"><span>REVIEW QUEUE</span><div><b>Company research</b><em>Source evidence</em><em>Fit decision</em></div><p>Your researched companies will appear here.</p></div></div>
        </div>
        <p className="preview-caption">Illustrative interface. Counts and lead records appear only after you add them.</p>
      </section>
      <section className="landing-section" id="how-it-works"><div className="landing-section-heading"><span>THE WORKFLOW</span><h2>From your offer to a focused pipeline.</h2><p>A practical path for business development, with evidence visible at every decision.</p></div><div className="landing-steps">{steps.map((step) => <article key={step.n}><span>{step.n}</span><h3>{step.title}</h3><p>{step.copy}</p></article>)}</div></section>
      <section className="landing-feature" id="roadmap"><div className="landing-feature-copy"><span>BUILT FOR REAL WORK</span><h2>A CRM with the context behind every lead.</h2><p>Save companies, record what you found, and approve or reject them in a private workspace. Discovery, document-grounded outreach, and inbox automation are the next connected modules.</p><Link href="/register">Start with your first lead <ArrowRight size={17} /></Link></div><div className="landing-feature-grid"><div><Compass size={22} /><strong>Research</strong><span>Source links and observed facts</span></div><div><ShieldCheck size={22} /><strong>Decide</strong><span>Reviewable fit decisions</span></div><div><Mail size={22} /><strong>Follow through</strong><span>Outreach and replies on the roadmap</span></div></div></section>
    </main><footer className="landing-footer"><span>◉ LeadPilot AI</span><span>Built for thoughtful business development.</span><Link href="/login">Sign in <ArrowUpRight size={14} /></Link></footer>
  </div>;
}
