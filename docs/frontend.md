# LeadPilot frontend direction

Use a separate `frontend/` Next.js App Router application with React and TypeScript. HTML is the semantic output of React components; CSS is the styling language. Use Tailwind CSS and a small component set for the application shell, forms, tables, dialogs, and accessible controls. Avoid mixing Bootstrap and Tailwind in one interface because they would compete over component and spacing conventions.

This direction draws on the operational dashboard principles in the Obsidian vault at `D:\my-brain`: dense but readable screens, visible statuses and ownership, real data instead of invented metrics, meaningful empty and error states, keyboard access, and calm motion. The vault's Agenryx colors and WhatsApp receptionist branding belong to those products and should not be copied into LeadPilot.

## Proposed navigation

1. Overview: work needing attention, recent activity, and real campaign outcomes.
2. AI Team: agent roles, current status, recent runs, parameters, failures, and approvals.
3. Leads: research results, qualification, contact records, and provenance.
4. Campaigns: draft review, approval, sending limits, and progress.
5. Inbox: complete conversations, reply suggestions, and human handoff.
6. Meetings: proposed slots, booked meetings, and follow-ups.
7. Deliverability: domain setup, validation, bounces, suppression, and sender health.
8. Settings: business profile, integrations, and organization access.

Start by connecting the AI Team page to the existing `GET /api/agents/profiles` endpoint and an email-validation form to `POST /api/email-validation/validate`. Future pages should wait for real authentication and tenant-scoped APIs before showing customer data. A compact sidebar, near-white workspace, restrained dark ink and teal accents, and clear semantic status colors are a proposed LeadPilot identity to validate in a visual design pass.
