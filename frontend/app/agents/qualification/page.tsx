import { PageHeading } from "@/components/ui";
import { QualificationForm } from "@/components/qualification-form";

export default function QualificationPage() {
  return (
    <div className="page-shell">
      <div className="topline">
        <span className="topline-label">WORKSPACE / AI TEAM / QUALIFICATION</span>
        <span className="topline-right">Local agent preview</span>
      </div>
      <PageHeading
        eyebrow="QUALIFICATION AGENT"
        title="See how a lead is scored."
        description="Enter target criteria and sourced company facts. The rules calculate fit; the local model explains the result. This preview does not save a lead."
      />
      <QualificationForm />
    </div>
  );
}
