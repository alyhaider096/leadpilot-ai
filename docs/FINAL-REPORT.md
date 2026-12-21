# LeadPilot AI

**Final Project Report**

**Prepared by Ali Haider**

**Roll number 242753**

## Introduction

LeadPilot AI is a full stack CRM for business development. A business defines who it wants to reach and what it offers. LeadPilot finds relevant companies, preserves public source evidence, scores their fit, and helps write an outreach email for review. The CRM keeps research, messages, replies and meetings with the company record.

The pilot workspace is Agenryx Lab. A typical search targets dental clinics in Manchester. A published referral form may suggest a callback workflow. A dental marketing agency’s case study may suggest a reporting partnership. The sales team reviews those opportunities, checks the evidence, and chooses what to offer.

## Project objectives

- Find companies through a controlled search by industry, city, region, and country.
- Explain lead fit from saved criteria and public source evidence.
- Draft company-specific messages with a local language model and keep sending under user approval.
- Record outreach, replies and meeting invitations in one workspace.
- Report real pipeline counts and known lead countries from PostgreSQL.

## Contents

| Page | Section |
| --- | --- |
| 2 | Technology stack, agent workflow, and Redis usage |
| 3 | PostgreSQL schema and pgAdmin |
| 4 | Test results and completion status |

---

# Architecture and technology stack

| Layer | Technology | Role in LeadPilot |
| --- | --- | --- |
| Web UI | Next.js App Router, React, TypeScript, CSS | Login, workspace, Discovery, lead review, drafts, agents, Settings, and analytics |
| Backend | NestJS, TypeScript, Zod and class-validator | Authenticated API, validation, CRM rules, provider adapters, and approved sends |
| Storage | PostgreSQL 18.3 and Prisma | Workspace data, evidence, encrypted provider credentials, outreach, and migration history |
| Authentication | Argon2id, JWT, HTTP-only cookie | Password hashing, signed-in sessions, and organization-level access |
| Agents | LangGraph.js and Ollama Qwen3 4B Instruct | Research-to-qualification coordination, email syntax and MX graph, and local writing |
| Data providers | Tavily, OpenStreetMap, optional Apollo | Web and map discovery, cited research, and on-demand decision-maker search |
| Mail and meetings | Zoho OAuth, user-provided Google Meet link | Review and send an individual message or a meeting confirmation |
| Analytics | PostgreSQL counts and SVG world geometry | Country, pipeline, drafts, accepted sends, recorded replies, and recorded meetings |

## How the parts work together

1. Next.js forwards an authenticated request to NestJS. The API checks workspace membership before looking up CRM data.
2. Tavily finds companies and gathers public evidence. A LangGraph action adds research before scoring a selected lead. Rules calculate the score and Qwen can explain it.
3. After approval, the outreach flow uses a selected evidence quote and the proposed offer to write a draft. Qwen runs locally, with a template fallback. OpenAI is optional. This flow does not use an embedding model.
4. The email check graph validates syntax and domain mail records. A human reviews the saved recipient and message before Zoho dispatch. An opt-out prevents future sends to that recipient in the workspace.

## Redis and background jobs

**Redis is not used at runtime.** The repository lists BullMQ and ioredis as dependencies. The application has no active Redis client, job queue, or background worker. Provider requests run on demand with bounds and timeouts. PostgreSQL stores durable records. A queue is future work for large searches, campaigns, and mailbox synchronization.

---

# PostgreSQL and pgAdmin

The pilot runs PostgreSQL **18.3** on **localhost:5432**. The database is **leadpilot_ai**, the application role is **leadpilot_app**, and Prisma uses the **public** schema. The local database reported **eight applied migrations** during verification.

**pgAdmin 4** is a graphical tool for inspecting PostgreSQL. Connect to the local server, then expand **Databases → leadpilot_ai → Schemas → public → Tables**. Select a table to inspect its columns or view rows. Use the Query Tool to list tables and check counts. The app connects through Prisma. pgAdmin does not need to be open for LeadPilot to run.

| Table | What it stores |
| --- | --- |
| User | Account email and Argon2id password hash |
| Organization | Business workspace |
| Membership | User access and organization role |
| BusinessProfile | Offer, markets, industries, buyer roles, and exclusions |
| Lead | Company, domain, review status, fit score, and rationale |
| LeadEvidence | Cited observations with confidence and checked time |
| LeadFlow | Draft message, send state, reply, and recorded meeting time |
| MailboxConnection | Connected provider and encrypted OAuth refresh token |
| MailboxOAuthState | Expiring state for mailbox authorization |
| ProviderKey | Encrypted workspace credentials for Tavily, OpenAI, or Apollo |
| SuppressedRecipient | Workspace opt-outs checked before a send |
| MeetingInvite | Reviewed invitation text and provider acceptance state |
| _prisma_migrations | Prisma’s migration history |

## Database relationships

Users join workspaces through Membership. A workspace owns its business profile, leads, mailbox connection, keys, and suppression records. A lead has many evidence rows and may have a LeadFlow and a MeetingInvite. The NestJS API uses workspace membership to scope database access.

For a fresh local setup, configure the ignored backend environment, then run **npm run prisma:generate** and **npm run prisma:deploy**. Database credentials and provider keys are supplied separately.

---

# Verification and completion status

| Check | Observed result |
| --- | --- |
| Backend and frontend | Backend build succeeded. Frontend type checking passed. |
| Automated tests | 37 tests passed, including discovery filtering, mail approval, bounce classification and meeting invitation safeguards. |
| Signed-in routes | Overview, Find Leads, Leads, Pipeline, Draft review, AI Team, qualification, Settings and Deliverability returned HTTP 200. |
| Live company search | One Manchester search returned two candidates for one Tavily credit. The test saved a candidate and its source. |
| Research to draft | LangGraph saved nine new excerpts, scored the test lead, and produced a draft with local Ollama. |
| Analytics | The saved lead appeared in country totals and its draft was visible in the pipeline and queue. |
| Meeting invitation | A supplied Google Meet URL and agreed time appeared in a saved invitation. Send, rejection and retry behavior were tested with a simulated mailbox. |

## Release boundaries

- The Agenryx Zoho mailbox is connected. This test sent no real messages. Provider acceptance is recorded separately from delivery.
- The app can email an approved Google Meet link for an agreed time. It does not create Google Meet rooms, check calendar availability, or issue a calendar event.
- Replies can be recorded manually with opt-out handling. Automatic inbox sync and scheduled follow-ups are pending.
- Apollo People Search is implemented on demand, but the previously supplied key returned HTTP 403. Paid enrichment was not called.
- A campaign runner and campaign URL are not implemented. The smoke test confirmed that the campaign route returns HTTP 404. Outreach currently uses the individual draft queue.
- LangGraph coordinates the research and scoring flow and runs email verification. The full sales lifecycle is not yet one automated graph.

## Running the project locally

Start PostgreSQL and Ollama. Start the NestJS API on port 3100 and the Next.js development server on port 3101. Open the workspace, sign in, and use Find Leads, Pipeline, Draft review and Overview to demonstrate the workflow.
