# Agenryx Lab: worked lead-discovery example

Research date: 4 December 2026. This is a design and one researched candidate, not a live search run or an approved outreach list.

## What LeadPilot should understand about Agenryx

[Agenryx Lab](https://www.agenryxlab.com/) offers AI and voice agents, custom software, websites, mobile apps, and business automation. Its [AI receptionist](https://www.agenryxlab.com/solutions/ai-receptionist) is aimed at appointment-based businesses: answer enquiries, qualify them, connect a calendar, and hand unusual cases to people. The discovery agent must select **one offer and one customer type** for a run; searching for every kind of business at once will produce weak leads.

For this worked example, choose **Dubai dental clinics** as a possible customer segment. A useful initial offer is an AI receptionist and appointment-flow improvement. The intended buyer could be a clinic owner or practice manager, but a specific person and role need source evidence before they are recorded as verified. A cosmetic website criticism or an unsupported claim about missed patients is not enough to establish an opportunity.

## How the main agent would find businesses

1. Turn the campaign into bounded search queries, for example `dental clinic Dubai appointment request WhatsApp`. Search a configured provider, not the language model's memory. Save each result's source and retrieval date.
2. Check the official site, location, business identity, appointment journey, and public contact route. Deduplicate by domain and provider ID.
3. Use the current fit score only for the first screen: dental clinic in Dubai. Then apply a deeper opportunity screen: evidence of business demand, a meaningful operational gap, a relevant Agenryx system, a credible contact path, and source quality. This deeper screen is **not yet implemented** in LeadPilot.
4. Reject or hold candidates with weak identity, weak demand evidence, no credible contact path, a strong existing system with no additional opportunity, or restricted outreach eligibility. Research a small shortlisted set deeply. Return fewer leads when evidence is insufficient.
5. Show the exact source behind every accepted fact. Ask the user to review the result before any outreach draft or send.

The [LangGraph discovery flow](lead-discovery.md) can implement these steps as `validate → search → verify identity → inspect journey → score opportunity → review`. Qwen3 4B can summarize observed facts and explain a score, but it should not invent companies, decide source permissions, or override the hard gates.

## One candidate found during research

[KERVA Dental Clinic's official site](https://kerva.net/) identifies a Dubai dental clinic, lists clinical services and a public contact route, and says its appointment form sends a request that staff confirm by phone or WhatsApp; no time slot is reserved automatically. This is an **observable booking-flow fact**. A possible research question is whether a more connected enquiry and booking workflow would help its team. It is not evidence that responses are slow, patients are lost, or the clinic wants to buy an AI receptionist.

**Current decision: HOLD / research only.** Demand level, independent ownership, decision maker, actual response process, and outreach eligibility remain unverified. Do not assign an Agenryx opportunity score or prepare a personalized message until those fields have evidence. A generic industry-and-location score could look high here; that score alone is not an accepted lead.

No prospect was contacted, no appointment form was submitted, and no lead was saved to a campaign. The example is displayed on the Leads page to show the evidence and decision boundary while automated discovery remains under development.
