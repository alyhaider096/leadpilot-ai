# LeadPilot AI — technical design and API map

## Runtime boundaries

Next.js 16/React 19/TypeScript renders the public site and authenticated CRM. Next route handlers own the HTTP-only session cookie and proxy authenticated calls. NestJS owns authorization, business logic, agents, providers, and Prisma. PostgreSQL stores organization data. Redis/BullMQ is introduced with scheduled discovery and email jobs, not required for basic CRM. The running LangGraph implementation is TypeScript in NestJS; a Python service is optional only for a later classifier if evaluation warrants it. Never send PostgreSQL or provider credentials to browser JavaScript.

## Data ownership and migrations

Existing `User`, `Membership`, `Organization`, `BusinessProfile`, `Lead`, and `LeadEvidence` remain intact. Add tables incrementally: `Contact` and contact source; `LeadActivity`, `LeadNote`, `LeadTask` and stage history; `DiscoveryRun` and provider result; `AgentRun` and decision snapshot; `KnowledgeDocument` and chunks; `Campaign`, message version, approval, recipient, send attempt and provider event; `MailboxConnection`, inbox thread/message; `Suppression`; and `AuditEvent`. Give each customer-owned row an `organizationId`, indexes for list screens, and foreign keys. Backfill existing lead statuses into a new pipeline mapping without deleting rows. A contact is linked to a company; unknown contacts are allowed. Each mutable decision records actor, timestamp and previous/new state. Store sensitive OAuth tokens and optional cloud-model keys encrypted on the server.

## Existing and proposed HTTP interfaces

Existing routes: `/api/auth/*`, `GET/PUT /api/business-profile`, `GET/POST /api/leads`, `GET/PATCH /api/leads/:id`, `/api/agents/*`, `/api/email-validation/validate`, and `/api/bounce-detection/classify`. Preserve their responses for the current frontend.

The pilot now also exposes `POST /api/discovery/search` for bounded OpenStreetMap candidates, `POST /api/outreach/leads/:id/draft` for an approved-lead draft preview, and `GET /api/mailbox/status`, `POST /api/mailbox/google/start`, and the Gmail OAuth callback. Public map data is not automatically saved. The callback uses a one-time state tied to the initiating user and organization; refresh tokens are encrypted at rest. No Gmail send or read job is active.

| Planned interface | Purpose |
| --- | --- |
| `GET /api/overview` | Real organization-scoped counts and recent activity. |
| `GET/POST /api/contacts`, `GET/PATCH /api/contacts/:id` | Sourced people and contact routes. |
| `GET/POST /api/leads/:id/activities`, `/notes`, `/tasks` | CRM timeline and next actions. |
| `GET/POST /api/discovery-runs`, `GET /api/discovery-runs/:id` | Bounded source search, status and review results. |
| `GET/POST /api/documents`, `GET/DELETE /api/documents/:id` | Business knowledge with parse and retrieval status. |
| `GET/POST /api/campaigns`, `GET/PATCH /api/campaigns/:id` | Audience, draft and approval lifecycle. |
| `GET /api/inbox/threads`, `GET /api/inbox/threads/:id` | Authorized conversation and suggested next action. |
| `GET /api/analytics` | Time-filtered observed funnel metrics. |

All write requests validate shape and length. List routes paginate and filter by verified organization membership. Route handlers return consistent validation/provider errors without leaking tokens or private source content. Use idempotency keys for external sends and provider webhooks.

## Agent and provider flow

Discovery graph: validate ideal customer profile → choose bounded queries → provider adapter → normalize/deduplicate → inspect permitted sources → extract structured observations → rule score → optional Qwen explanation → review queue. A node records input source, output schema, duration, model/version, cost and failure. Stop on missing credentials, provider errors or budget exhaustion; return partial reviewable results with an error state. Provider adapters define search input, normalized company fields, provenance and usage limits. Start with one provider selected for the pilot market; do not assume one provider supplies verified contacts.

Outreach graph: approved lead/contact → retrieve relevant business passages → draft with citation IDs → validate factual claims and suppression → owner approves exact recipient/content → queue send. Worker rechecks the latest state immediately before provider call. Gmail OAuth, watch/history sync, renewal, retries and reconciliation are separate mailbox modules. Replies stop follow-ups, bounce events update suppression only when evidence supports it, and ambiguous sends require reconciliation. Log the provider's accepted/sent/delivered states separately.

## Quality and security gates

Tests cover two-organization isolation on every new API, schema validation, migrations with existing rows, source and duplicate preservation, agent fallback when Ollama is offline, bounded provider failure, dashboard aggregates, task and stage history, approval changes, send idempotency, suppression, and reply cancellation. Use a labeled evaluation set for classifier work; compare with a simple baseline, show disagreements, and publish limitations. Record costs and rate limits per workspace. Rotate and revoke connections without losing CRM records.
