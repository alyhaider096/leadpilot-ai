import { Bot, ShieldCheck, SlidersHorizontal, Wrench } from "lucide-react";
import { ConnectionNotice, PageHeading, StatusBadge } from "@/components/ui";
import { getAgentProfiles } from "@/lib/backend";

function label(id: string) {
  return id
    .split("_")
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(" ");
}

export default async function AgentsPage() {
  const { profiles, connected } = await getAgentProfiles();
  const active = profiles.filter((profile) => profile.status === "active");
  const planned = profiles.filter((profile) => profile.status === "planned");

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
              <h2>Active workflow</h2>
            </div>
            <span className="count-label">{active.length} agent</span>
          </div>
          <div className="agent-grid">
            {active.map((profile) => (
              <article className="agent-card active-card" key={profile.id}>
                <div className="agent-card-top">
                  <div className="agent-avatar">
                    <Bot size={22} />
                  </div>
                  <StatusBadge status={profile.status} />
                </div>
                <h3>{label(profile.id)}</h3>
                <p>{profile.purpose}</p>
                <div className="agent-meta">
                  <div>
                    <Wrench size={16} /> {profile.allowedTools.length} tools
                  </div>
                  <div>
                    <SlidersHorizontal size={16} /> {profile.maxSteps} max steps
                  </div>
                </div>
                <div className="agent-model">
                  <span>MODEL</span>
                  <strong>
                    {profile.model?.name ?? "Deterministic checks"}
                  </strong>
                </div>
              </article>
            ))}
          </div>
          <div className="section-header planned-header">
            <div>
              <span className="eyebrow">ON THE ROADMAP</span>
              <h2>Planned agents</h2>
            </div>
            <span className="count-label">{planned.length} agents</span>
          </div>
          <div className="agent-grid">
            {planned.map((profile) => (
              <article className="agent-card" key={profile.id}>
                <div className="agent-card-top">
                  <div className="agent-avatar">
                    <Bot size={22} />
                  </div>
                  <StatusBadge status={profile.status} />
                </div>
                <h3>{label(profile.id)}</h3>
                <p>{profile.purpose}</p>
                <div className="agent-meta">
                  <div>
                    <Wrench size={16} /> {profile.allowedTools.length} tools
                  </div>
                  <div>
                    <SlidersHorizontal size={16} /> {profile.maxSteps} max steps
                  </div>
                </div>
                <div className="agent-model">
                  <span>STARTING MODEL</span>
                  <strong>{profile.model?.name ?? "Rules only"}</strong>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
