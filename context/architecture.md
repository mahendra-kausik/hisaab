# Architecture Context

## Stack

| Layer           | Technology                                                        | Role                                                         |
| --------------- | ----------------------------------------------------------------- | ------------------------------------------------------------ |
| Language        | Java 25 (LTS); fall back to 21 only if a tool below lacks support | Backend language                                             |
| API framework   | Spring Boot (latest stable), Spring Web MVC                       | HTTP API; owns all business logic and validation             |
| Build           | Maven, via the Maven Wrapper (`./mvnw`)                           | Dependencies, build, tests                                   |
| Data access     | Spring Data JPA (Hibernate) + `JdbcTemplate` for reports and RLS  | Entities, repositories, hand-written SQL where clearer       |
| Migrations      | Flyway (plain SQL files)                                          | Schema, RLS policies, grants                                 |
| Connection pool | HikariCP (Spring Boot default) + PostgreSQL JDBC driver           | Database connections                                         |
| Validation      | Jakarta Bean Validation (`spring-boot-starter-validation`)        | Request validation on DTOs                                   |
| Config          | `application.yml` + environment variables, `@ConfigurationProperties` | Typed configuration                                      |
| Security        | Spring Security, BCrypt passwords, JWT via Spring Security OAuth2 Resource Server (Nimbus) | Authentication, rotating refresh tokens     |
| API docs        | springdoc-openapi                                                 | OpenAPI JSON at `/v3/api-docs`, Swagger UI in dev            |
| Database        | PostgreSQL 16 (local: Docker; hosted: Neon)                       | All structured data; row-level security                      |
| Background jobs | Postgres-backed `jobs` table, polled by a `@Scheduled` worker inside the same Spring Boot app | Recurring entries, dues digests, later imports |
| Rate limiting   | Bucket4j (in-memory)                                              | Login and signup throttling                                  |
| Outbound email  | Spring Mail (SMTP); Brevo, single verified sender (no domain) | Daily dues digest to the user; later verification and resets |
| Documents       | Apache PDFBox (PDF statements), Apache POI (Excel export)         | Phase 1.5 exports                                            |
| File storage    | Cloudflare R2 via AWS SDK for Java v2 (S3 client); locally and in tests `adobe/s3mock` | Attachments (U19); nightly database backups (U22) by a GitHub Actions script |
| Web framework   | Next.js (App Router) + TypeScript (strict)                        | Web UI and PWA; proxies `/api` to the API                    |
| UI              | Tailwind CSS + shadcn/ui, Lucide icons                            | Components and styling                                       |
| Web data        | TanStack Query, openapi-typescript, Zod, react-hook-form          | Server state, generated API types, form validation           |
| Charts          | Recharts                                                          | Reports                                                      |
| Hosting         | Web: Vercel. API: Render (Docker). DB: Neon. Files: R2            | Free tiers (live since 30 Nov 2026; see README, Deploy). Worker runs inside the API, so one service. 512 MB RAM, so the JVM heap is capped at `-Xmx300m`. A cron-job.org pinger hits `/api/v1/health/ping` (no database) every 10 min; `APP_JOBS_POLL_MS=900000` keeps Neon's 100 compute-hours a month from running out |
| Testing         | JUnit 5, Spring Boot Test, MockMvc, AssertJ, Testcontainers (real Postgres and s3mock); Vitest for web helpers | Automated verification |
| Code quality    | Spotless (google-java-format), compiler warnings as errors        | Formatting and hygiene                                       |

Not used, on purpose: Lombok (so the code stays explicit
for a developer new to Java; use records and plain
classes instead)
and Hibernate schema generation (`ddl-auto` is
`validate`; Flyway owns the schema).

## System Boundaries

The API is organised **by feature**. Each feature
package holds its own controller, service, repository,
entities, and DTOs. Base package: `in.hisaab`.

- `apps/api/src/main/java/in/hisaab/<feature>/` — one
  package per feature (`auth`, `users`, `workspaces`,
  `accounts`, `categories`, `transactions`, `budgets`,
  `recurring`, `reports`, `parties`, `projects`, `dues`,
  `attachments`, `exports`). Inside each:
  - `XController` — HTTP layer only: maps the request,
    validates the DTO, calls one service method, returns
    a DTO. No business logic or SQL.
  - `XService` — business logic and transaction
    boundaries (`@Transactional`). Owns rules such as
    "outstanding is computed" and "overpayment is
    rejected".
  - `XRepository` — Spring Data JPA repository, or a
    small `JdbcTemplate` query class for hand-written SQL.
  - `X` — JPA entity.
  - `dto/` — Java records for request and response
    bodies. Entities are never returned from controllers.
- `.../common/` — shared code: `web/` (error handler,
  error response shape, pagination), `security/`
  (Spring Security config, JWT, current-user access),
  `db/` (RLS context), `money/` (paise helpers),
  `config/` (typed configuration).
- `.../jobs/` — job queue (enqueue, claim, complete,
  retry), the `@Scheduled` poller, and the
  `JobHandler` interface that feature handlers implement.
- `apps/api/src/main/resources/db/migration/` — Flyway
  SQL migrations (`V1__baseline.sql`, `V2__...`),
  including RLS policies and grants.
- `apps/api/src/main/resources/application.yml` —
  configuration (profiles: `dev`, `test`, `prod`).
- `apps/api/src/test/java/in/hisaab/` — tests, mirroring
  the main package structure.
- `apps/web/app/` — Next.js routes and layouts.
- `apps/web/components/` — Feature components;
  `components/ui/` is shadcn-generated.
- `apps/web/lib/` — API client, generated types
  (`lib/api/schema.d.ts`), query hooks, formatting
  helpers.
- `context/` — Specs; the source of truth for what to
  build.

Dependency direction: controller → service → repository.
A feature may call another feature's **service**, never
its repository.

## Request Flow

Browser → Next.js (same origin) → `/api/*` rewrite →
Spring Boot (Spring Security filter chain → controller →
service → repository) → Postgres.

The browser never calls the API origin directly, so auth
cookies stay first-party. Future mobile clients call the
API directly with a bearer token.

## Storage Model

- **PostgreSQL**: everything structured — users,
  workspaces, memberships, accounts, categories, tags,
  transactions, budgets, recurring rules, parties,
  projects, dues, attachment metadata, jobs, refresh
  tokens, audit log.
- **R2 (object storage)**: attachment files, and nightly
  database dumps in a **separate bucket** (`hisaab-backups`,
  its own token, 30-day lifecycle rule). Exports (CSV, Excel,
  PDF) are built per request and streamed back, never stored. The
  database stores only the object key, MIME type, size,
  file name, and owning workspace. Only `ObjectStorage`
  (package `attachments`) talks to it; files stream through
  the API in both directions, so the browser never sees a
  storage URL. Keys are `workspaces/{workspaceId}/...` and
  never contain a user-supplied name.
- **Backups (U22)**: not part of the API. The workflow
  `.github/workflows/backup.yml` runs `scripts/backup-db.sh`
  nightly (02:00 IST): `pg_dump --format=custom` as a dedicated
  `hisaab_backup` role (`BYPASSRLS` + `pg_read_all_data`; the
  API's `hisaab_app` is refused), a `pg_restore --list` check,
  then upload to `backups/hisaab-<UTC time>.dump`. This is the
  one writer to object storage other than `ObjectStorage`,
  and the only holder of an RLS-bypassing credential, which
  never reaches the API process. It runs on GitHub so it
  survives a sleeping free API instance. Restore needs a
  `pg_restore` at least as new as the dump's `pg_dump`
  (`postgres:18-alpine`); steps are in `README.md`.
- **Browser**: nothing sensitive beyond httpOnly
  cookies. No tokens in localStorage.

## Data Model (Phase 1 and 1.5)

All IDs are UUIDs (`gen_random_uuid()`). All timestamps
are `timestamptz` in UTC. All money is `BIGINT` paise.
Transaction and due amounts are always positive; the
direction comes from the type.

- `users`: id, email (unique, stored lowercased),
  password_hash, name, timezone (default
  `Asia/Kolkata`), period_start_day (1–28, default 1),
  dues_digest_enabled (default true), created_at,
  updated_at.
- `refresh_tokens`: id, user_id, token_hash, family_id,
  expires_at, revoked_at, created_at.
- `workspaces`: id, name, kind (`personal` |
  `business`), created_by, created_at, updated_at.
- `workspace_members`: workspace_id, user_id, role
  (`owner` | `editor` | `viewer`), created_at. Primary
  key (workspace_id, user_id).
- `accounts`: id, workspace_id, name, type (`cash` |
  `bank` | `credit_card` | `wallet`),
  opening_balance_paise (may be negative, e.g. credit
  card dues), archived_at, created_at, updated_at. Names
  are unique per workspace, ignoring case (unique index
  on `workspace_id, lower(name)`). Accounts are archived,
  never deleted.
- `categories`: id, workspace_id, parent_id (nullable;
  one level of nesting only), name, kind (`expense` |
  `income`), is_system, hidden_at, sort_order.
  `is_system` is true for every seeded default: it can be
  renamed or hidden but never deleted. User-added
  categories can be deleted while nothing references them
  (a foreign key violation becomes 409 `category_in_use`).
  A composite foreign key `(parent_id, workspace_id, kind)
  → (id, workspace_id, kind)` makes the database
  guarantee a parent is in the same workspace and of the
  same kind; the one-level rule is checked in the service.
  Sibling names are unique ignoring case (unique index on
  `workspace_id, kind, parent_id, lower(name)` with
  `NULLS NOT DISTINCT`, so Postgres 15+).
- `tags`: id, workspace_id, name (1–50 characters, unique
  per workspace ignoring case), created_at.
  `transaction_tags`: workspace_id, transaction_id, tag_id.
  `transaction_tags` repeats `workspace_id` so it follows the
  standard RLS pattern, and composite foreign keys
  `(transaction_id, workspace_id)` and `(tag_id,
  workspace_id)` keep a transaction and its tags in one
  workspace. Requests and responses carry tags as plain
  names; a tag is created the first time it is used, and
  names match ignoring case (the first spelling wins).
  `GET .../tags` lists names for autocomplete.
- `parties`: id, workspace_id, name, phone, role, notes,
  archived_at, created_at, updated_at.
  - U14 (`V9`): role is one of `buyer`, `seller`, `contractor`,
    `broker`, `supplier`, `tenant`, `friend_family`, `other`;
    names unique per workspace ignoring case (409 `name_taken`);
    RLS like the other tables. Archive only, no delete, so the
    foreign keys from `transactions.party_id` and
    `recurring_rules.party_id` (composite with `workspace_id`)
    need no `ON DELETE` action.
  - Endpoints: `GET|POST /workspaces/{id}/parties` (list
    includes archived ones), `PATCH .../{partyId}` (null = keep,
    empty string clears phone/notes, `archived` flag).
  - Linking: setting a party that is not in the workspace is
    422 `invalid_party`; newly setting an archived one is 422
    `party_archived`, but a link that is already there may stay
    (same rule as archived accounts). Transfers have no party.
    `GET /transactions` and `export.csv` take `party_id`; the
    CSV has a `party` column. The recurring job copies the
    rule's party into each transaction it makes.
  - Statement (U20): `GET /workspaces/{id}/parties/{partyId}/
    statement.pdf` (package `exports`: `PartyStatementController`,
    `PartyStatementService`, `StatementPdf`). All-time, one party,
    VIEWER access, 404 for another workspace's party. The service
    reads dues, transactions, categories and the party through the
    other features' services; `StatementPdf` is a pure renderer
    (strings in, bytes out) using Apache PDFBox and an embedded Noto
    Sans (`resources/fonts/`, OFL; the standard PDF fonts cannot draw
    ₹). Generated on request and streamed back, not stored in R2.
    Lines show date, note (or category) and paid / received; account,
    payment method and tags are left out because the party sees the
    file. Rules: money columns are sized to their widest value and are
    never shortened (only text gets an ellipsis); amounts use Indian
    grouping (₹1,00,000.00) built from the `long` paise, because
    Java's `NumberFormat` cannot group by pairs; a character the font
    cannot draw (PDFBox does no text shaping, so Devanagari) prints as
    `?`.
  - Workspace Excel export (U21): `GET /workspaces/{id}/export.xlsx`
    (package `exports`: `WorkspaceExportController`,
    `WorkspaceExportService`). Every transaction (transfers included)
    and every live due, all time, VIEWER access, no filters. Two
    sheets, Transactions and Dues, read through the other features'
    services (so access checks and RLS apply) in one read-only
    transaction. Apache POI `XSSFWorkbook`, built in memory on request
    and not stored in R2. Amounts are number cells (rupees from the
    `long` paise via `BigDecimal`, the only place a double appears,
    because xlsx stores nothing else) with Indian-grouping number
    format; dates are date cells; text always goes in as a text cell,
    so a note starting with `=` is never run as a formula.
- `projects`: id, workspace_id, name, notes,
  archived_at, created_at, updated_at.
  - U15 (`V10`): same shape as parties, minus phone and role.
    Names are unique per workspace, ignoring case (409
    `name_taken`). Linking from a transaction or recurring
    rule follows the party rules: not in the workspace is 422
    `invalid_project`; newly setting an archived one is 422
    `project_archived`, an existing link may stay. Transfers
    have no project. `GET /transactions` and `export.csv` take
    `project_id`; the CSV has a `project` column (after
    `party`). The recurring job copies the rule's project into
    each transaction it makes.
- `transactions`: id, workspace_id, account_id, type
  (`expense` | `income` | `transfer_out` |
  `transfer_in`), amount_paise (> 0), occurred_on (date,
  in the user's local calendar), category_id (nullable),
  party_id (nullable), project_id (nullable), due_id
  (nullable), payment_method (nullable; `cash` | `upi` |
  `card` | `bank_transfer` | `cheque` | `other`), note
  (up to 500 characters), transfer_group_id
  (set on both rows of a transfer), recurring_rule_id and
  recurrence_date (nullable; unique together), source
  (`manual` now; `statement` | `email` | `sms` |
  `shortcut` later), raw_description and merchant
  (nullable; reserved for Phase 2), created_by,
  created_at, updated_at, deleted_at.
  - U4 (`V5`) creates the table with `transfer_group_id`,
    `source`, `raw_description` and `merchant`. `party_id`,
    `project_id`, `due_id`, `recurring_rule_id` and
    `recurrence_date` are added by the units that create
    the tables they point to (U11, U14–U16; `due_id` in `V11`).
  - Composite foreign keys `(account_id, workspace_id)` and
    `(category_id, workspace_id)` make the database refuse
    a transaction that points at another workspace's
    account or category (foreign key checks ignore RLS).
    `accounts` and `categories` gained
    `UNIQUE (id, workspace_id)` as their targets.
  - CHECK constraints: a transfer type if and only if
    `transfer_group_id` is set; transfers have no category.
  - Category rules in the API: categories are
    expense-only (creating an income category is 422
    `invalid_kind`; the `kind` column stays, and V14
    removed every existing income category). An expense
    uses an expense category and an income uses none (a
    category on an income is 422 `invalid_category`);
    hidden categories are allowed. A category used by any
    transaction, including a soft-deleted one, cannot be
    deleted.
  - Archived accounts: creating a transaction on one, or
    moving one onto it, is 422 `account_archived`. Editing
    a transaction that already lives there, delete and
    restore still work.
  - List order is `occurred_on DESC, created_at DESC, id
    DESC` (newest entered first within a day); the cursor
    is the opaque encoding of those three values. Filters:
    from/to (inclusive), type, account_id, category_id
    (the category and its children), tag (ignoring case),
    and `q`, a case-insensitive search of the note.
  - Edit is `PUT` with the same body as create; optional
    fields left out are cleared. `/transactions` accepts only
    `expense` and `income` (transfer types are 422
    `invalid_type`); transfers go through `/transfers`.
  - Transfers (U5, `V6`): `POST /transfers` writes a
    `transfer_out` row on `from_account_id` and a
    `transfer_in` row on `to_account_id` in one database
    transaction, sharing a new `transfer_group_id` and the
    same amount, date, note and payment method (no category,
    no tags). The transfer's id in every `/transfers` path
    and response is that group id. `GET`, `PUT` (full
    replace, like transactions), `DELETE` (soft-deletes both
    legs) and `POST .../{id}/restore` always act on both
    rows. Both accounts must be different (422
    `same_account`), in the workspace and not archived (the
    same archived rule as transactions: unchanged accounts
    on edit, delete and restore are fine). `V6` adds a unique
    index on `(transfer_group_id, type)`, so a group can
    never have more than one leg of each type.
  - Both legs appear in `GET /transactions` (with
    `transfer_group_id` set) so balances and the list agree.
    `PUT`, `DELETE` and restore on `/transactions/{id}` for
    a transfer leg are refused with 422 `transfer_leg`
    (`details.transfer_group_id` names the transfer to use
    instead), because changing one leg would make money
    appear or vanish.
  - Account balance = opening balance + sum of `income`
    and `transfer_in` − sum of `expense` and
    `transfer_out`, over rows with `deleted_at IS NULL`.
    The sums are native queries in `AccountRepository`
    (not a call into the transactions package, which
    already depends on `AccountService`).
- `budgets`: id, workspace_id, category_id,
  amount_paise, effective_from (a period start date),
  created_at. The budget in effect for a period is the
  latest one with `effective_from` on or before it.
  - U10 (`V7`): `UNIQUE (workspace_id, category_id,
    effective_from)`, composite FK `(category_id,
    workspace_id)` with `ON DELETE CASCADE` (so budgets never
    block a category delete), RLS like the other tables.
    `amount_paise = 0` means "no budget from this period on".
  - `GET /workspaces/{id}/budgets?period=YYYY-MM-DD` (any date
    in the wanted period; default today in the caller's
    timezone) lists budgeted visible top-level expense
    categories with `amount_paise` and `spent_paise`
    (children roll up; only live `expense` rows). `PUT
    /workspaces/{id}/budgets/{categoryId}` sets the amount
    from the current period on (204). Periods come from the
    caller's `period_start_day` via `Period.containing`.
- `recurring_rules`: id, workspace_id, account_id, type
  (`expense` | `income`), amount_paise, category_id,
  party_id, project_id, note, frequency (`weekly` |
  `monthly` | `yearly`), interval_count, anchor_date,
  next_run_on, ends_on, paused_at, created_by.
  - U11 (`V8`): `party_id` (added by U14, `V9`) and `project_id`
    (U15, `V10`) were added later.
    Occurrences are `anchor_date + k * interval`, counted from
    the anchor (no drift past short months). The job creates
    each due occurrence with `INSERT ... ON CONFLICT
    (recurring_rule_id, recurrence_date) DO NOTHING`, so a
    re-run or a catch-up never doubles an entry. A past
    anchor is caught up; resume and a changed schedule skip
    the past. Deleting a rule keeps its transactions (link
    cleared with `ON DELETE SET NULL (recurring_rule_id)`).
  - Endpoints: `GET|POST /workspaces/{id}/recurring`, `PUT|DELETE
    .../{ruleId}`, `POST .../{ruleId}/pause|resume`.
- `dues`: id, workspace_id, party_id, direction
  (`receivable` | `payable`), amount_paise, reason,
  due_date (nullable), project_id, category_id,
  origin_transaction_id (nullable; the money handed over
  when the due was created, e.g. a loan given — an
  expense for a receivable, income for a payable),
  cancelled_at, created_by, created_at, updated_at,
  deleted_at.
  - U16 (`V11`): composite FKs on `party_id`, `project_id`,
    `category_id` and `origin_transaction_id` (workspace-safe),
    RLS like the other tables. `transactions.due_id` (composite FK
    to `dues`) marks a transaction as a **payment**; the origin
    transaction does not carry it, so it is never a payment.
  - Paid = sum of live transactions with that `due_id`;
    outstanding = amount − paid; both are computed, never stored.
    State is derived in `DueState.of`, first match wins: `cancelled`,
    `settled` (outstanding 0), `overdue` (due date before today in
    the caller's timezone), `partially_paid`, `open`.
  - Endpoints: `GET|POST /workspaces/{id}/dues` (`GET` takes
    `party_id`), `GET|PUT .../{dueId}`, `POST .../{dueId}/cancel|reopen`.
    No delete yet. PUT replaces amount, reason, due date, project and
    category; party and direction never change (cancel and recreate).
    The category kind follows the direction (receivable: income,
    payable: expense).
  - Payments go through `POST|PUT /transactions` with `due_id`
    (`GET /transactions` filters by `due_id`). `DuePayments`
    locks the due row (`FOR UPDATE`) and rejects with 422
    `invalid_due`, `due_cancelled`, `payment_type_mismatch`
    (receivable needs income, payable needs expense) or
    `overpayment` (`details.outstanding_paise`). The payment's
    party is forced to the due's party. Editing a payment does not
    count its old amount twice; restoring a deleted payment is
    checked again. Editing a due below what is paid is 422
    `amount_below_paid`.
  - Create accepts an optional `origin` (account, date, category,
    payment method, note): in the same database transaction it
    makes an expense (receivable) or income (payable) for the due's
    amount, party and project, and stores `origin_transaction_id`.
- `dues_digests`: user_id, digest_date, sent_at. Unique
  (user_id, digest_date) so each user gets at most one
  digest per day. User-scoped and written only by the
  worker. RLS policy: `user_id = app_current_user_id()`. The
  `dues.digest` job (`DuesDigestJob`) is one per user, queued at
  signup (and by V12 for existing users) and re-queued for the
  next 08:00 in the user's timezone after each run. It claims the
  day by inserting here, then sends, in one transaction: a failed
  send rolls the claim back so the retry sends. Sending needs
  `MAIL_FROM`; blank means the job runs but sends nothing.
- `attachments`: id, workspace_id, transaction_id or
  due_id, object_key, file_name, mime_type, size_bytes,
  created_by, created_at.
  - U19 (`V13`): exactly one of `transaction_id` / `due_id`
    (`CHECK num_nonnulls(...) = 1`), composite FKs to both parents
    (workspace-safe), `size_bytes` capped at 10 MiB by a CHECK, RLS like
    the other tables. `object_key` is `workspaces/{workspaceId}/attachments/
    {random uuid}`; the user's file name is stored in `file_name` and never
    appears in the key. The key is never returned by the API.
  - Allowed types: `image/jpeg`, `image/png`, `image/webp`, `image/heic`,
    `application/pdf` (415 `unsupported_type`); at most 10 MB (413
    `file_too_large`); empty is 422 `empty_file`; a missing `Content-Length`
    is 411. Transfer legs are refused (422 `transfer_leg`); a cancelled due
    is fine. No count limit per parent.
  - Endpoints: `GET|POST /workspaces/{id}/transactions/{txId}/attachments`,
    `GET|POST /workspaces/{id}/dues/{dueId}/attachments`,
    `GET /workspaces/{id}/attachments/{attId}/content`,
    `DELETE /workspaces/{id}/attachments/{attId}` (204). Reads need viewer,
    upload and delete need editor. The parent must be live and in the
    workspace (checked through `TransactionService.get` / `DueService.get`),
    so a soft-deleted parent hides its attachments (404) and restoring it
    brings them back.
  - **Upload is the raw file as the request body, not multipart:**
    `Content-Type` is the file's type, `?file_name=` its name. It is streamed
    to storage with the declared length and never buffered. Those content
    types are not CORS-safelisted, so the CSRF reasoning in `SecurityConfig`
    still holds. Download streams back through the API with `Content-Type`
    from the stored value, `Content-Disposition: inline`, `X-Content-Type-
    Options: nosniff` and `Content-Security-Policy: sandbox`, so a mislabelled
    file cannot run as a page on our origin.
  - Write order: the row is inserted, then the object is put (a failed put
    rolls the row back). Delete removes the row, and the object only after
    commit; if that removal fails the object is orphaned and logged (a sweep
    job is the upgrade).
  - Storage is any S3-compatible service through one class, `ObjectStorage`
    (AWS SDK v2 `S3Client`, path-style, checksums "when required" for R2).
    Config `app.storage.*` from `STORAGE_*` env vars. Locally and in tests the
    stand-in is `adobe/s3mock` (MinIO's images are no longer published); it
    creates the bucket from an env var and does not check credentials.
- `jobs`: id, workspace_id (nullable for system jobs),
  kind, payload (jsonb), run_at, status (`queued` |
  `running` | `done` | `failed`), attempts, last_error,
  locked_at, created_at. Claimed with
  `SELECT ... FOR UPDATE SKIP LOCKED`.
  - U11 (`V8`): `jobs` has **no RLS and no `workspace_id`**: it
    is a system table like `refresh_tokens`, because the poller
    claims a job before it knows whose it is. It has `user_id`
    instead (the worker runs the handler inside
    `CurrentUser.runAs(user_id)`, so business tables stay under
    RLS) and a nullable `dedupe_key` (unique while `queued`) so
    a rule never has two job chains. The payload is a single
    value (an id). Failures retry after attempts² minutes and
    become `failed` after 5. Jobs due "now" are stamped with the
    database clock. `app.jobs.enabled=false` (test profile)
    turns the poller off.
- `audit_log`: id, workspace_id, user_id, action,
  entity_type, entity_id, at.

## Auth and Access Model

- Users sign up and log in with email + password, hashed
  with Spring Security's `BCryptPasswordEncoder`
  (strength 12).
- Login issues a short-lived access JWT (about 15
  minutes) and a rotating refresh token (about 30 days).
  Refresh tokens are stored hashed; reuse of an
  already-rotated token revokes its whole family.
- Web: both tokens are `httpOnly`, `Secure`,
  `SameSite=Lax` cookies set through the same-origin
  proxy. Mutating requests must be JSON
  (`Content-Type: application/json`). CORS on the API
  allows only the web origin. Spring Security's CSRF
  token protection is turned off because of these three
  measures; record this reasoning in a comment in the
  security config.
- Access JWTs are signed with HMAC-SHA256 (`JWT_SECRET`
  environment variable, at least 32 characters) and
  verified by Spring Security's OAuth2 Resource Server. A
  custom `BearerTokenResolver` (`CookieBearerTokenResolver`)
  reads the token from the access cookie first, then the
  `Authorization` header, and ignores tokens on
  `/api/v1/auth/**` so an expired cookie can never block
  login or refresh.
- Cookies: `hisaab_access` (`Path=/api`, 15 min) and
  `hisaab_refresh` (`Path=/api/v1/auth`, 30 days), so the
  refresh token is only ever sent to auth endpoints. Tokens
  are never returned in a response body; a mobile client
  that needs them gets that added when it exists.
- Endpoints: `POST /api/v1/auth/{signup,login,refresh,logout}`
  (public), `GET` and `PATCH /api/v1/me` (settings; `/me`
  also lists the user's workspaces), `POST /api/v1/workspaces`
  (`{name, kind}`; creates another workspace with its
  default Cash account and categories). Every other route
  requires authentication.
- Every new workspace, including the one signup creates,
  is seeded inside `WorkspaceService.create`'s transaction
  with a Cash account and the default categories for its
  kind (`AccountService.createDefaults`,
  `CategoryService.createDefaults`). The owner membership
  is flushed first because the seed inserts' RLS policy
  checks membership.
- `refresh_tokens` has **no RLS**: refresh arrives before
  any user is known (the token is the credential), and the
  table is user-owned, not workspace-owned. Only the
  SHA-256 hash of a token is stored. Each refresh revokes
  the old token and issues a new one in the same
  `family_id`; presenting a revoked token revokes the whole
  family. Expired rows are not purged yet.
- Signup generates the user id in Java, then runs
  `CurrentUser.runAs(id, ...)` around one transaction that
  creates the user, calls `WorkspaceService.create` for the
  personal workspace, and issues the first tokens. Binding
  the id before the transaction begins lets
  `RlsTransactionManager` tag it normally.
- `CurrentUser.id()` returns the id bound by `runAs` if
  there is one, otherwise the subject of the request's
  `JwtAuthenticationToken`.
- Rate limiting (Bucket4j, in memory, LRU-capped at 10,000
  entries per `BucketCache`): `AuthRateLimitFilter` is a
  coarse per-client-IP flood guard (60 logins per minute, 20
  signups per 10 minutes) that answers 429 with
  `Retry-After`. Behind Vercel many users can share one IP,
  so the real login guard is per email: `AuthService.login`
  allows 5 attempts per minute per email, before any bcrypt
  work, and throws `TooManyRequestsException` (429, no
  `Retry-After`). `server.forward-headers-strategy=native`
  makes the client IP honour `X-Forwarded-For` only from
  trusted proxies.
- CORS is configured in `SecurityConfig` (the earlier
  `WebConfig` was removed) so it runs inside the security
  filter chain.
- Future mobile: the same endpoints; the API also
  accepts `Authorization: Bearer <access token>`.
- Web client (U6): every API call goes through
  `lib/api/client.ts` (`apiFetch`), which turns the error
  body into an `ApiError`. On a 401 from a non-auth path it
  calls `POST /auth/refresh` and retries once; all requests
  share **one** in-flight refresh, because rotation treats
  two refreshes with the same token as reuse and revokes the
  session. The signed-in check is client-side
  (`AppShell` calls `GET /me`, redirects to
  `/login?next=...` on 401): the cookies' paths are `/api` and
  `/api/v1/auth`, so a page request to Next.js never carries
  them and a Next `proxy.ts` could not see the session.
  `?next=` goes through `safeNext` so it can only be a path on
  this site. The active workspace id is kept in
  `localStorage` (`hisaab.workspace`) and read through
  `useWorkspace()`; if it is not one of the user's workspaces
  the personal one is used. It is not a secret, only a
  preference.
- OpenAPI names (U6): springdoc builds the document with its
  own Jackson mapper, which ignores
  `spring.jackson.property-naming-strategy`, so
  `OpenApiConfig` supplies a `ModelResolver` with
  `SNAKE_CASE`. `OpenApiDocsTest` guards it. Response DTO
  fields that are always present carry `@NotNull`, which
  makes the generated TypeScript fields required.
- Data belongs to a workspace, not a user. Users reach a
  workspace through `workspace_members`. Signup creates
  a personal workspace with the user as owner.
- Workspace-scoped routes live under
  `/api/v1/workspaces/{workspaceId}/...`. Services call
  `WorkspaceAccess.require(workspaceId, role)` first;
  non-members get 404 so workspace existence is not
  revealed.
- Phase 1 uses only the `owner` role; `editor` and
  `viewer` exist in the schema for later sharing.
- Postgres RLS is the second line of defense:
  - The API's datasource connects as `hisaab_app`, a role
    that owns no tables and lacks `BYPASSRLS`. Flyway
    runs migrations on startup as `hisaab_owner`
    (separate `spring.flyway.user` / `password`).
  - Every workspace-scoped table has RLS enabled **and
    forced**, with policies that allow only rows whose
    `workspace_id` is in the current user's memberships:
    `workspace_id IN (SELECT workspace_id FROM
    workspace_members WHERE user_id =
    app_current_user_id())`. Copy this pattern for each new
    table.
  - `app_current_user_id()` (SQL function, V2) reads the
    `app.user_id` setting and returns NULL when it is unset
    or empty, so no user means no rows.
  - Exceptions in the bootstrap tables (V2): `users` has
    **no RLS** (it is not workspace-owned, and signup and
    login read it before any user is known; the API only
    queries it by id or email). `workspaces` rows are also
    visible to their `created_by` user, so a workspace can
    be inserted and its owner membership added in the same
    transaction. `workspace_members` shows a user only
    their own rows, and a user may insert only an `owner`
    row for themselves in a workspace they created
    (`app_is_workspace_creator()`). Only SELECT and INSERT
    policies exist on both tables; add UPDATE/DELETE
    policies in the unit that needs them.
  - A custom transaction manager (`RlsTransactionManager`
    in `common/db`, extending `JpaTransactionManager`)
    runs `SELECT set_config('app.user_id', ?, true)`
    right after every transaction begins, using the
    current user from `CurrentUser` (in `common/security`,
    backed by a Java `ScopedValue`, bound with
    `runAs(userId, ...)`). The bean is named
    `transactionManager` so Spring Data uses it. The setting is
    transaction-local, so it is safe with connection
    pooling. With no current user it sets nothing, and
    RLS returns no rows.
  - All database access happens inside service
    transactions. `spring.jpa.open-in-view` is `false`.
  - The worker runs each job inside
    `CurrentUser.runAs(userId, ...)` so the same
    mechanism applies; it never connects as a superuser
    or table owner.

## Invariants

1. Money is stored and transmitted as integer paise
   (`BIGINT` / JSON integer). No floats anywhere in
   storage, the API, or calculations. Conversion to
   rupees happens only for display in the UI.
2. Every workspace-scoped table has a non-null
   `workspace_id`, RLS enabled and forced, and a
   cross-workspace access test.
3. The runtime database role never owns tables and never
   bypasses RLS.
4. Derived values are computed, never stored as editable
   fields: account balances, due outstanding amounts,
   due states, budget usage, report totals. A cache may
   be added later only if it can be rebuilt from source
   rows.
5. A transfer is always a linked pair (`transfer_out` +
   `transfer_in`, same `transfer_group_id`, amount, and
   date) that is created, edited, and deleted together,
   and never counted as income or expense.
6. Request handlers do not run long work (more than about
   1 second) or scheduled work; they enqueue a job.
7. Jobs are idempotent: running a job twice gives the
   same result, enforced with unique constraints (e.g.
   `(recurring_rule_id, recurrence_date)`).
8. The web app never accesses the database or object
   storage directly. The API is the only gateway, so a
   mobile client can be added without backend changes.
9. Transactions and dues are soft-deleted (`deleted_at`).
   Soft-deleted rows are excluded from lists, balances,
   and reports. Hard deletion happens only through
   account deletion.
10. A payment linked to a due must match its direction
    (receivable → income, payable → expense) and its
    party, and can never push the outstanding amount
    below zero. A due's origin transaction (money handed
    over when lending or borrowing) has the opposite
    type, is not a payment, and never reduces the
    outstanding amount.
11. Reminders are only ever sent to the user who owns
    the workspace data. The system never contacts a
    party.
12. Applied migrations are never edited. Every schema
    change is a new Flyway migration.
13. Secrets never appear in code, logs, or the repo.
    Bank statement passwords (Phase 2) are never
    persisted.
