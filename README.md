# LeadPilot AI

Read the current [Product Requirements Document](docs/PRD.md) for the intended CRM, seven-agent workflow, provider choices, and a clear implemented-versus-planned checklist.

> Status: early full stack build. The specifications in `.kiro/` describe planned work; the feature list below is the product plan, not a list of completed features.

## Project description

LeadPilot AI is a proposed full-stack, multi-agent platform for B2B lead discovery and outreach management.
Businesses define their services, target industries, locations, company sizes, and decision-maker roles.
A main orchestration agent will search connected business data sources and coordinate research and qualification agents.
The system will check each company against the target profile, record source evidence, and rank prospects in a reviewable shortlist.
After user approval, outreach agents will draft personalized emails, classify replies, and help with follow-ups and meeting scheduling.
A CRM dashboard will track leads and agent activity, while email validation and deliverability checks support contact quality.
The project uses a React-based Next.js frontend, a NestJS backend, and PostgreSQL, with local AI and optional user-provided cloud models planned.

## Implemented now

**Foundation:** Business signup and login create a private organization. Users can save a business profile and manually researched leads with source evidence, then approve or reject them. Next.js stores the 12-hour JWT in an HTTP-only cookie; NestJS checks membership before returning customer data. The public landing, dark CRM overview, pipeline, and source-evidence detail are available. See [foundation setup](docs/foundation.md) and the [delivery checklist](docs/milestones.md).

**Current pilot:** The Discovery screen searches bounded OpenStreetMap listings in four cities and lets a person save selected companies for review. With a server-side Tavily API key, it can also preview up to three cited pages on a candidate's own website. It does not find email addresses or infer buying intent. Approved leads can produce an email draft preview using a saved business profile; local Qwen chooses only a bounded focus and the fallback works without it. Saved leads support three topic searches, fit scoring, a reviewed draft, and one individually approved Zoho send. Inbox sync, automated suppression and calendar invitations remain planned. Record replies and externally confirmed meetings manually. For optional cloud editing configure OPENAI_API_KEY and OPENAI_MODEL in the backend environment. See the [Agenryx pilot brief](docs/agenryx-pilot-brief.md) and [email operations](docs/email-operations.md). The first-user profile preset must be reviewed and saved explicitly.

- `GET /` returns service information.
- `GET /health` returns process health, without checking external services.
- `POST /api/email-validation/validate` checks email syntax with Zod and the recipient domain's MX records. Example request: `{ "email": "person@example.com" }`. It returns `email`, `valid`, `checks.syntax`, `checks.mx`, and a `reason` when validation fails. `checks.mx` is `null` when DNS is unavailable after retries.
- `GET /api/agents/profiles` lists each agent's inputs, logic, result, intended access, allowed tools, approval flag, and model parameters. Qualification, outreach draft, email verification, and submitted bounce classification are active; the remaining roles are marked planned.
- `GET /api/agents/local-model` reports whether the configured Ollama chat and embedding models are installed.
- `POST /api/agents/qualify` scores a manually supplied company against target criteria and asks the local model to explain the result. It remains a development preview until this endpoint is protected by authentication.
- `POST /api/bounce-detection/classify` classifies a submitted delivery notification as hard, soft, blocked, delivered, or unknown and recommends a next action. It does not read a mailbox, update suppression, or resend. It remains a development preview until this endpoint is protected by authentication.

The backend has separate email validation, DNS, bounce, agent, discovery, outreach, and mailbox modules. Email verification runs as a two-step LangGraph workflow: syntax, then MX lookup if syntax passes. Bounce classification uses deterministic rules on submitted delivery notifications. Qualification uses a rule-based fit score with an optional local-model explanation. The DNS module retries temporary lookup errors three times with exponential backoff and caches results for 24 hours in process memory. Cache entries are lost on restart; Redis caching and DNS rate limiting are planned. Search-run history, automated website research, mailbox ingestion, and sending remain planned.

## Planned Features

- **Email Verification**: Pre-send validation with syntax, DNS, and MX record checks
- **Bounce Detection**: Provider ingestion, contact-health updates, and controlled retry handling
- **Suppression Management**: Intelligent contact health tracking and suppression lists
- **Additional Agents**: Orchestration, research, qualification, outreach, conversation, meeting, CRM intelligence, bounce detection, and suppression
- **AI Classification**: Ollama-powered bounce reason classification (Qwen3 4B/8B)
- **Campaign Management**: Sending limits, duplicate prevention, and background processing
- **Deliverability Dashboard**: Comprehensive metrics and reputation monitoring

## Technology Stack

- **In use**: NestJS, TypeScript, Zod, LangGraph, Next.js, React, and CSS
- **In use for accounts and leads**: PostgreSQL, Prisma, JWT, and Argon2
- **In use for local qualification**: Ollama Qwen3 4B Instruct
- **Partially implemented**: Gmail OAuth connection and local Qwen outreach focus. Mailbox sync and sending remain planned.
- **Planned**: BullMQ with Redis, additional agent workflows, and deployment to Vercel plus backend hosting

The current LangGraph workflow is implemented in TypeScript inside NestJS. Python is not part of the running stack; it could be added later as a separate AI service if a specific integration needs it.

## Prerequisites

- Node.js and npm (installation and tests verified with Node.js v24.12.0)
- PostgreSQL 18 and pgAdmin 4 are installed locally; the `leadpilot_ai` database has its initial migration applied. See [database setup](docs/database.md).
- Ollama is needed for local qualification explanations; Redis is needed for future queue workflows

## Installation

```bash
# Install dependencies
npm install

```

Set `DATABASE_URL` and a random `JWT_SECRET` of at least 32 characters in the root `.env`, then run `npm run prisma:deploy`. Accounts and saved leads require PostgreSQL. To run optional local qualification explanations, start Ollama with `qwen3:4b-instruct` installed.

To connect Zoho Mail or Gmail, follow [email operations](docs/email-operations.md). The selected provider's OAuth client ID and secret, exact backend callback URI, and a server-only `MAILBOX_ENCRYPTION_KEY` are required. A connected mailbox cannot send until the remaining approval, suppression, and worker modules are implemented.

## Running the Application

```bash
# Development mode
npm run start:dev

# Production mode
npm run build
npm run start:prod
```

Run the frontend in a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3101` for the frontend. The local backend uses port 3100 through `.env`; `frontend/.env.local` points to it. Set `BACKEND_URL` there if the backend uses another address.

In VS Code, open this repository folder and run **Tasks: Run Task → LeadPilot: start both**. For backend breakpoints, run **Backend: debug** and then **Attach NestJS (port 9229)**.

## Testing

```bash
# Unit tests
npm test

# Compiled LangGraph workflow integration test
npm run test:agent

# Database-backed foundation smoke test
npm run test:foundation

# With both servers running: HTTP-only cookie and logout smoke test
npm run test:frontend-session

# Test coverage
npm run test:cov
```

The foundation smoke scripts use temporary organizations and remove their test data. The older `test:e2e` placeholder still has no Jest configuration.

## Project Structure

```
src/
├── main.ts                 # Application entry point
├── app.module.ts           # Root module
├── app.controller.ts       # Service information and health endpoints
├── agents/                 # Profiles, email verification, local model, qualification
├── auth/                   # Signup, login, JWT, organization membership
├── business-profile/       # Saved target-customer settings
├── database/               # Shared Prisma connection
├── leads/                  # Manual sourced companies and review
├── bounce-detection/       # Submitted delivery-status classification preview
├── dns-validation/         # MX lookup, retries, and process-local cache
└── email-validation/       # Email syntax and domain validation API
frontend/                   # Next.js application and backend proxy route
prisma/                     # PostgreSQL schema and migrations
docs/database.md            # PostgreSQL and pgAdmin setup
```

## API Endpoints

- `GET /` - Service information
- `GET /health` - Health check endpoint
- `POST /api/email-validation/validate` - Validate email syntax and MX records
- `GET /api/agents/profiles` - View active and planned agent profiles
- `GET /api/agents/local-model` - Check local model availability
- `POST /api/agents/qualify` - Preview rule-based lead fit with local explanation
- `POST /api/bounce-detection/classify` - Preview deterministic delivery-status classification
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` - Account and session API
- `GET/PUT /api/business-profile` - Private business profile
- `GET/POST /api/leads`, `GET/PATCH /api/leads/:id` - Private manual leads and review

Campaign and dashboard endpoints are planned but not implemented.

See the [module map](docs/architecture.md), [agent parameters](docs/agents.md), [bounce handling](docs/bounce-detection.md), [lead discovery flow](docs/lead-discovery.md), [Agenryx worked example](docs/agenryx-example.md), [production email and cost plan](docs/production-workflow.md), [local model setup](docs/local-models.md), and [frontend direction](docs/frontend.md) for the planned boundaries.

## License

UNLICENSED

## Final project report

[Download the final project report](docs/LeadPilot-AI-Final-Report.pdf) or read the [editable report](docs/FINAL-REPORT.md).
