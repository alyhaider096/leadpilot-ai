# LeadPilot AI - Email Deliverability and Bounce Detection System

> Status: early NestJS backend. The specifications in `.kiro/` describe planned work; the feature list below is the product plan, not a list of completed features.

## Implemented now

- `GET /` returns service information.
- `GET /health` returns process health, without checking external services.
- `POST /api/email-validation/validate` checks email syntax with Zod and the recipient domain's MX records. Example request: `{ "email": "person@example.com" }`. It returns `email`, `valid`, `checks.syntax`, `checks.mx`, and a `reason` when validation fails. `checks.mx` is `null` when DNS is unavailable after retries.
- `GET /api/agents/profiles` lists the agent roles, status, allowed tools, approval flags, and starting model parameters. Only the email verification workflow is active.

The current backend has separate `EmailValidationModule`, `DnsValidationModule`, and `AgentsModule` modules. Email verification runs as a two-step LangGraph workflow: syntax, then MX lookup if syntax passes. The DNS module retries temporary lookup errors three times with exponential backoff and caches results for 24 hours in process memory. Cache entries are lost on restart; Redis caching and DNS rate limiting are planned. There is no frontend yet.

## Planned Features

- **Email Verification**: Pre-send validation with syntax, DNS, and MX record checks
- **Bounce Detection**: Automated detection and classification of hard/soft bounces
- **Suppression Management**: Intelligent contact health tracking and suppression lists
- **Additional Agents**: Orchestration, research, qualification, outreach, conversation, meeting, CRM intelligence, bounce detection, and suppression
- **AI Classification**: Ollama-powered bounce reason classification (Qwen3 4B/8B)
- **Campaign Management**: Sending limits, duplicate prevention, and background processing
- **Deliverability Dashboard**: Comprehensive metrics and reputation monitoring

## Technology Stack

- **In use**: NestJS, TypeScript, Zod, and LangGraph for email verification
- **Planned**: Next.js and React with TypeScript and Tailwind CSS for the frontend; PostgreSQL with Prisma, BullMQ with Redis, Gmail API, and Ollama for later backend features

## Prerequisites

- Node.js and npm (installation and tests verified with Node.js v24.12.0)
- PostgreSQL, Redis, and Ollama will be needed when their modules are implemented

## Installation

```bash
# Install dependencies
npm install

```

The current verification workflow needs no external service or `.env` file. The proposed Qwen3 4B parameters are configuration data only; this workflow does not invoke Ollama. Prisma scripts are present for later work, but there is no schema or migration yet.

## Running the Application

```bash
# Development mode
npm run start:dev

# Production mode
npm run build
npm run start:prod
```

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
