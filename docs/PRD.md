# LeadPilot AI — Product Requirements Document

**Version:** 0.2 draft · **Owner:** Ali Haider / Agenryx Lab · **Review date:** 21 December 2026

## 1. Product definition

LeadPilot AI is a B2B business development CRM. A business describes its services and ideal customers. LeadPilot finds candidate companies from permitted sources, researches their websites and public evidence, qualifies fit, helps identify a lawful contact route, prepares personalized outreach, tracks conversations, and keeps the pipeline current. The owner can see what each agent observed, decided, and did. The product should save a business developer time while keeping source evidence, message approval, and delivery outcomes visible.

The first pilot workspace is Agenryx Lab. The data model and access controls must support other businesses without mixing their leads, documents, mailboxes, or AI keys.

## 2. Outcomes and limits

**Primary outcome:** A user can move a sourced company from discovery to a qualified opportunity, send an approved message through their connected mailbox, process replies and bounces, and book a meeting without losing the history in separate tools.

**Success measures:** qualified leads with cited evidence; lead-to-reply and reply-to-meeting rates; time saved in research and follow-up; duplicate and suppression prevention; zero unapproved external messages in the initial pilot. Report raw counts beside rates and distinguish sent, accepted, bounced, and replied events.

**Limits:** A map listing or search result is a candidate, not a verified lead or contact. A website does not prove buying intent. A model may suggest language but cannot invent contact details, sources, or a customer claim. Social network access requires an authorized integration; no profile scraping is assumed.

## 3. Product experience

### Public and authentication

- Public landing page explains the business development flow with a black, silver, and burgundy identity. The first load has a short, skippable visual transition; the page is usable without waiting for animation.
- Navigation exposes product, workflow, sign-in, and create-workspace actions. Sign-in goes to the existing account. Once authenticated, the user reaches the CRM overview.
- Login and registration use a business-network animation derived from the supplied visual references. Form controls remain the primary interactive area. Responsive layouts and reduced-motion preferences are required.

### CRM

- Overview: real counts, urgent actions, upcoming tasks, recent conversations, agent runs, and mailbox health. No invented metrics.
- Companies and contacts: separate records, source URLs, role, verified email status, owner, notes, tasks, tags, and activity history.
- Pipeline: configurable stages, opportunity value and next step, with stage changes logged. The initial stages can be Discovered → Researching → Qualified → Approved → Contacted → Replied → Meeting → Won/Lost.
- Lead detail: evidence timeline, qualification rationale, contact route, all messages and replies, tasks, decisions, and suppression state.
- Campaigns: audience filter, reviewed messages, schedule, send limits, pause/resume, and per-recipient state.
- Unified inbox: connected mailbox threads linked to contacts and opportunities; reply intent and proposed next action. A reply, unsubscribe, or confirmed hard bounce stops pending follow-ups.
- Settings: business profile, uploaded knowledge documents, connected sources/mailbox, model provider, sending limits, team members, and audit history.

The comparison with GoHighLevel is about the integrated workflow—contacts, opportunities, conversations, tasks, and trigger-based follow-up—rather than copying its interface or claiming all of its channels. HighLevel's [workflow model](https://help.gohighlevel.com/support/solutions/articles/155000002288) is a useful reference.

## 4. Seven core agent roles

| Role | Input and decision | Output | First milestone |
| --- | --- | --- | --- |
| Orchestrator | Selects a bounded workflow and hands off steps | Run plan, status, trace | Planned |
| Lead discovery/research | Searches permitted company sources; checks company website and public evidence | Deduplicated candidates with citations and uncertainty | OSM pilot exists; Tavily next |
| Qualification | Applies explicit ICP rules; model explains rather than overriding rules | Score, matched and missing facts, review flag | Rule preview implemented |
| Outreach | Uses approved business knowledge and prospect evidence | Recipient-specific email draft and fact references | Draft preview implemented; sending planned |
| Conversation | Classifies real replies and suggests a response | Intent, stop/continue decision, reply draft | Planned |
| Meeting | Reads authorized availability and proposes slots | Reviewable meeting suggestion | Planned |
| CRM intelligence | Records events, tasks, and summaries from facts | Activity timeline and metrics | Planned |

Email validation, bounce classification, and suppression are supporting services. The current syntax/MX validation and submitted-DSN classifier do not operate on a connected mailbox yet.

Each agent run needs an organization ID, input snapshot, tool calls, source references, model/provider/version, bounded step and time budgets, state transitions, error, and audit record. A person can inspect and stop a run. An agent can recommend an external action; the first sending milestone requires approval of the exact mailbox, recipient, subject, and body.

## 5. Lead finding and research

1. User chooses an ICP, market, industry, and bounded search budget.
2. Discovery queries an allowed provider and records provider, query, time, URL, and raw candidate ID. OSM/Overpass remains a free listing source for supported cities and categories.
3. Tavily Search can find relevant business websites; Tavily Extract can read selected public pages. It is a research provider, not a verified contact database. The provider adapter must cap results, pages, credits, and time, and retain links for each observation. Tavily currently documents [1,000 free monthly credits](https://docs.tavily.com/sdk/javascript/quick-start); confirm the live account allowance before a campaign.
4. Normalize company name and domain, deduplicate against the workspace, exclude current customers and suppressed domains, then show a review queue.
5. Website claims are extracted as structured observations. Local Qwen or an optional cloud model may summarize supplied text; the cited URL and confidence remain attached. No inference of email addresses from names.
6. Qualification uses deterministic ICP rules plus optional model explanation. Ambiguous or conflicting decisions go to a human review queue.

Tavily needs a user-owned API key in a server-side environment or an encrypted organization setting. The key must never be placed in frontend code. A separate provider for verified business contacts may be required later; Tavily alone does not solve contact finding.

## 6. Email automation

**Mailbox:** Zoho Mail is the Agenryx pilot; Gmail is optional. OAuth tokens stay encrypted server-side. Connection today covers authorization/status only. Reading, sending, and sync are still planned.

**Draft and send:** Use the business profile and approved document passages plus cited prospect facts. Create a draft with visible evidence. The owner approves the exact recipient, subject, body, mailbox, and send window. A worker checks suppression, duplicate sends, approval version, mailbox health, and daily limits immediately before send. Store provider message ID and acceptance state. Do not call a send response “delivered.”

**Replies and follow-ups:** Poll or subscribe to mailbox changes, link threads to a contact, detect reply/interest/objection/unsubscribe, cancel queued follow-ups immediately, and put suggested responses in review. Follow-ups can become automatic only after a user enables a specific campaign policy with clear limits and stop conditions. A negative reply or unsubscribe is never followed up automatically.

**Bounces:** Parse provider delivery notifications, correlate with a sent message, distinguish hard/soft/blocked/unknown, and suppress only confirmed invalid or opted-out recipients. Unknown cases pause for review. Keep an immutable event history.

**Warm-up and deliverability:** Show domain authentication and mailbox health, start with conservative sending volume, and enforce limits. Do not create fake engagement or claim guaranteed inbox placement.

## 7. AI and provider choices

- **Default local path:** Ollama Qwen3 4B for bounded extraction/explanation and a local embedding model for business-document retrieval when installed. A rule-based fallback remains available when Ollama is offline.
- **Optional cloud path:** OpenRouter/OpenAI/Claude adapters can be enabled per organization with encrypted customer keys and explicit spend controls. An adapter must return structured output validated by schema, provider/model attribution, latency, and failure state. A provider change must not change the qualification rule result silently.
- **Hugging Face:** Use a small learned classifier only after reviewed lead labels exist. Train/test on held-out examples, compare against the rule baseline, report precision, recall, disagreement, and failure cases. Do not fine-tune a language model just to make the product “AI.”
- **LangGraph:** Use it to enforce stateful, bounded steps and approval checkpoints, starting with discovery → research → qualification → review. Durable checkpoints and background jobs are needed before long-running autonomous runs.

Current machine status at review: NestJS agent endpoints respond; local Ollama chat and embedding models are unavailable. The UI must say this accurately and keep deterministic functions usable.

## 8. Architecture and records

Next.js renders the public site and authenticated CRM; NestJS owns APIs, policy, provider calls, and jobs; PostgreSQL/Prisma stores organization-scoped records; Redis/BullMQ runs bounded discovery, mailbox sync, and send tasks. Python can own classifier training/evaluation later, but routine CRM and provider operations stay in NestJS.

Minimum new records: `Company`, `Contact`, `Opportunity`, `Activity`, `Task`, `Evidence`, `DiscoveryRun`, `AgentRun`, `BusinessDocument`, `DocumentChunk`, `Campaign`, `CampaignRecipient`, `Message`, `MailboxConnection`, `Suppression`, and `Approval`. Every mutable record has `organizationId`; queries and unique keys include it. Audit entries record actor, action, before/after reference, time, and external provider ID where relevant.

## 9. Delivery milestones and honest status

| Milestone | Acceptance condition | Status |
| --- | --- | --- |
| Product shell | Public page, login, responsive dark CRM, accessible navigation | In progress; visual QA required |
| CRM core | Companies, contacts, opportunities, tasks, notes, evidence timeline, real counts | Leads/overview/pipeline partial; contacts/tasks missing |
| Discovery | Bounded source search, Tavily website research, provenance, deduplication | OSM pilot; bounded Tavily preview adapter added but needs a key; persistent runs missing |
| Knowledge | Upload PDF, extract passages, local embeddings, cited retrieval | Planned |
| Mailbox | Zoho/Gmail OAuth, thread sync, identity, encrypted tokens | OAuth foundation; Zoho consent not verified end-to-end |
| Outreach | Draft, exact-message approval, limits, worker, event log | Draft preview only |
| Conversation | Reply/intent processing, stop conditions, reviewed response | Planned |
| Meetings | Authorized calendar availability and booking flow | Planned |
| Evaluation | Labeled lead set, classifier vs rule baseline, failure report | Planned |

**Next implementation order:** (1) finish visual QA at 360, 768, 1440, and wide desktop; (2) complete company/contact/opportunity CRM records; (3) add bounded Tavily research and source-backed discovery runs; (4) document retrieval; (5) Zoho mailbox sync and suppression; (6) approved send worker; (7) replies and meeting suggestions; (8) learned classifier evaluation.

## 10. Open decisions for product review

1. Which ICP and markets should the first real Agenryx campaign target? This sets research queries and evaluation examples.
2. Which official Zoho mailbox should send: the currently authorized mailbox or a designated outreach alias? The owner must verify the connected address before sending.
3. Should initial campaigns require approval for every message, or approval of a bounded template plus recipient list? The safest pilot is exact-message approval.
4. Which Tavily monthly credit budget and per-run limit are acceptable? The free tier may be enough for a small pilot, but repeated extraction consumes credits.
5. Which calendar provider will be connected for meetings?
