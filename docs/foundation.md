# LeadPilot foundation: run and review

## Local startup in VS Code

Open the repository root in VS Code. PostgreSQL 18 must be running. Put the database URL and a randomly generated `JWT_SECRET` of at least 32 characters in the root `.env`; keep both out of Git. Set `BACKEND_URL=http://127.0.0.1:3100` in `frontend/.env.local` when using the default ports.

Run `npm install` in the root and `npm install` in `frontend/` on a fresh checkout. Run `npm run prisma:generate` and `npm run prisma:deploy` from the root. The VS Code task **LeadPilot: start both** starts NestJS on port 3100 and Next.js on port 3101. Open `http://127.0.0.1:3101/register` to create the first business account. For backend breakpoints, run the **Backend: debug** task and attach using **Attach NestJS (port 9229)**. The app still runs when Ollama and Redis are offline; their later workflows are separate.

## Current data flow

- Signup accepts an email, a password of at least 12 characters, and a business name. The backend hashes the password with Argon2id and creates a user, organization, and owner membership atomically.
- Login returns a 12-hour JWT to the Next.js route handler, which sets an HTTP-only, SameSite=Lax cookie. Browser JavaScript receives account details only. Logout clears that cookie. The backend checks membership on every customer-data request.
- Settings saves the business profile, including offer, target locations and industries, business size range, buyer roles, and exclusions.
- Leads saves manually entered companies with a required source URL and observation. The reviewer can approve, reject, or return a lead to discovery. A source link is evidence provenance, not an automatic verification claim.
- Automated company discovery, decision-maker enrichment, outreach, CSV import, and team invitations are not connected yet.

## API contracts

The backend provides `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `GET/PUT /api/business-profile`, `GET/POST /api/leads`, and `GET/PATCH /api/leads/:id`. Customer-data endpoints require `Authorization: Bearer <JWT>`. Organization ownership is derived from the verified membership, never a client-supplied ID. The frontend exposes corresponding `/api/*` route handlers and keeps the token in its HTTP-only cookie.

Use `npm run test:foundation` for a database-backed smoke test. It creates two temporary organizations, checks auth, profiles, duplicate leads, review transitions, and cross-organization isolation, then removes its test records.
With both local servers running, use `npm run test:frontend-session` to check the Next.js session cookie, backend proxy, and logout flow. It also removes its temporary account.
