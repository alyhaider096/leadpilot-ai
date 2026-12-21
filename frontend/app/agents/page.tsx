import Link from "next/link";
import { Bot, Cpu, ShieldCheck, SlidersHorizontal, Wrench } from "lucide-react";
import { ConnectionNotice, PageHeading, StatusBadge } from "@/components/ui";
import { AgentProfile, getAgentProfiles, getLocalModelStatus } from "@/lib/backend";

function label(id: string) {
  return id
    .split("_")
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(" ");
}

function AgentCard({ profile }: { profile: AgentProfile }) {
  return (
    <article className={`agent-card ${profile.status === "active" ? "active-card" : ""}`}>
      <div className="agent-card-top">
        <div className="agent-avatar"><Bot size={22} /></div>
        <StatusBadge status={profile.status} />
      </div>
      <h3>{label(profile.id)}</h3>
      <p>{profile.purpose}</p>
      <div className="agent-meta">
        <div><Wrench size={16} /> {profile.allowedTools.length} tools</div>
        <div><SlidersHorizontal size={16} /> {profile.maxSteps} max steps</div>
      </div>
      <div className="agent-model">
        <span>{profile.status === "active" ? "MODEL" : "STARTING MODEL"}</span>
        <strong>{profile.model?.name ?? "Rules only"}</strong>
      </div>
      {profile.id === "research" && <Link className="agent-demo-link" href="/discovery">Find companies</Link>}
      {profile.id === "qualification" && <Link className="agent-demo-link" href="/agents/qualification">Try qualification</Link>}
      <details className="agent-details">
        <summary>Logic, output and access</summary>
        <dl>
          <dt>Input</dt><dd>{profile.inputs.join(", ")}</dd>
          <dt>Decision logic</dt><dd>{profile.logic}</dd>
          <dt>Result</dt><dd>{profile.output}</dd>
          <dt>Data access</dt><dd>{profile.dataAccess.join(", ")}</dd>
          <dt>Allowed tools</dt><dd>{profile.allowedTools.map(label).join(", ")}</dd>
          <dt>Human approval</dt><dd>{profile.requiresApproval ? "Required before external action" : "No external action in this role"}</dd>
          {profile.model && <><dt>Model parameters</dt><dd>{profile.model.parameterCountB}B parameters · {profile.model.numCtx.toLocaleString()} context · {profile.model.maxOutputTokens} output tokens · temperature {profile.model.temperature} · top-p {profile.model.topP} · {profile.model.timeoutMs / 1000}s timeout</dd></>}
        </dl>
      </details>
    </article>
  );
}

export default async function AgentsPage() {
  const [{ profiles, connected }, localModel] = await Promise.all([
    getAgentProfiles(),
    getLocalModelStatus(),
  ]);
  const active = profiles.filter((profile) => profile.status === "active");
  const planned = profiles.filter((profile) => profile.status === "planned");
  const coreIds = ["orchestrator", "research", "qualification", "outreach", "conversation", "meeting", "crm_intelligence"];
  const core = coreIds.map((id) => profiles.find((profile) => profile.id === id)).filter((profile): profile is AgentProfile => Boolean(profile));

  return (
    <div className="page-shell">
      <div className="topline">
        <span className="topline-label">WORKSPACE / AI TEAM</span>
        <span className="topline-right">Agent directory</span>
      </div>
      <PageHeading
        eyebrow="YOUR AI TEAM"
        title="Clear roles. Visible boundaries."
        description="See what each agent does, which tools it may use, and whether its workflow is running yet."
      />
      <ConnectionNotice connected={connected} />
      <div className="info-strip">
        <ShieldCheck size={19} />
        <span>
          Profiles describe the intended workflow. An agent marked Planned is
          not processing work yet.
        </span>
      </div>
      {connected && <div className="info-strip model-strip"><Cpu size={19} /><span>Local Ollama: {localModel?.chat.installed ? `${localModel.chat.model} ready` : "chat model unavailable"} .</span></div>}
      {connected && <section className="agent-flow-panel" aria-label="Seven core agent roles"><div className="agent-flow-head"><span className="eyebrow">LEAD TO MEETING</span><h2>Seven roles, one visible handoff.</h2><p>The status of each role reflects the actual backend. Planned roles do not run automatically yet.</p></div><div className="agent-flow-steps">{core.map((profile, index) => <div className="agent-flow-step" key={profile.id}><span>{String(index + 1).padStart(2, "0")}</span><strong>{label(profile.id)}</strong><small>{profile.status}</small></div>)}</div></section>}
      {!connected ? (
        <div className="empty-panel">
          <Bot size={26} />
          <h2>Agent directory unavailable</h2>
          <p>Start the backend to see the current agent profiles.</p>
        </div>
      ) : (
        <>
          <div className="section-header">
            <div>
              <span className="eyebrow">WORKING NOW</span>
              <h2>Active workflows</h2>
            </div>
            <span className="count-label">{active.length} {active.length === 1 ? "agent" : "agents"}</span>
          </div>
          <div className="agent-grid">
            {active.map((profile) => <AgentCard profile={profile} key={profile.id} />)}
          </div>
          <div className="section-header planned-header">
            <div>
              <span className="eyebrow">ON THE ROADMAP</span>
              <h2>Planned agents</h2>
            </div>
            <span className="count-label">{planned.length} agents</span>
          </div>
          <div className="agent-grid">
            {planned.map((profile) => <AgentCard profile={profile} key={profile.id} />)}
          </div>
        </>
      )}
    </div>
  );
}
