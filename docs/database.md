# PostgreSQL and pgAdmin setup

The local computer already has PostgreSQL 18 running as the `postgresql-x64-18` Windows service. The installed command-line client is at `D:\PostgreSQL\18\bin\psql.exe`; pgAdmin 4 is at `D:\PostgreSQL\18\pgAdmin 4`. Docker is not required for this local setup.

The repository has a Prisma schema for organizations, business profiles, leads, and evidence. These tables are the foundation for lead discovery. The `leadpilot_ai` database and `leadpilot_app` login have been created locally, and the initial migration was applied. No current API writes to these tables yet. Authentication and organization access checks must be implemented before storing customer records through the app.

## Create the application database

For a fresh computer, open pgAdmin 4 and connect to the local PostgreSQL server at `localhost:5432` using the PostgreSQL administrator password chosen during installation. In pgAdmin's Query Tool for the `postgres` database, run the following, replacing the placeholder with a strong password:

```sql
CREATE ROLE leadpilot_app WITH LOGIN PASSWORD 'replace-with-your-own-password';
CREATE DATABASE leadpilot_ai OWNER leadpilot_app;
```

Do not commit the password to Git. Copy `.env.example` to `.env` in the repository root and replace the `DATABASE_URL` value with `postgresql://leadpilot_app:<password>@localhost:5432/leadpilot_ai?schema=public`. URL-encode reserved characters in the password.

Then run from the repository root:

```powershell
npm run prisma:generate
npm run prisma:deploy
```

After the migration, refresh the `leadpilot_ai` database in pgAdmin. Its `public` schema should contain `Organization`, `BusinessProfile`, `Lead`, and `LeadEvidence`. The Prisma migration history table will also appear.

## Connection boundaries

The backend owns the database connection. The Next.js frontend must call backend APIs and must never receive `DATABASE_URL` or PostgreSQL credentials. The current email validator does not need the database. Future business profile and lead APIs will use these tables after authentication and tenant checks are in place.
