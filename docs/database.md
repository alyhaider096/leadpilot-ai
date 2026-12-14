# PostgreSQL and pgAdmin setup

The local computer already has PostgreSQL 18 running as the `postgresql-x64-18` Windows service. The installed command-line client is at `D:\PostgreSQL\18\bin\psql.exe`; pgAdmin 4 is at `D:\PostgreSQL\18\pgAdmin 4`. Docker is not required for this local setup.

The `leadpilot_ai` database and `leadpilot_app` login exist locally. Prisma migrations create users, organizations, memberships, business profiles, leads, and evidence. The backend writes business profiles and manually entered leads after checking the signed-in user's organization membership.

## Create the application database

For a fresh computer, open pgAdmin 4 and connect to the local PostgreSQL server at `localhost:5432` using the PostgreSQL administrator password chosen during installation. In pgAdmin's Query Tool for the `postgres` database, run the following, replacing the placeholder with a strong password:

```sql
CREATE ROLE leadpilot_app WITH LOGIN PASSWORD 'replace-with-your-own-password';
CREATE DATABASE leadpilot_ai OWNER leadpilot_app;
```

Do not commit the password to Git. Copy `.env.example` to `.env` in the repository root and replace the `DATABASE_URL` value with `postgresql://leadpilot_app:<password>@localhost:5432/leadpilot_ai?schema=public`. URL-encode reserved characters in the password. Set `JWT_SECRET` to a random value of at least 32 characters.

Then run from the repository root:

```powershell
npm run prisma:generate
npm run prisma:deploy
```

After the migration, refresh the `leadpilot_ai` database in pgAdmin. Its `public` schema should contain `User`, `Membership`, `Organization`, `BusinessProfile`, `Lead`, and `LeadEvidence`. The Prisma migration history table will also appear. The application role cannot create Prisma's shadow database, so use `prisma:deploy` for these checked-in migrations rather than `prisma:migrate`.

## Connection boundaries

The backend owns the database connection. Next.js route handlers forward authenticated requests to the backend and never expose `DATABASE_URL`, PostgreSQL credentials, or the JWT to browser JavaScript. The current email validator does not need the database.
