# Hisaab

A money tracker for individuals and small businesses in India: expenses,
income, budgets, reports, and a people-and-dues ledger. The specs live in
[`context/`](context/) and are the source of truth for what to build.

| Part | Folder | Stack |
| --- | --- | --- |
| API | `apps/api` | Java 25, Spring Boot 4, Maven Wrapper, PostgreSQL 16, Flyway |
| Web | `apps/web` | Next.js (App Router), TypeScript, Tailwind, shadcn/ui |

## Prerequisites

- **JDK 25** (e.g. Temurin). Check with `java -version`.
- **Docker** (Docker Desktop on Windows/Mac). Used for local Postgres and for
  the API tests (Testcontainers), so it must be running.
- **Node.js 24** and npm.
- **make** and **Git for Windows** (on Windows). The Makefile uses Git's `sh`
  automatically, so `make` works from cmd, PowerShell, or Git Bash. Git must be
  installed in `C:\Program Files\Git`.

You do not need Maven installed: the project uses the Maven Wrapper
(`apps/api/mvnw`).

## First-time setup

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
cd apps/web && npm ci && cd ../..
```

The `.env` files are gitignored. The example values are local-only and match
`docker/postgres/init-roles.sql`.

## Run it

```bash
make db-up   # start Postgres (port 5432, two database roles) and s3mock (port 9090, attachment files)
make dev     # API on :8080 and web on :3000, together (Ctrl+C stops both)
```

Open <http://localhost:3000>. The home page calls `/api/v1/health` through the
Next.js `/api` proxy and shows the result. The API applies database migrations
on startup. Swagger UI is at <http://localhost:8080/swagger-ui.html> in dev.

Stop the containers with `make db-down`. To wipe the data (database and
attachment files) and re-run the role setup script, run `docker compose down -v`
first.

Attachment files go to an S3-compatible store. Locally that is
[s3mock](https://github.com/adobe/S3Mock) from `docker-compose.yml` (it creates the
bucket itself and does not check credentials); in production it is Cloudflare R2.
The `STORAGE_*` values in `apps/api/.env.example` point at s3mock, and the API will
not start without them.

## Everyday commands

| Command | What it does |
| --- | --- |
| `make db-up` / `make db-down` | Start / stop local Postgres and s3mock |
| `make dev` | Run API and web together (`dev-api`, `dev-web` run one each) |
| `make test-api` | API tests (real Postgres and s3mock through Testcontainers) |
| `make fmt` | Format the Java code (Spotless + google-java-format) |
| `make gen-api` | Regenerate `apps/web/lib/api/schema.d.ts` from the running API |
| `make check` | Everything CI runs: format check, build, tests, lint, typecheck |
| `make backup` | Dump the local database to the local `hisaab-backups` bucket (needs `make db-up`) |

`make gen-api` needs the API running (`make dev-api`) because it reads
`/v3/api-docs`.

## Database roles

Two Postgres roles are created by `docker/postgres/init-roles.sql`:

- `hisaab_owner` owns the schema and runs Flyway migrations.
- `hisaab_app` is what the running API connects as. It owns no tables and
  cannot bypass row-level security.

## Backups

A GitHub Actions workflow (`.github/workflows/backup.yml`) runs
`scripts/backup-db.sh` once a night (scheduled for about 01:47 IST; GitHub starts
scheduled runs when it has capacity, so expect it hours late some nights). It runs `pg_dump` (custom
format, already compressed), checks the file with `pg_restore --list`, and
uploads it to the **backup bucket** as `backups/hisaab-<UTC time>.dump`. It runs
on GitHub, not in the API, so it still happens while a free API instance is
asleep and the database credential never reaches the API. The same script runs
locally with `make backup` (into the `hisaab-backups` bucket in s3mock).

One-time setup before the workflow does anything:

1. **R2:** create a bucket `hisaab-backups` (separate from the attachments
   bucket) and an API token limited to that bucket. Add a lifecycle rule that
   deletes objects under `backups/` after 30 days; the script never deletes.
2. **Database role:** `pg_dump` must read every row, but row-level security hides
   them from normal roles. Create a dedicated role (as the database admin):
   ```sql
   CREATE ROLE hisaab_backup LOGIN BYPASSRLS PASSWORD '<generate one>';
   GRANT pg_read_all_data TO hisaab_backup;
   ```
   Without `BYPASSRLS` the dump fails loudly instead of coming out empty. If the
   host will not let you grant `BYPASSRLS`, use its owner role instead.
3. **GitHub** (Settings > Secrets and variables > Actions): secrets
   `BACKUP_DATABASE_URL` (`postgresql://hisaab_backup:...@host/db?sslmode=require`),
   `BACKUP_STORAGE_ENDPOINT` (`https://<account-id>.r2.cloudflarestorage.com`),
   `BACKUP_STORAGE_BUCKET` (`hisaab-backups`), `BACKUP_STORAGE_ACCESS_KEY`,
   `BACKUP_STORAGE_SECRET_KEY`; and the variable `BACKUP_ENABLED` = `true`.
   Then run the workflow once by hand ("Run workflow") and check the object appears.

GitHub emails you when a scheduled run fails. A public repository with no
activity for 60 days has its schedules switched off, so push something now and then.

**Restore** with the same `pg_restore` version as the dump (the script uses
`postgres:18-alpine`; an older `pg_restore` refuses the file). Download the
object, make an empty database, then:

```bash
docker run --rm -i postgres:18-alpine pg_restore --no-owner -d "<database url>" < hisaab-....dump
```

Use `--clean --if-exists` to overwrite a database that already has the tables.
Restoring prints a few harmless errors and ends with `errors ignored on
restore: N`; everything else still restores. On a server older than 17 one is
`SET transaction_timeout`. On Neon two more are `ALTER DEFAULT PRIVILEGES FOR
ROLE cloud_admin ...` (Neon's own defaults, which your role may not change).
Always compare row counts afterwards.

## Deploy

Web on **Vercel**, API on **Render** (Docker), Postgres on **Neon**, files and
backups on **Cloudflare R2**, a keep-alive on **cron-job.org**. All free tiers.
Credentials live only in each host's environment variables, never in the repo.
Set things up in this order; each step needs something from the one before.

1. **Neon** (Postgres 16, direct connection, not the `-pooler` host).
   Create the roles with **SQL, not the console's "New role" button** (that gives
   a role `BYPASSRLS`, `CREATEDB` and `CREATEROLE`), as the project's admin role:
   ```sql
   CREATE ROLE hisaab_owner LOGIN PASSWORD '<owner password>'
     NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
   CREATE ROLE hisaab_app LOGIN PASSWORD '<app password>'
     NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
   CREATE ROLE hisaab_backup LOGIN BYPASSRLS PASSWORD '<backup password>';
   GRANT pg_read_all_data TO hisaab_backup;
   GRANT hisaab_owner TO CURRENT_USER;
   CREATE DATABASE hisaab OWNER hisaab_owner;
   ```
   Run them one at a time, then switch the editor to the `hisaab` database:
   ```sql
   SET ROLE hisaab_owner;
   REVOKE ALL ON DATABASE hisaab FROM PUBLIC;
   GRANT CONNECT ON DATABASE hisaab TO hisaab_app, hisaab_backup;
   REVOKE CREATE ON SCHEMA public FROM PUBLIC;
   ```
   Check `SELECT rolname, rolsuper, rolbypassrls, rolcreatedb, rolcreaterole FROM
   pg_roles WHERE rolname LIKE 'hisaab%'`: only `hisaab_backup` may show `t`, and
   only under `rolbypassrls`. The roles must exist before the API starts, because
   migration V1 grants to `hisaab_app`. The tables come from Flyway at API start.
2. **R2:** a private bucket for attachments and an API token (Object Read & Write)
   limited to that bucket, separate from the backup bucket's token. Note the
   Access Key ID, Secret Access Key (shown once) and
   `https://<account-id>.r2.cloudflarestorage.com`.
3. **Vercel:** import the repository with **Root Directory** `apps/web`. Deploy
   once to get the production address (`https://<name>.vercel.app`).
4. **Render:** a Web Service from the repository, language Docker, root directory
   `apps/api`, Free instance, same region as Neon, health check path
   `/api/v1/health/ping`. Not `/api/v1/health`: that one queries Neon, so a slow
   or suspended database (a 5 second timeout fails the check) made Render restart
   the API, and a restart takes minutes. Environment variables:

   | Variable | Value |
   |---|---|
   | `SPRING_PROFILES_ACTIVE` | `prod` |
   | `PORT` | `8080` |
   | `DB_URL` | `jdbc:postgresql://<direct host>/hisaab?sslmode=require` |
   | `DB_OWNER_USER`, `DB_OWNER_PASSWORD` | `hisaab_owner` and its password |
   | `DB_APP_USER`, `DB_APP_PASSWORD` | `hisaab_app` and its password |
   | `WEB_ORIGIN` | the Vercel address, no trailing slash, **exactly** (anything else gets 403 on writes) |
   | `JWT_SECRET` | your own: `openssl rand -base64 48` |
   | `STORAGE_ENDPOINT`, `STORAGE_REGION`, `STORAGE_BUCKET`, `STORAGE_ACCESS_KEY`, `STORAGE_SECRET_KEY` | from R2; region `auto` |
   | `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM` | Brevo SMTP (see `apps/api/.env.example`) |
   | `APP_JOBS_POLL_MS` | `900000` (see Keep-alive) |

   The first start applies all migrations; the log ends with `Started
   HisaabApplication`. On the free instance that takes about 3 minutes.
5. **Vercel again:** add `API_URL` (the Render address, no trailing slash) and
   **redeploy**. `next.config.ts` reads it at build time, so setting it alone does
   nothing. Check `<vercel address>/api/v1/health` shows `{"status":"ok","db":"ok"}`.
6. **Keep-alive (cron-job.org):** a job that calls
   `https://<render address>/api/v1/health/ping` every 10 minutes. Render's free
   instance sleeps after 15 idle minutes and takes minutes to wake. `/health/ping`
   does not touch the database. Neon's free plan allows 100 compute-hours a month
   and suspends after 5 idle minutes, but the job poller used to query every 5
   seconds, so an awake API kept it awake all month. `APP_JOBS_POLL_MS=900000` runs
   the poller every 15 minutes; recurring entries and the digest can be up to 15
   minutes late. Watch Neon's usage page. cron-job.org **disables a job after
   repeated failures**. On 1 Dec 2026 every run from 02:50 to 07:00 IST failed (first a
   `403`, then "output too large", each in under a second) although the same URL
   answers `ok` from other networks, so the response came from Render's edge in front
   of the app, not from the API. Turn on the job's failure emails and tick "Save
   responses" in its advanced settings so a failed run shows what came back; check
   the job is still enabled after any outage. A disabled keep-alive means the API
   sleeps and the next visitor waits minutes.
7. **Backups:** point the GitHub secret `BACKUP_DATABASE_URL` at the new database
   as `hisaab_backup` (see Backups above), run the workflow once by hand, restore
   the file into a scratch Postgres and compare row counts with production.

Checks on the live site: sign up, add an expense, set a budget and watch it update
without a reload, attach a small and a 9 MB file, install it on a phone, and add a
recurring rule dated in the past (its entries appear within one poll). Never paste
passwords into chats or issues; if one leaks, reset it (Neon console, Roles, Reset
password) and update the host that uses it.

## Project rules

Read [`CLAUDE.md`](CLAUDE.md) and the files in [`context/`](context/) before
changing anything. Money is always integer paise, never floats.
