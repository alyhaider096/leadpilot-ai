# LeadPilot AI — product specification

Status: working product plan, 19 December 2026. The status words below describe code in this repository, not a promise that an external provider has been connected. The first pilot organization is Agenryx Lab; every customer has its own private workspace.

## Product goal and success

LeadPilot helps a small B2B business move from a clear offer to researched prospects, relevant outreach, and tracked conversations. A successful owner can explain why a company was suggested, verify the source, decide who to contact, approve the exact message, and see the next action in one CRM. Useful outcome measures are sourced leads approved, time spent reviewing each lead, reply rate, qualified meetings, duplicate rate, bounce rate, and correction rate. The dashboard must never present invented revenue, orders, contacts, or AI results.

## Current state and full feature inventory

| Capability | Status | Expected behavior |
| --- | --- | --- |
| Public product page | Next | Explain the product and lead visitors to signup or login. |
| Email/password signup, login, organization isolation | Implemented | One owner creates a private organization; JWT is held in an HTTP-only Next.js cookie. |
| Business profile and ideal customer fields | Implemented | Save offer, website, industries, locations, company size and buyer roles. |
| Website-assisted onboarding | Planned | Extract a draft profile from the user's website for owner review. |
| Business documents and voice | Planned | Store permitted service documents, FAQs, case studies and style examples with source references. |
| Manual company lead entry and review | Implemented | Save a company, source and observation; approve, reject or return it to review. |
| Automated company discovery | Next | Search a permitted provider within user-defined market and cost limits; retain source and retrieval time. |
| Website research and contact discovery | Planned | Inspect allowed company pages; label facts, uncertainty and public/authorized contact routes. |
| Rule-based qualification preview | Implemented | Score submitted facts; local Qwen explains the result without changing the score. |
| Learned classifier and disagreement view | Planned | Train only on labeled, reviewed leads; compare with rules and surface conflicts. |
| Contacts, pipeline, activities, tasks and notes | Next | Track each account and person through a reviewable sales process. |
| Outreach campaigns and draft approval | Planned | Draft from business knowledge and sourced lead facts; approve recipient and exact content before sending. |
| Mailbox connection, send scheduling and unified inbox | Planned | Connect the owner's mailbox; sync messages and stop pending follow-ups on replies. |
| Email syntax/MX verification | Implemented | Check address structure and domain mail records; mailbox existence remains unknown. |
| Bounce classification preview | Implemented | Classify submitted delivery reports; automatic provider ingestion remains planned. |
| Suppression, unsubscribe and sending health | Planned | Prevent further sends when blocked; enforce per-mailbox budgets and review deliverability signals. |
| Reply assistant and meetings | Planned | Classify reply intent, prepare grounded responses, propose available times and request approval. |
| Reports and audit trail | Next | Show real record counts, changes, decisions and agent provenance. |
| Team invitations and roles | Planned | Extend owner-only membership with controlled workspace access. |

## Main journey

1. Visitor understands LeadPilot on the public page and creates a workspace.
2. Owner adds a website, describes the offer and target buyer, and later supplies business documents. Every extracted field is editable.
3. Owner runs a bounded search. LeadPilot stores company candidates, source links and unknown facts. Candidate companies are not assumed to contain a verified person or email.
4. Owner reviews the research and qualification explanation. Approved companies enter the CRM; rejected leads remain traceable.
5. Owner records contacts and next actions. The agent drafts outreach only from approved lead facts and relevant business knowledge.
6. Owner approves recipient and exact message. The provider sends within mailbox limits, saves provider IDs and syncs responses.
7. Reply, bounce and unsubscribe events stop queued follow-ups. The inbox suggests a response or meeting action; the owner retains control of consequential messages.

## Agent decisions

The orchestrator runs a bounded LangGraph workflow. Research calls only configured sources. Qualification code applies explicit criteria and records rule version and evidence. Qwen3 4B Instruct supplies structured extraction, summaries and drafts; Zod validates outputs. An embedding model may retrieve relevant customer documents. Model text never serves as proof that a fact exists. Unknown data stays unknown. When Ollama is unavailable, deterministic CRM and rules continue; model-dependent steps show a clear failure or review state. OpenAI or Claude with a user-provided key is a later optional provider, with server-side encrypted key storage.

The later learned classifier is evaluated on consented, reviewed lead labels. Begin with a simple baseline and a small tabular classifier. Record precision, recall, F1, calibration and disagreements with the rule engine. Do not claim training improvement until held-out results support it; a Hugging Face model is only a candidate if it outperforms the simpler approach for the task.

## Product rules

- Every record, provider credential, document and agent run belongs to an organization. The backend derives ownership from verified membership.
- A source URL is provenance, not verification. Save the observed text or field, retrieval time, confidence and any owner correction.
- Deduplicate by provider ID and normalized domain, with uncertain matches routed to review.
- No guessed contact address or invented personalization is sent. Syntax/MX checks do not prove a mailbox exists.
- Contacting and sending must use permitted provider data, applicable consent/opt-out rules and the connected owner's mailbox. LinkedIn access requires approved integration; do not depend on automated profile scraping.
- A draft, send, reply, bounce and suppression event is added to the lead timeline. A reply or block cancels scheduled follow-ups before execution.
- Each external send rechecks approval, suppression, recipient and latest reply. Ambiguous provider outcomes are reconciled rather than blindly retried.

## Explicit exclusions from the first milestone

The first UI/CRM milestone does not send email, scrape LinkedIn, fabricate campaign metrics or claim automated discovery. Those capabilities gain visible controls when their provider integrations and tests exist.
