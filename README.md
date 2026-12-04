# LeadPilot AI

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

- `GET /` returns service information.
- `GET /health` returns process health, without checking external services.
- `POST /api/email-validation/validate` checks email syntax with Zod and the recipient domain's MX records. Example request: `{ "email": "person@example.com" }`. It returns `email`, `valid`, `checks.syntax`, `checks.mx`, and a `reason` when validation fails. `checks.mx` is `null` when DNS is unavailable after retries.
- `GET /api/agents/profiles` lists the agent roles, status, allowed tools, approval flags, and starting model parameters. Only the email verification workflow is active.

The current backend has separate `EmailValidationModule`, `DnsValidationModule`, and `AgentsModule` modules. Email verification runs as a two-step LangGraph workflow: syntax, then MX lookup if syntax passes. The DNS module retries temporary lookup errors three times with exponential backoff and caches results for 24 hours in process memory. Cache entries are lost on restart; Redis caching and DNS rate limiting are planned. The `frontend/` app has a live agent directory and email validation form; lead discovery remains planned.

## Planned Features

- **Email Verification**: Pre-send validation with syntax, DNS, and MX record checks
- **Bounce Detection**: Automated detection and classification of hard/soft bounces
- **Suppression Management**: Intelligent contact health tracking and suppression lists
- **Additional Agents**: Orchestration, research, qualification, outreach, conversation, meeting, CRM intelligence, bounce detection, and suppression
- **AI Classification**: Ollama-powered bounce reason classification (Qwen3 4B/8B)
- **Campaign Management**: Sending limits, duplicate prevention, and background processing
- **Deliverability Dashboard**: Comprehensive metrics and reputation monitoring

## Technology Stack

- **In use**: NestJS, TypeScript, Zod, LangGraph, Next.js, React, and Tailwind CSS
- **Configured for next modules**: PostgreSQL with Prisma
- **Planned**: BullMQ with Redis, Gmail API, and Ollama inference for later backend features

## Prerequisites

- Node.js and npm (installation and tests verified with Node.js v24.12.0)
- PostgreSQL 18 and pgAdmin 4 are installed locally; the `leadpilot_ai` database has its initial migration applied. See [database setup](docs/database.md).
- Redis and Ollama are needed when their corresponding workflows are implemented

## Installation

```bash
# Install dependencies
npm install

```

The current verification workflow needs no external service or `.env` file. The proposed Qwen3 4B parameters are configuration data only; this workflow does not invoke Ollama. The database schema is prepared for the next modules but is not connected to any live API yet.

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

## Testing

```bash
# Unit tests
npm test

# Compiled LangGraph workflow integration test
npm run test:agent

# Test coverage
npm run test:cov
```

The E2E script is reserved for future work; its test configuration has not been created yet.

## Project Structure

```
src/
├── main.ts                 # Application entry point
├── app.module.ts           # Root module
├── app.controller.ts       # Service information and health endpoints
├── agents/                 # Profiles and LangGraph email verification agent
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

Campaign and dashboard endpoints are planned but not implemented.

See the [module map](docs/architecture.md), [agent parameters](docs/agents.md), [local model setup](docs/local-models.md), and [frontend direction](docs/frontend.md) for the planned boundaries.

## License

UNLICENSED
