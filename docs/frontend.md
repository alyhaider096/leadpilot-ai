# LeadPilot frontend

The `frontend/` directory is a Next.js App Router application with React, TypeScript, and Tailwind CSS. HTML is the semantic output of React components; CSS handles the app shell and responsive layout. Bootstrap is not used.

This direction draws on the operational dashboard principles in the Obsidian vault at `D:\my-brain`: dense but readable screens, visible statuses and ownership, real data instead of invented metrics, meaningful empty and error states, keyboard access, and calm motion. The vault's Agenryx colors and WhatsApp receptionist branding belong to those products and should not be copied into LeadPilot.

## Current navigation

1. Overview: live agent counts, backend connection status, and next build steps.
2. Leads: an authenticated workspace for manually saved companies, source evidence, and approval or rejection; live lead search is not connected yet.
3. AI Team: live profiles from `GET /api/agents/profiles` with status, logic, output, access, and model parameters. The qualification page accepts manual sourced facts for a local-model preview.
4. Deliverability: working syntax/MX check and a submitted-notification bounce preview; no mailbox event feed yet.
5. Settings: authenticated business profile editing, current model default, and planned provider connections, without a key entry form yet.

The Next.js server reads agent profiles directly from the NestJS backend. Forms call Next.js route handlers, which forward requests to NestJS. Authentication uses an HTTP-only session cookie; business profiles and leads use tenant-scoped backend APIs. The browser never receives a database URL, provider credentials, or the JWT. The interface uses a compact sidebar, near-white workspace, dark ink and teal accents, readable statuses, and responsive layouts.
