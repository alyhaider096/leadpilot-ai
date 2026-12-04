import type { ReactNode } from "react";

export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action && <div className="heading-action">{action}</div>}
    </div>
  );
}

export function StatusBadge({ status }: { status: "active" | "planned" }) {
  return (
    <span className={`status-badge status-${status}`}>
      <span className="status-dot" />
      {status === "active" ? "Active" : "Planned"}
    </span>
  );
}

export function ConnectionNotice({ connected }: { connected: boolean }) {
  if (connected) return null;
  return (
    <div className="connection-notice" role="status">
      <strong>Backend is offline</strong>
      <span>
        Start the NestJS API on port 3000 to load live agent data and validate
        emails.
      </span>
    </div>
  );
}
