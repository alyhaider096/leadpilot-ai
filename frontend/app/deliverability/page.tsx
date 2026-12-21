import { IntegrationSummary } from "@/components/integration-summary";
import { PageHeading } from "@/components/ui";
import { EmailValidator } from "@/components/email-validator";
import { BounceAnalyzer } from "@/components/bounce-analyzer";

export default function DeliverabilityPage() {
  return (
    <div className="page-shell">
      <div className="topline">
        <span className="topline-label">WORKSPACE / DELIVERABILITY</span>
        <span className="topline-right">Email tools</span>
      </div>
      <PageHeading
        eyebrow="DELIVERABILITY"
        title="Understand email delivery."
        description="Check an address before sending, then interpret a delivery notification if the provider reports a problem."
      />
      <IntegrationSummary />
      <EmailValidator />
      <div className="section-header bounce-section-header">
        <div>
          <span className="eyebrow">AFTER A SEND</span>
          <h2>What happened to the message?</h2>
        </div>
      </div>
      <BounceAnalyzer />
    </div>
  );
}
