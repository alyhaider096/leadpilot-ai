import { KeyRound, Server, ShieldCheck } from "lucide-react";
import { PageHeading } from "@/components/ui";

export default function SettingsPage() {
  return (
    <div className="page-shell">
      <div className="topline">
        <span className="topline-label">WORKSPACE / SETTINGS</span>
        <span className="topline-right">Configuration</span>
      </div>
      <PageHeading
        eyebrow="SETTINGS"
        title="Connect your workspace."
        description="Model choice, data access, and business details will live here as the backend modules become available."
      />
      <div className="settings-grid">
        <div className="panel setting-card">
          <div className="setting-icon">
            <Server size={24} />
          </div>
          <span className="eyebrow">CURRENT DEFAULT</span>
          <h2>Local model</h2>
          <p>
            Agent profiles currently specify Ollama Qwen3 4B Instruct. Only the
            deterministic email verification workflow is active today.
          </p>
          <span className="setting-state">Configured in backend</span>
        </div>
        <div className="panel setting-card">
          <div className="setting-icon">
            <KeyRound size={24} />
          </div>
          <span className="eyebrow">PLANNED</span>
          <h2>OpenAI or Claude key</h2>
          <p>
            A secure connection form will send your key to the backend for
            encrypted storage. Keys will never be stored in the browser.
          </p>
          <span className="setting-state">Not available yet</span>
        </div>
        <div className="panel setting-card">
          <div className="setting-icon">
            <ShieldCheck size={24} />
          </div>
          <span className="eyebrow">PLANNED</span>
          <h2>Lead data provider</h2>
          <p>
            Company and contact discovery will require an authorized data
            provider connection, separate from the model provider.
          </p>
          <span className="setting-state">Not connected</span>
        </div>
      </div>
    </div>
  );
}
