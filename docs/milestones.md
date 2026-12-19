# LeadPilot AI — delivery checklist

This checklist tracks shipped behavior, not screens with demonstration data. Complete a milestone only after its acceptance scenarios pass.

## 0. Foundation — implemented

- [x] Next.js frontend, NestJS API, PostgreSQL/Prisma schema and local VS Code tasks.
- [x] Signup/login, organization membership, business profile, manual sourced leads, review statuses.
- [x] Qualification preview, email syntax/MX workflow, bounce classification preview, local Ollama adapter.

## 1. Public site and working CRM — in progress

- [x] Public dark landing page, signup/login visual update with locally rendered motion video and reduced-motion fallback, responsive private shell.
- [x] Authenticated overview with PostgreSQL lead counts and recent company queue; no hard-coded sales statistics.
- [x] Read-only pipeline board and company evidence detail based on organization-scoped lead records.
- [ ] Contacts, pipeline stages, lead detail, notes, tasks, activity timeline and audit events.
- [ ] PostgreSQL migration preserving current leads and tenant isolation tests.

## 2. Discovery and decision quality

- [x] Bounded OpenStreetMap pilot search for four cities and four business types; source review and manual save to CRM.
- [ ] Pilot market and permitted source adapter with a documented usage budget.
- [ ] Bounded search run, normalization, duplicate review, sourced website observations and partial failure states.
- [ ] Rule result plus optional Qwen extraction/explanation; owner review and measured shortlist quality.

## 3. Business knowledge and approved outreach

- [x] Agenryx public-site brief and a reviewable profile preset; no workspace data is overwritten automatically.
- [x] Approved-lead draft preview using a bounded local-model focus with deterministic fallback; no recipient or send action.
- [ ] Document upload, parsing, chunk provenance, retrieval and removal.
- [ ] Draft from selected offer and observed lead facts with citations and owner approval.
- [ ] Provider-independent campaign records, schedule and pending-recipient suppression check.

## 4. Mailbox and conversation operations

- [x] Gmail OAuth initiation/callback, one-time state, encrypted token record, and connection status; owner credentials and consent still required.
- [ ] OAuth mailbox connection, encrypted tokens, send job and provider event log.
- [ ] Reply sync and unified inbox; cancel follow-ups on reply, bounce, unsubscribe or manual block.
- [ ] Drafted responses, meeting suggestions, sending health and accurate analytics.

## 5. Measured learned qualification

- [ ] Curated reviewed lead labels, frozen train/test split and simple baseline.
- [ ] Trained classifier with precision/recall/F1 and calibration report.
- [ ] Rule/classifier disagreement view and examples of failures.
- [ ] Optional Hugging Face or cloud model only after comparative evaluation.

Do not present planned features as running in the UI, README or demonstration. Update status labels and acceptance evidence as each milestone ships.
