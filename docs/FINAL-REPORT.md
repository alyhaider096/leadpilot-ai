# LeadPilot AI

**Full Stack Web Development Course Project**

**Ali Haider**

**Roll number 242753**

## Introduction

LeadPilot AI helps business owners and agencies build a sales pipeline from public company research. A business enters what it sells, the markets it serves, and the kind of customer it wants. LeadPilot finds relevant companies, saves evidence about their operations, and helps turn that research into a personalized email. The owner can review the leads, prepare outreach, and see the progress of each company in one workspace.

This is useful for businesses that sell services where the first conversation depends on understanding the customer. An automation agency can research how a clinic collects appointments, how a cleaning company handles quote requests, or how a marketing agency reports bookings to its clients. The team can use that detail to propose a specific service and keep the supporting evidence with the lead.

## An example from Agenryx Lab

Agenryx Lab offers AI automation, web development, and custom software. In the project demonstration, the team selected dental practices in Manchester, United Kingdom. A published implant referral process gave the team a concrete reason to discuss a callback queue with a dental practice. A dental marketing agency’s campaign research supported a separate proposal for campaign reporting. Each company had its own saved sources, qualification result, and outreach draft.

## What a business can do with it

- Define a target profile and search for companies in a chosen market.
- Research a company’s services, history, and public workflows before drafting.
- Review fit, evidence, contact information, and the proposed offer in the CRM.
- Review outreach and meeting invitations, record replies, and track activity from the dashboard.

## Report guide

| Page | Topic |
| --- | --- |
| 2 | Technology stack and design choices |
| 3 | Modules 1–5 and their working flow |
| 4 | Modules 6–9 and their working flow |
| 5 | PostgreSQL, pgAdmin, and verification |

---

# Technology stack

| Layer | Technology | Why it was chosen |
| --- | --- | --- |
| Frontend | Next.js App Router, React, TypeScript | Next.js provides page routing and server-side session handling. React supports interactive search, review, and settings forms. TypeScript defines the shape of data passed between pages and APIs. |
| Interface | CSS, Lucide icons, SVG world map | CSS gives the CRM a consistent responsive layout. Icons clarify actions and charts show the actual distribution of saved leads. |
| Backend | Node.js and NestJS | NestJS organizes discovery, authentication, lead management, and email into modules. Controllers handle requests and services apply business rules and call providers. |
| Validation | Zod and class-validator | These tools check submitted fields and model responses before they enter the workflow. They help return useful errors for missing or invalid data. |
| Database | PostgreSQL and Prisma | PostgreSQL relates leads, users, evidence, and outreach records. Prisma supplies typed database queries and repeatable schema migrations. |
| Access and credentials | JWT, HTTP-only cookies, Argon2id, authenticated encryption | The cookie carries the sign-in session. Backend guards check workspace membership. Argon2id protects stored password hashes, and encryption protects saved provider keys and mailbox tokens. |
| Workflow | LangGraph.js | A graph makes the order of research and qualification explicit. A second graph checks email syntax before running a mail-domain lookup. |
| Local AI | Ollama with Qwen3 4B Instruct | Local inference supports qualification explanations and draft writing. The scoring rules keep the numerical result consistent and explainable. |
| Search sources | Tavily and OpenStreetMap | Tavily returns public web results and cited company research. OpenStreetMap supplies location-based business listings for supported markets. |
| Email integration | Zoho Mail OAuth | The business connects its own mailbox and can review the exact sender, recipient, and text before dispatch. |

## Request and data flow

A user submits a form in the Next.js interface. The backend validates the fields and checks the user’s workspace before applying the requested action. A service calls a provider when needed, Prisma saves the result, and the interface displays the resulting CRM state. PostgreSQL supplies the dashboard totals directly from saved records.

---

# Nine project modules

## 1. Account and workspace access

Signup creates a user and a private organization. Login verifies the password and starts a session. Membership links the user to their workspace. The backend uses that membership to scope the leads, business profile, mailbox, and provider settings for each request.

## 2. Business profile and integration settings

A business saves its offer, website, target industries and regions, buyer roles, and optional employee range. Find Leads can use the saved target profile to fill search criteria. Qualification uses that workspace’s criteria. The Settings screen lets the owner manage provider keys and mailbox connections. Saved integration status is available after sign-in.

## 3. Lead discovery

The user selects a country and types or chooses a city and business type. A short description can add details such as independent clinics with published referral forms. Tavily returns candidate websites and excerpts. Where supported, the combined search can also use local map listings. The user checks the company and location before saving it. LeadPilot detects duplicates and preserves the source link.

## 4. Company research and public contact search

Tavily searches a company’s own site for services, history, and past projects. LeadPilot stores each observation with its source and confidence. A separate lookup can surface a published address on the company’s domain for the user to verify. For the Manchester example, the referral page provides evidence for a specific conversation about which callbacks the reception team handles.

## 5. Qualification and agent coordination

The research and qualification agents pass work through LangGraph. The first step saves the source evidence. The next step scores the candidate against the workspace’s target industry, geography, and available company facts. Rules compute the fit score and Qwen can explain the reasoning and missing information. The reviewer uses that evidence to approve, reject, or return the lead for review.

---

# Outreach, meetings, and analytics

## 6. Personalized outreach and draft review

On an approved lead, the user selects a source excerpt and describes the service they want to propose. Local Qwen can turn that information into an editable draft. The draft queue lists saved messages with their subjects and recipients. The user opens the company record to review the full text beside the research that informed it.

## 7. Zoho mail, reply records, and deliverability

The workspace connects a Zoho mailbox with OAuth. Before sending outreach, LeadPilot checks the saved recipient and asks the user to approve the message. The email verification graph checks the address format and the recipient domain’s mail records. After provider acceptance, the CRM can move the lead to Contacted. The user can record a reply and its intent. An explicit opt-out creates a suppression entry checked before later sends. A separate analyzer classifies submitted bounce notices.

## 8. Meeting invitation

The user records an agreed meeting time, supplies a Google Meet guest link, and chooses the time zone shown in the email. LeadPilot creates an invitation preview with the exact sender, recipient, subject, time, and link. After approval, the Zoho adapter handles the send. LeadPilot stores the invitation state on the related company record.

## 9. CRM pipeline and business analytics

The CRM links a company to its evidence, score, draft, reply, and meeting details. The pipeline shows which companies need review, have been approved, or have been contacted. The dashboard uses a world map and colored stage charts to show country totals, pipeline counts, saved drafts, Zoho acceptance, replies, and recorded meetings. A team can see which markets are producing leads and which companies are ready for the next action.

## A complete demonstration

Save a business profile, run a Manchester company search, and open a cited result. Save the company, run research and qualification, approve it, and draft an email from one checked fact. Open the draft queue and confirm that the CRM and dashboard reflect the saved activity. For the meeting demonstration, record an agreed time and prepare a reviewed Meet invitation.

---

# Database and verification

The local PostgreSQL database is **leadpilot_ai**. Prisma connects with the **leadpilot_app** role. In pgAdmin 4, expand **Databases → leadpilot_ai → Schemas → public → Tables** to inspect the records and relationships. The Query Tool can report table counts or verify a saved record.

| Table | Purpose |
| --- | --- |
| User, Organization, Membership | Accounts, business workspaces, and access roles |
| BusinessProfile | Offers, target markets, industries, roles, and company size preferences |
| Lead, LeadEvidence | Prospect records, source URLs, observations, and fit decisions |
| LeadFlow | Draft email, sending state, reply, and confirmed meeting time |
| MailboxConnection, MailboxOAuthState | Mailbox account information, protected tokens, and OAuth state |
| ProviderKey | Encrypted credentials saved for a workspace |
| SuppressedRecipient | Addresses that opted out |
| MeetingInvite | Reviewed invitation text and dispatch state |
| _prisma_migrations | History of schema changes applied to the database |

## Verified results

- **Application checks.** The backend build and frontend type check passed. All 37 backend tests passed.
- **Database checks.** The signed-in test saved and reloaded a business profile, sourced lead, qualification result, draft, reply, suppression entry, and meeting invitation.
- **Live provider checks.** A Tavily search returned two Manchester companies for one credit in the pilot test. The research run added nine excerpts, and Ollama produced the outreach draft.
- **Mailbox checks.** The Zoho connection was verified in PostgreSQL. Automated tests used a simulated mailbox to verify invitation approval, suppression, duplicate dispatch handling, and uncertain send results.
- **Dashboard checks.** The signed-in test verified that the lead appeared in the country totals and its saved draft appeared in the review queue.
