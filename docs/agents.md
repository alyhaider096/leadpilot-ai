# Agent roles and parameters

The product plan has one orchestrator and six business agents. Email verification, bounce detection, and suppression are supporting workflows. `GET /api/agents/profiles` exposes the current catalog with an explicit `active` or `planned` status.

| Agent | Scope | Status |
| --- | --- | --- |
| Orchestrator | Plan and delegate tasks | Planned |
| Research | Find and research prospects | Planned |
| Qualification | Score prospect fit | Active local preview |
| Outreach | Draft personalized email | Planned |
| Conversation | Classify replies and prepare responses | Planned |
| Meeting | Propose available meeting times | Planned |
| CRM intelligence | Update lead activity and insights | Planned |
| Email verification | Check syntax and recipient MX records | Active |
| Bounce detection | Classify submitted delivery notifications | Active local preview; provider ingestion planned |
| Suppression | Prevent future sends | Planned |

Each profile exposes its required inputs, decision logic, expected output, intended data access, allowed tools, maximum steps, approval flag, and model settings through `GET /api/agents/profiles`. Zod validates the catalog at startup. The tool and access entries for planned roles are specifications, not working permissions. Qualification, email verification, and submitted-event bounce classification have executable workflows today.

## Inputs, logic, output, and access

| Agent | Inputs and logic | Result | Intended access |
| --- | --- | --- | --- |
| Orchestrator | Business profile and task; choose a bounded sequence and delegate | Task plan and run status | Workspace tasks; no direct email sending |
| Research | Ideal customer profile and filters; search connected providers and inspect sources | Candidate companies with URLs, observations, and uncertainty | Company provider and public company sites |
| Qualification | Target criteria and sourced candidate facts; apply explicit fit rules, then ask the local model for an explanation | Score, shortlist/review/reject decision, matched signals, missing facts, explanation | Submitted profile and evidence only |
| Outreach | Approved lead and business knowledge; draft from supported facts | Email draft and references | Approved lead and business knowledge; sending still needs review |
| Conversation | Authorized thread; classify intent and draft a response | Intent, next action, optional reply draft | Authorized email thread and campaign context |
| Meeting | Positive reply, time zone, and free/busy slots; choose available times | Proposed meeting slots and reply | Authorized calendar free/busy data and thread |
| CRM intelligence | Lead events and agent outcomes; record activity and summarize real events | Lead timeline and report | Organization-scoped CRM records |
| Email verification | Address; syntax check before MX lookup | Syntax, MX status, reason | Submitted address and DNS records |
| Bounce detection | Submitted DSN action and status codes; deterministic classification | Hard, soft, blocked, delivered, or unknown status with next action | Submitted event only; live provider ingestion planned |
| Suppression | Hard bounce, unsubscribe, or manual block; apply fixed rules | Suppression decision and reason | Organization-scoped suppression records |

## Local model parameters

All planned model-using roles share one installed Ollama `qwen3:4b-instruct` model (4 billion parameters, about 2.5 GB downloaded). They do not require ten copies of the model. The working context is 4,096 tokens, `top_p` is 0.8, and each request has a 90-second timeout. The output token cap and temperature vary by task. These are starting values to benchmark, not proven quality targets.

| Agent | Model | Temperature | Max output tokens | Max steps | Approval for external action |
| --- | --- | ---: | ---: | ---: | --- |
| Orchestrator | Qwen3 4B Instruct | 0.2 | 400 | 10 | No external action |
| Research | Qwen3 4B Instruct | 0.2 | 512 | 10 | No external action |
| Qualification | Qwen3 4B Instruct | 0.1 | 256 | 6 | No external action |
| Outreach | Qwen3 4B Instruct | 0.6 | 512 | 8 | Required |
| Conversation | Qwen3 4B Instruct | 0.3 | 400 | 8 | Required |
| Meeting | Qwen3 4B Instruct | 0.1 | 256 | 6 | Required |
| CRM intelligence | Qwen3 4B Instruct | 0.2 | 256 | 8 | No external action |
| Email verification | Rules and MX lookup | — | — | 2 | No external action |
| Bounce detection | Rules only; model explanation planned | — | — | 2 | No external action |
| Suppression | Rules | — | — | 6 | No external action |

`nomic-embed-text` (about 137 million parameters, 274 MB downloaded) is installed for future business document search. It creates embeddings; it does not write emails or make decisions. Qwen3 8B is an optional quality comparison, but it is not installed or configured as the current default on the 4 GB GPU.

The local model health endpoint is `GET /api/agents/local-model`. The local-only qualification preview is `POST /api/agents/qualify`. It uses a rule-based score: industry 30 points, geography 25, employee size 20 when specified, buyer title 15 when specified, and user-labeled verified evidence 10. Missing optional criteria are removed from the denominator. A shortlist requires a score of at least 70, industry and geography matches, and verified evidence. The model explains the score but cannot change it. The preview accepts facts supplied by the caller; it does not search for a company or verify that a URL's content matches the observation. The endpoint is disabled when `NODE_ENV=production` until authentication exists.

Outreach, conversation, and meeting profiles require human approval before future external action. Agent settings should become editable only after organization authentication and persistence are implemented.

The email verification graph runs `syntax` first. Valid syntax routes to `mx`; invalid syntax exits without a DNS lookup. The result distinguishes invalid domains from temporary DNS unavailability. Persistence, suppression checks, sending-domain authentication, and external verification providers are still planned.

The [bounce detection preview](bounce-detection.md) classifies caller-supplied structured delivery notifications with deterministic rules. It is not yet connected to a mailbox or suppression database.
