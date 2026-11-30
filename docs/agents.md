# Agent roles and parameters

The product plan has one orchestrator and six business agents. Email verification, bounce detection, and suppression are supporting workflows. `GET /api/agents/profiles` exposes the current catalog with an explicit `active` or `planned` status.

| Agent | Scope | Status |
| --- | --- | --- |
| Orchestrator | Plan and delegate tasks | Planned |
| Research | Find and research prospects | Planned |
| Qualification | Score prospect fit | Planned |
| Outreach | Draft personalized email | Planned |
| Conversation | Classify replies and prepare responses | Planned |
| Meeting | Propose available meeting times | Planned |
| CRM intelligence | Update lead activity and insights | Planned |
| Email verification | Check syntax and recipient MX records | Active |
| Bounce detection | Classify delivery failures | Planned |
| Suppression | Prevent future sends | Planned |

Each profile has an `id`, `purpose`, `status`, `allowedTools`, `maxSteps`, `requiresApproval`, and optional `model`. Model settings specify `provider`, `name`, `parameterCountB`, `temperature`, `topP`, and `numCtx`. Zod validates the catalog at startup. Starting model settings use one shared Ollama `qwen3:4b-instruct` model (4 billion parameters, about 2.5 GB downloaded), a 4096-token working context, and `topP` of 0.8. Temperature varies by task: 0 to 0.2 for classification and planning, 0.3 for conversation, and 0.6 for drafting outreach. These are initial settings to benchmark, not proven quality targets. Qwen3 8B (8 billion parameters, about 5.2 GB downloaded) is an optional quality comparison and will rely partly on system RAM on a 4 GB GPU.

| Agent | Initial model | Parameters |
| --- | --- | ---: |
| Orchestrator | Qwen3 4B Instruct | 4B |
| Research | Qwen3 4B Instruct | 4B |
| Qualification | Qwen3 4B Instruct | 4B |
| Outreach | Qwen3 4B Instruct | 4B |
| Conversation | Qwen3 4B Instruct | 4B |
| Meeting | Qwen3 4B Instruct | 4B |
| CRM intelligence | Qwen3 4B Instruct | 4B |
| Email verification | Deterministic syntax and MX checks | None |
| Bounce detection | Deterministic rules, Qwen3 4B Instruct for ambiguous cases | 4B when needed |
| Suppression | Deterministic rules | None |

Business document search is planned to use `nomic-embed-text` (about 137 million parameters, 274 MB download) to create embeddings. It does not write emails or make decisions.

The `allowedTools` names define intended permissions; those tools are not callable until their NestJS implementations exist. Outreach, conversation, and meeting profiles require human approval before any future external action. Agent settings should be made editable only after organization authentication and persistence are implemented.

The email verification graph runs `syntax` first. Valid syntax routes to `mx`; invalid syntax exits without a DNS lookup. The result distinguishes invalid domains from temporary DNS unavailability. Persistence, suppression checks, sending-domain authentication, and external verification providers are still planned.
