# Agenryx Lab pilot brief

Checked against the public Agenryx Lab site on 19 December 2026. This brief is source material for the first LeadPilot workspace, not a claim that the linked services or case studies are all equally complete. Do not confuse `agenryxlab.com` with the unrelated `genryxlab.com`.

## Offer and positioning

Agenryx builds AI and voice agents, custom software, websites, mobile apps, and business automation. It frames the result as a connected workflow that answers, qualifies, books, and records work in the systems a customer already uses. The [home page](https://www.agenryxlab.com/) and [AI automation service](https://www.agenryxlab.com/services/ai-automation) describe this scope.

The [lead engine page](https://www.agenryxlab.com/solutions/lead-engine) offers lead capture, enrichment and scoring, controlled follow-up, and CRM sync. The [AI receptionist page](https://www.agenryxlab.com/solutions/ai-receptionist) targets clinics, property teams, professional services, and appointment businesses. The [web development page](https://www.agenryxlab.com/services/web-development) targets B2B services, healthcare, hospitality, and technology companies. The [business automation page](https://www.agenryxlab.com/services/business-automation) describes CRM, email, calendar, finance, approval, and reporting integrations.

## First lead search hypothesis

Start with clinics, dentists, and property teams in one city at a time. A company is a candidate only when a public source identifies the business. Fit is **unknown** until its website or a person verifies the workflow problem, ability to buy, and best offer. Do not infer its email address or claim it is already losing leads. The search provider's map data is a lead source, not proof of buying intent.

The first adapter uses the [regional Overpass instance](https://wiki.openstreetmap.org/wiki/Overpass_API) operated by dresel.systems, with an Asia endpoint for Karachi/Lahore/Dubai and a Europe endpoint for Manchester. Each request has a fixed 5 km radius, one business type, a 40-result limit, and a 60-second per-workspace cooldown. Its public service can be delayed or unavailable; this pilot is not a production-scale lead database. Move production volume to a contracted data provider or a self-hosted regional extract after measuring coverage and reliability.

## Outreach facts that may be used

- Agenryx can discuss AI reception, qualification, booking, CRM and calendar integration, software, websites, and automation, grounded in the service pages above.
- Agenryx proposes mapping the buyer's actual workflow before recommending technology, according to [how it works](https://www.agenryxlab.com/how-it-works).
- A draft may suggest a short workflow review or discovery call. It must not assert a prospect has a specific bottleneck without prospect evidence.
- Case study claims must retain their published status, such as live, design phase, local build, or product build. See [case studies](https://www.agenryxlab.com/case-studies).

## Mailbox connection requirements

The public website lists `agenryxlab@gmail.com`, but that address alone does not authorize mailbox access. The owner must create a Google OAuth client for LeadPilot, configure the callback, and authorize Gmail scopes. LeadPilot then stores encrypted tokens server-side, drafts from approved facts, requires approval of the exact recipient and text, sends within limits, synchronizes replies, and cancels follow-ups when a reply, unsubscribe, or bounce is confirmed. Never use an app password or expose an OAuth refresh token to the frontend. The mailbox is currently **not connected**.
