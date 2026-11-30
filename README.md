# LeadPilot AI - Email Deliverability and Bounce Detection System

> Status: early NestJS backend. The specifications in `.kiro/` describe planned work; the feature list below is the product plan, not a list of completed features.

## Implemented now

- `GET /` returns service information.
- `GET /health` returns process health, without checking external services.
- `POST /api/email-validation/validate` checks email syntax with Zod. Example request: `{ "email": "person@example.com" }`. It returns `email`, `valid`, and a `reason` when invalid. DNS and MX checks are not implemented yet.

The current backend is organized into a root app module and a separate `EmailValidationModule` with its own controller, service, and test. There is no frontend yet.

## Planned Features

- **Email Verification**: Pre-send validation with syntax, DNS, and MX record checks
- **Bounce Detection**: Automated detection and classification of hard/soft bounces
- **Suppression Management**: Intelligent contact health tracking and suppression lists
- **LangGraph Agents**: Multi-agent workflows for email verification, bounce detection, and suppression
- **AI Classification**: Ollama-powered bounce reason classification (Qwen3 4B/8B)
- **Campaign Management**: Sending limits, duplicate prevention, and background processing
- **Deliverability Dashboard**: Comprehensive metrics and reputation monitoring

## Technology Stack

- **In use**: NestJS, TypeScript, and Zod
- **Planned**: PostgreSQL with Prisma, BullMQ with Redis, Gmail API, Ollama, and LangGraph

## Prerequisites

- Node.js and npm (installation and tests verified with Node.js v24.12.0)
- PostgreSQL, Redis, and Ollama will be needed when their modules are implemented

## Installation

```bash
# Install dependencies
npm install

```

The current syntax validation module needs no external service or `.env` file. Prisma scripts are present for later work, but there is no schema or migration yet.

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
└── email-validation/       # Syntax validation module, controller, service, test
```

## API Endpoints

- `GET /` - Service information
- `GET /health` - Health check endpoint
- `POST /api/email-validation/validate` - Validate email syntax

Campaign and dashboard endpoints are planned but not implemented.

See [module map](docs/architecture.md) for the planned module boundaries.

## License

UNLICENSED
