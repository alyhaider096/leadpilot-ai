# LeadPilot AI: real-world production workflow

This document describes the intended system, not a claim that the complete workflow runs today. The current code has agent profiles, a manual company-fit preview using local Qwen, email syntax/MX checks, and a deterministic classifier for submitted delivery notifications. It does not automatically search, store leads through an API, connect a mailbox, send mail, ingest provider bounces, or monitor replies.

## One campaign from start to finish

```text
Business profile + one offer
  → source-backed company search
  → identity and opportunity research
  → company fit + human review
  → verified public contact path
  → email syntax/MX and suppression checks
  → evidence-based draft
  → exact-recipient/content approval
  → send through the user's connected mailbox
  → record provider result, replies and bounces
  → pause on reply; human chooses next action
```

For Agenryx Lab, an example campaign could focus on its AI receptionist offer for Dubai dental clinics. The research agent searches for clinics, checks official sites, and records booking-flow observations. It must separate a possible opportunity from a proven buying need. The qualification agent first checks industry/location fit, then a future opportunity score checks demand, operational gap, solution relevance, contact path, and evidence. A company with no verified contact or meaningful gap stays in review even if its industry and location match.

## What each agent and workflow would do

| Role | Production action | Decision boundary |
| --- | --- | --- |
| Orchestrator | Start a bounded graph for one campaign and track each step | Cannot invent leads or bypass an approval gate |
| Research | Query an authorized source, inspect official sites, save URL, observation and checked time | Unknown facts remain unknown |
| Qualification | Apply hard gates and deterministic scoring; ask Qwen to explain | Model cannot change the score or claim an unobserved need |
| Research (contact step) | Find an explicitly published business contact or a verified decision maker | Do not guess an email address or confuse a doctor with an owner |
| Email verification | Check syntax, MX and later suppression | Syntax/MX do not prove a mailbox exists or that delivery will succeed |
| Outreach | Draft a short message tied to observed facts and the chosen offer | Draft is not sent until the exact recipient and version are approved |
| Delivery worker | Recheck approval, suppression, rate limits and latest reply, then send once | Use a unique send job ID; never blindly retry an ambiguous send |
| Conversation | Match an incoming reply to the lead, classify intent, pause the sequence | No automatic reply; a person decides the response |
| Bounce/suppression | Process provider failures and opt-outs; block future sends | Hard bounces and opt-outs take priority over scheduled follow-ups |
| CRM/reporting | Store events and show a source-backed timeline | A Gmail send response means sent/accepted by Gmail, not delivered to an inbox |

LangGraph should hold the workflow state and conditional routing. PostgreSQL should hold organizations, campaigns, leads, evidence, contacts, approvals, messages, threads, suppression entries, and audit events. BullMQ/Redis should run delayed search, send, and reply-processing jobs with retry limits. The backend enforces organization scope and allowed tools; a model prompt is not an access-control system. The frontend shows every source, missing fact, approval and current status.

## Free-first data strategy

LeadPilot does not need Apollo for its first usable version. It does need a **real source**; Ollama cannot discover current businesses from its model weights.

| Source | Use | Limit |
| --- | --- | --- |
| User CSV or pasted company URLs | Free import and a realistic first end-to-end demo | User supplies the candidate list |
| Official company websites and permitted public directories | Verify location, services, booking path and published business contact | Research time; obey each source's terms |
| [Companies House API](https://www.api.gov.uk/ch/companies-house/) | Free UK registration data and company identity | UK only; API key and [rate limits](https://developer.company-information.service.gov.uk/developer-guidelines/); not a contact-email database |
| [Tavily Search/Extract](https://docs.tavily.com/documentation/api-credits) | Search and inspect websites for a small pilot | Currently 1,000 free credits/month; usage beyond that is paid |
| [OpenStreetMap Overpass](https://wiki.openstreetmap.org/wiki/OSM_Server_Side_Script) | Optional location-business seed data | Public servers are for small projects, can be overloaded, and often lack buyer/contact details |

Apollo itself has a [free plan](https://www.apollo.io/pricing), but its standard plans are for internal business use; its pricing page says using Apollo data to power an external product requires a separate agreement. Do not build LeadPilot's customer-facing dataset on an Apollo account without that agreement. Paid providers can later be optional adapters paid for by the customer.

The first production-like pilot should use one market and one niche, small search budgets, deduplication, and manual review. “Free” reduces data fees, not hosting, research effort, mailbox costs, or local-model compute. A full multi-customer service will need reliable infrastructure and probably paid data at scale.

## Email lifecycle

1. **Find contact:** prefer a published business address or verified professional contact from a permitted source. Record the URL and role. A website contact form is a contact route, not an email address.
2. **Validate:** the implemented endpoint checks address syntax and recipient-domain MX records. It does not perform SMTP mailbox probing. Add suppression and duplicate checks before any send.
3. **Draft:** Qwen can turn verified company facts and the selected offer into a concise draft. The application validates the draft, keeps source references, and shows it to the owner.
4. **Approve and send:** connect the user's mailbox with server-side OAuth, store tokens encrypted, and request only needed scopes. [Gmail API](https://developers.google.com/workspace/gmail/api/guides/sending) supports creating drafts and sending messages. Production OAuth scopes may require [Google verification](https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification). Save the exact approved recipient, content version, and send result.
5. **Protect deliverability:** use a domain the business controls, configure SPF/DKIM/DMARC, and start at a low volume. Google publishes [sender requirements](https://support.google.com/mail/answer/81126) and [account sending limits](https://support.google.com/mail/answer/22839). The provider's maximum is not a recommended campaign volume.
6. **Handle responses:** Gmail can notify a backend through [watch/Pub/Sub](https://developers.google.com/workspace/gmail/api/guides/push), with a periodic sync fallback. Match the message to the campaign thread, stop pending follow-ups immediately, classify the reply, and put a proposed response in the review queue. Watch subscriptions need renewal.
7. **Handle failures:** classify hard versus temporary bounces from actual provider events, suppress invalid addresses and opt-outs, and log what happened. Do not label a message delivered merely because the send API accepted it.

Before sending to a jurisdiction, the organization must establish a lawful and permitted contact basis for that channel and source. A publicly listed address alone is not automatic authorization. The product should enforce approval, opt-out, suppression, and source restrictions rather than leaving them in a prompt.

## Production deployment and model choice

The Next.js frontend can run on Vercel. NestJS, the BullMQ worker, PostgreSQL, Redis, and mailbox callbacks need backend infrastructure with durable storage. A local Ollama model is useful for development; a production service must run an always-available model server with sufficient resources or let the customer choose a cloud model. A user-provided OpenAI/Claude key belongs encrypted on the backend, scoped to the organization, never in browser storage or logs.

Build order: (1) business profile and campaign persistence; (2) CSV import plus one search adapter; (3) evidence and opportunity scoring; (4) authenticated review queue; (5) mailbox connection and draft approval; (6) send worker and suppression; (7) reply/bounce processing; (8) metrics and multi-tenant hardening. Each step should work with one real campaign before increasing volume.
