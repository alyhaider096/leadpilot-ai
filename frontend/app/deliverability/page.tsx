import { PageHeading } from "@/components/ui";
import { EmailValidator } from "@/components/email-validator";

export default function DeliverabilityPage() {
  return (
    <div className="page-shell">
      <div className="topline">
        <span className="topline-label">WORKSPACE / DELIVERABILITY</span>
        <span className="topline-right">Email tools</span>
      </div>
      <PageHeading
        eyebrow="DELIVERABILITY"
        title="Check before you send."
        description="Validate an address format and confirm that its domain has mail exchange records."
      />
      <EmailValidator />
    </div>
  );
}
