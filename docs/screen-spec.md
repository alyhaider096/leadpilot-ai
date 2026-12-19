# LeadPilot AI — journeys and screen specification

## Visual direction

Use the attached Corbel component for the feel of quiet movement, strong typography and dark surfaces. Build LeadPilot-specific screens and data. The retail template's orders, store revenue, cart and hard-coded statistics do not belong in this product. Primary tokens: near-black canvas `#0b0d10`, raised surface `#14181d`, secondary surface `#1c2229`, border `#2a323b`, main text `#f3f6f5`, muted text `#aebbb6`, accent mint `#9be7c3`, warning `#f0bd73`, error `#f18f8f`. Keep text contrast at least WCAG AA, visible focus rings, 44px touch targets, and status labels that do not rely only on color. Motion uses short opacity/position transitions, never animated metrics that could imply nonexistent data; honor `prefers-reduced-motion`.

The public page has its own header and footer. Authenticated pages use a persistent desktop sidebar and mobile navigation. Cards and charts respond to real API data and show the time range. Empty states explain the next useful action; errors identify what could not load and offer retry without losing typed form content. Loading skeletons retain layout. Keyboard users can reach forms, menus, dialogs and review actions.

| Route/screen | Owner's task | Primary content and states |
| --- | --- | --- |
| `/` public landing | Understand product and start | Promise, workflow, example evidence card, feature sections, transparent current availability, signup/login calls to action. No fake customer outcomes. |
| `/register`, `/login` | Enter private workspace | Split layout with a locally rendered abstract background video, a glass CRM preview inspired by the user-supplied 21st.dev auth reference, and an animated discover → qualify → connect sequence; validation, duplicate email, bad credentials, backend offline. Video is muted, loops, has a poster and disappears under reduced-motion preference. |
| `/overview` | Decide what to do today | Real lead counts by stage, recent activity, overdue tasks, connected services and actionable empty state. |
| `/leads` | Find and review companies | Existing manual entry and list plus future search runs, filters, source badges, score and review queue. |
| `/discovery` | Find candidate companies | Bounded OpenStreetMap search by city/type; source and website links; explicit save to the lead review queue. No contact or buying-intent claims. |
| `/leads/:id` | Judge one company | Company facts, evidence timeline, status history, linked contacts, notes, tasks, agent reasoning and outreach state. |
| `/contacts` | Manage people and routes | Name, role, company, sourced email/contact route, verification state, owner and duplicate review. |
| `/pipeline` | Manage opportunities | Current read-only company stage board based on saved lead statuses; owner, value, next action and stale-deal indicators are planned. |
| `/campaigns` | Control outreach | Audience, exact draft versions, approval status, send limits, schedule, pause/resume and results based on provider events. |
| `/inbox` | Handle responses | Thread, sender, lead, intent suggestion, draft reply, suppression/stop state and approval action. |
| `/agents` | Understand automation | Current agent profiles, run history, inputs, tools used, outcomes, errors and model availability. |
| `/analytics` | Improve outcomes | Time-filtered sourced leads, approvals, replies, meetings, bounces and agent corrections; label unavailable metrics. |
| `/settings` | Configure workspace | Existing business profile plus documents, source connectors, mailbox, models, sending controls and team settings as each ships. |

## End-to-end screen journeys

- **First visit:** landing → register → profile → overview with empty CRM and a clear first-lead action.
- **Manual pilot:** overview → add company with source → review lead detail → approve/reject → create task → see counts and activity update.
- **Discovery:** profile → bounded search → review queue → inspect evidence → save or reject. A provider failure leaves existing CRM data intact.
- **Outreach:** approved lead → contact source → grounded draft → human review → scheduled send → inbox reply/bounce → next action or suppression.

## Navigation and copy rules

Mark future modules as “Coming later” in documentation and use non-clickable preview cards in the app until operational. The overview uses counts from PostgreSQL, not sample figures. Distinguish “email accepted by provider” from “delivered” and “replied.” Always show whether an AI statement came from a source, a rule or a model suggestion.
