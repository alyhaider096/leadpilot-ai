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

Each profile has an `id`, `purpose`, `status`, `allowedTools`, `maxSteps`, `requiresApproval`, and optional `model`. Model settings specify `provider`, `name`, `temperature`, `topP`, and `numCtx`. Zod validates the catalog at startup. Starting model settings use Ollama `qwen3:4b` with a 4096-token context and `topP` of 0.9. Temperature varies by task: 0 to 0.2 for classification and planning, 0.3 for conversation, and 0.6 for drafting outreach. These are initial settings to benchmark, not proven quality targets. Qwen3 8B is an optional later comparison. The active verification workflow uses no language model.

The `allowedTools` names define intended permissions; those tools are not callable until their NestJS implementations exist. Outreach, conversation, and meeting profiles require human approval before any future external action. Agent settings should be made editable only after organization authentication and persistence are implemented.

The email verification graph runs `syntax` first. Valid syntax routes to `mx`; invalid syntax exits without a DNS lookup. The result distinguishes invalid domains from temporary DNS unavailability. Persistence, suppression checks, sending-domain authentication, and external verification providers are still planned.
