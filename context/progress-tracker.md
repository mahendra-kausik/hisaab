# Progress Tracker

Update this file after every meaningful implementation
change.

## Current Phase

- Phase 1 (manual tracker) — code complete (U0–U13 done)
- Phase 1.5 (people & dues) — code complete (U14–U22 done)

## Current Goal

- Phase 1.6 (phone) — code complete (U23–U24 done). Patch-ups U25–U27 done
  (U27 = pre-deploy fixes).
- Redesign (U29-U32, 1 Dec 2026): new "J-Card" look (graphite spine, gold stripe,
  hand-lettered headings), a real Home page, every page restyled, then the review
  follow-ups (U32). Web only.
- Deployed (U28, 30 Nov 2026): the app is live. Remaining: the watch list in
  Open Questions (first digest, first scheduled backup, Neon usage).

## Completed

- **U0 — Repo scaffold (16 Nov 2026):** monorepo; Docker
  Postgres 16 with `hisaab_owner` / `hisaab_app` roles;
  Spring Boot 4.1.2 API with `GET /api/v1/health` (real DB
  round trip), Flyway baseline, error handler, Testcontainers
  tests (9 passing); Next.js 16 + Tailwind + shadcn with theme
  tokens, `/api` proxy, TanStack Query, money helpers (15
  Vitest tests); Makefile, `.env.example` files, CI workflow.
  `make db-up && make dev` and `make check` both verified.
- **U1 — Core schema & RLS foundation (16 Nov 2026):**
  Flyway `V2` creates `users`, `workspaces`,
  `workspace_members` with RLS (enabled and forced on the
  two workspace tables), `app_current_user_id()` and
  `app_is_workspace_creator()`. Java: `CurrentUser`
  (`ScopedValue`), `RlsTransactionManager`,
  `WorkspaceService.create`, `WorkspaceAccess.require`,
  `LowercaseEnumConverter`. 13 new tests (22 total) incl.
  two users proving isolation by raw SQL. `make check`
  passes. No endpoints yet. Not run by hand: `make dev`
  (the tests boot the full app against the same roles and
  migrations).
- **U2 — Auth API (17 Nov 2026):** `POST /api/v1/auth/signup`,
  `login`, `refresh` (rotation + reuse detection), `logout`;
  `GET` / `PATCH /api/v1/me`. Flyway `V3` adds
  `refresh_tokens`. Spring Security with httpOnly cookies
  (also accepts a bearer header), Nimbus HS256 access JWTs,
  BCrypt strength 12, Bucket4j limits on login and signup.
  Signup creates the user and personal workspace in one
  transaction. 27 new tests (49 total); `make check` passes
  and the flow was also run by hand with curl against
  `make dev-api` (signup, me, refresh, patch, logout, 429).
  Not done here: default categories and the Cash account
  (U3 hooks into `WorkspaceService.create`).
- **U3 — Accounts & categories API (17 Nov 2026):** Flyway
  `V4` adds `accounts` and `categories`, both with RLS
  enabled and forced. Endpoints under
  `/api/v1/workspaces/{id}/`: `accounts` (GET, POST, PATCH;
  archive through PATCH, no DELETE) and `categories` (GET,
  POST, PATCH, DELETE), plus a new `POST /api/v1/workspaces`.
  `WorkspaceService.create` now seeds a Cash account and the
  default categories for the workspace kind, so signup
  already gives a usable workspace. Accounts return
  `balance_paise`, which equals the opening balance until U4
  adds transactions. 36 new tests (85 total); `make check`
  passes, the flow was run by hand against `make dev-api`, and
  `schema.d.ts` was regenerated with `make gen-api`.

- **U4 — Transactions API (17 Nov 2026):** Flyway `V5` adds
  `transactions`, `tags` and `transaction_tags`, all with RLS
  enabled and forced, plus composite foreign keys so a row
  cannot point at another workspace's account, category or
  tag. Endpoints under `/api/v1/workspaces/{id}/`:
  `transactions` (GET list, POST, GET one, PUT, DELETE,
  `POST .../{id}/restore`) and `tags` (GET names). The list
  filters by date range, type, account, category (including
  subcategories), tag and note text, with cursor pagination.
  Account `balance_paise` is now real (opening balance plus
  inflows minus outflows of live transactions). 28 new tests
  (113 total); `make check` passes, the flow was run by hand
  against `make dev-api`, and `schema.d.ts` was regenerated.
  Only expense and income are accepted; transfers are U5.
- **U5 — Transfers API (17 Nov 2026):** Flyway `V6` adds a
  unique index on `(transfer_group_id, type)`; no new table.
  Endpoints under `/api/v1/workspaces/{id}/transfers`: `POST`,
  `GET /{id}`, `PUT /{id}`, `DELETE /{id}`, `POST /{id}/restore`.
  A transfer is two `transactions` rows (out + in) written
  and changed together in one database transaction; its id is
  the shared `transfer_group_id`. Both legs show in
  `GET /transactions` with `transfer_group_id`, and balances
  move on both accounts. `PUT`, `DELETE` and restore on a
  transfer leg through `/transactions/{id}` are 422
  `transfer_leg`. 14 new tests (127 total); the flow was run
  by hand against `make dev-api`, and `schema.d.ts` was
  regenerated.
- **U6 — Web shell (18 Nov 2026):** `/login` and `/signup`
  (Zod-validated, show the API's error messages), and a
  signed-in shell for every other page: 240px sidebar on
  desktop, slide-over menu under 768px, workspace switcher
  with "New workspace", and a System / Light / Dark theme
  choice in the user menu, plus log out. Home is a placeholder
  greeting. All API calls go through `lib/api/client.ts`, which
  refreshes an expired session once, shared across concurrent
  requests. Before the web work, an API fix (commit `dad9411`):
  springdoc ignored the snake_case setting, so every generated
  type was camelCase while the JSON is snake_case; `OpenApiConfig`
  fixes that, `schema.d.ts` was regenerated. 1 new API test (128
  total), 9 new web tests (23 total); `make check` passes. The
  auth flow was run by hand with curl through the Next.js proxy
  and then in Chrome (Claude in Chrome): signup validation and
  signup, login with a wrong and a right password, log out and the
  redirect back to `/login?next=%2F`, the theme choice surviving a
  reload, the workspace switcher and new-workspace dialog (the new
  workspace stayed active after a reload), and the slide-over menu
  in a 360px-wide frame (no horizontal overflow, Esc closes it and
  focus returns to the menu button). The browser check found and
  fixed three bugs, listed under "U6 decisions".
- **U7 — Web transactions (19 Nov 2026):** the Transactions page
  (`/transactions`): entries grouped by date with a net daily
  total (income minus expense; transfers left out), "Load more"
  paging, search on notes plus type, account, category, tag and
  date-range filters kept in the URL, and a row menu with Edit and
  Delete. The quick-add dialog (sidebar Add button or the `N` key
  from any signed-in page) adds an expense, income or transfer and
  edits an existing one; Delete takes effect at once and shows an
  8-second Undo toast. Before the web work, an API fix (commit
  `8a8e509`): response fields that are never null are marked
  `@NotNull`, so the generated TypeScript types are no longer all
  optional. New: `sonner` (toasts, through the shadcn CLI) and the
  shadcn `combobox` for the category picker. 13 new web tests (36
  total), no new API tests beyond one OpenAPI assertion (128 total);
  `make check` passes. Checked by hand in Chrome against the
  running API: add, edit and delete with Undo for each type,
  balances after a transfer edit, delete and Undo of a transfer,
  every filter, 63 rows loaded across two pages, validation
  messages, dark theme, and a 360px-wide frame (no horizontal
  overflow); the console had no errors.

- **U8 — Web accounts & categories (19 Nov 2026):** two new pages
  with their own sidebar links. `/accounts` lists open accounts and
  an "Archived" section with balances (a negative one shows
  `−₹12,000`), add and edit in one dialog, Archive / Unarchive from
  the row menu, and each row links to the Transactions page filtered
  to that account. `/categories` shows Expense and Income as
  parent/subcategory lists with add, rename, add subcategory, Hide /
  Show and Delete (custom categories only, through a confirm
  dialog). Web only, no API change. 7 new web tests (43 total);
  lint, typecheck and `npm run build` pass. `make check` as a whole
  was not run (no API files changed). Checked by hand in Chrome:
  signup, add a credit card with `-12000`, archive, hide a parent
  (badge and muted children), add and delete a custom category,
  no console errors. In a second pass: the duplicate-name error
  (case-insensitive), edit with the negative opening balance
  prefilled, unarchive, the row link opening Transactions filtered
  to the account, the "in use" message when deleting a category a
  transaction uses, Esc closing a dialog, the quick-add picker
  without the hidden Food group, and no horizontal overflow at 360px
  (same-origin iframe) on both pages. Only the dark theme was seen;
  light was not compared.
- **U9 — Web settings (19 Nov 2026):** `/settings` page (sidebar
  link now active) with name, timezone (native select from
  `Intl.supportedValuesOf`), "Month starts on day" (1–28) and the
  dues digest checkbox. Saving sends only the changed fields
  (`changedSettings`, `lib/settings.ts`) through `useUpdateSettings`,
  which seeds the `me` cache from the PATCH answer. Web only, no API
  change. 2 new web tests (45 total); lint and typecheck pass.
  `make check` was not run. Checked by hand in Chrome: defaults
  shown, change all four fields and save (toast, sidebar name
  updates), values persist after reload, empty name shows "Enter a
  name", no console errors. Not verified: 360px layout (the window
  resize did not narrow the page), "Today" shifting after a timezone
  change, ticking the digest back on, light theme. Known gap: the
  browser's timezone list may hold zone names the Java API rejects
  (400 `invalid_timezone`); the form shows the error.
- **U10 — Budgets (19 Nov 2026):** `V7__budgets.sql` (RLS, composite
  FK to categories with `ON DELETE CASCADE`), `in.hisaab.budgets`
  (`Period` maths, `Budget`, `BudgetRepository.usage` native query,
  `BudgetService`, `BudgetController`). `GET /workspaces/{id}/budgets
  ?period=<any date>` returns the period (from the caller's timezone
  and period start day) with each budgeted top-level expense
  category's amount and spent paise (children roll up; income,
  transfers and deleted rows excluded). `PUT .../budgets/{categoryId}`
  `{amount_paise}` writes the row for the current period (0 removes;
  earlier periods keep their amounts, later ones inherit). Web:
  `/budgets` with prev/next period arrows (`?period=`), progress
  bars (amber from 80%, red over 100%, "Over by ₹x"), inline edit,
  "No budget yet" list; sidebar link active. 10 new API tests (138
  total, all pass) and 9 new web tests (51 total); lint and
  typecheck and `npm run build` pass. Checked by hand in Chrome at
  1280px: warning (amber, 85%) and over (red, "Over by") states, a
  subcategory expense rolling up into its parent, prev period
  read-only and empty, inline edit prefilled and saved, no console
  errors. Not verified: 360px layout, light theme.
- **U11 — Recurring (19 Nov 2026):** `V8__jobs_recurring.sql`:
  `jobs` (system table, **no RLS and no `workspace_id`**, so
  `RlsIsolationTest` still finds only workspace tables),
  `recurring_rules` (RLS, composite FKs), and
  `transactions.recurring_rule_id` / `recurrence_date` with
  `UNIQUE (recurring_rule_id, recurrence_date)`. `in.hisaab.jobs`:
  `JobQueue` (JdbcTemplate: enqueue with a dedupe key, claim with
  `FOR UPDATE SKIP LOCKED`, done, retry after attempts² minutes,
  `failed` after 5, requeue stale), `JobHandler`, `JobPoller`
  (`@Scheduled` every 5 s, runs each job inside
  `CurrentUser.runAs(job.userId)`), `JobsConfig` (`@EnableScheduling`,
  off in tests via `app.jobs.enabled=false`). `in.hisaab.recurring`:
  `Recurrence` (dates counted from the anchor, so a monthly rule on
  the 31st does not drift), `RecurringRule`, `RecurringService`
  (CRUD, pause/resume, and the `recurring.materialize` job handler),
  `RecurringController`. Endpoints under
  `/workspaces/{id}/recurring`: `GET`, `POST`, `PUT /{id}`,
  `POST /{id}/pause|resume`, `DELETE /{id}`. A past first date is
  caught up by the job; resume and a changed schedule do not
  backfill; delete keeps the transactions already made. Web:
  `/recurring` list (frequency, next dates, paused badge, edit /
  pause / resume / delete) and add/edit dialog; sidebar link active.
  9 new API tests (147 total) and 3 new web tests; `make check`
  passes. Smoke-tested the real `@Scheduled` poller against the dev
  API: a weekly rule starting 14 days ago produced 3 transactions
  within 9 s and the next dates moved forward. **Not verified:**
  the 360px layout (the browser window would not shrink below
  desktop width). Checked by hand in Chrome on the desktop layout:
  empty state, add dialog, weekly rule with a past date created 3
  transactions via the poller, row text "Every week · Next 26 Nov
  2026, then …", pause (badge + toast). Edit, resume and delete
  were not clicked through in the browser (covered by API tests).
- **U12 — Monthly report (19 Nov 2026):** `in.hisaab.reports`:
  `ReportQueries` (JdbcTemplate; four queries that all count only
  live `income`/`expense` rows dated in `[start, end)`, so transfers
  and soft-deleted rows can never enter a total), `ReportService`
  (reuses `budgets.Period` for the period and the previous one;
  zero-fills every day so the bar chart has no gaps), `ReportController`
  (`GET /workspaces/{id}/reports/monthly?period=YYYY-MM-DD`, any date
  inside the wanted period, omitted = current) and `dto/MonthlyReport`
  (totals, previous totals, `by_category`, `daily`, `top_expenses`).
  Subcategories roll up into their top-level category; expenses with
  no category appear as "Uncategorized", so `by_category` always sums
  to the expense total. Web: `/reports` page with period navigation,
  income / expense / net cards with % change vs the previous period
  (`lib/reports.ts`, tested), Recharts donut + table, daily bar chart
  and top-5 list; sidebar link active. Added dependency: `recharts`.
  5 new API tests (152 total: reconciliation with a transfer and a
  deleted row excluded, leap vs non-leap February, start day 15
  boundary, top-5 cap, other workspace 404) and 1 new web test file;
  `make check` passes. **Browser pass (Chrome, dev API + web, seeded
  Nov/Oct data):** at 1280px the cards, donut + table, daily bars and
  top 5 all matched the seeded transactions (₹80,000 / ₹49,900 /
  ₹30,100; +7% / +150% / −45% vs October); the previous-period button
  loaded October correctly with "Nothing in the previous period"
  for September; no console errors. 360px was checked in a 360px
  same-origin iframe because the browser window will not shrink: no
  horizontal overflow, cards stack, chart fits. That pass found the
  daily chart's Y-axis labels clipped, fixed by widening the axis
  (`width={76}`). Not clicked through: the donut tooltip, light theme.
- **U13 — CSV export (19 Nov 2026):** `GET
  /workspaces/{id}/transactions/export.csv` takes the same filters as
  the list and returns `text/csv` (UTF-8 BOM, CRLF, RFC 4180 quoting,
  amount in rupees from paise via `BigDecimal`, cells starting with
  `= + - @` get a leading `'` against spreadsheet formulas). Built by
  `TransactionExportService`, which pages through
  `TransactionService.list` (so access checks, RLS and soft-delete
  rules are reused) and looks up account/category names once. Web:
  "Export CSV" link on the Transactions page carrying the current
  filters. 2 new API tests (filter + quoting + formula guard; other
  workspace's rows and non-members excluded). `make check` passes
  (154 API, 57 web tests). **Browser pass (Chrome, dev API + web):**
  the Export CSV link's URL, fetched from the page, returned 200 with
  all 8 seeded rows matching the list (names resolved, amounts in
  rupees); `?from=2026-11-10&to=2026-11-15` returned only the 2 rows in
  range; raw bytes start with the UTF-8 BOM. The first try returned 400
  because the dev API on 8080 was an old build without the route;
  restarting it fixed that. Not checked: the real file save from
  clicking the button, the `Content-Disposition` header (the browser
  tool hides headers; the API test covers it), opening in Excel.
- **U14 — Parties (19 Nov 2026):** API: `V9__parties.sql` (`parties`
  with RLS, unique name per workspace ignoring case; `party_id` with a
  composite FK on `transactions` and `recurring_rules`), package
  `in.hisaab.parties` (`PartyRole`, `Party`, `PartyRepository`,
  `PartyService` with `requireOpen`, `PartyController`, DTOs).
  Endpoints `GET|POST /workspaces/{id}/parties`, `PATCH .../{partyId}`
  (archive only, no delete). Transactions and recurring rules accept
  `party_id` (422 `invalid_party` / `party_archived`; an archived party
  already linked may stay); `GET /transactions` and `export.csv` filter
  by `party_id`; the CSV gained a `party` column; the recurring job
  copies the party. Web: `/parties` page (add, edit, archive), shared
  `PartySelect` in quick-add and the recurring dialog, Party filter,
  list rows show the party name when there is no note; sidebar link.
  5 new API tests (`PartiesApiTest`; 159 total), `RlsIsolationTest`
  now lists `parties`, CSV test updated for the new column. `make
  check` passes (159 API, 57 web). **Browser pass (Chrome, dev API +
  web):** added a party in the dialog, archived one (moved to
  "Archived" with a toast), clicking a party opened Transactions
  filtered to it, the row showed the party name, the edit dialog had
  the party preselected and left out the archived one, the export link
  returned the row with `Ramesh Kumar` in the party column; no console
  errors; at 360px (same-origin iframe) the Parties and Transactions
  pages had no horizontal overflow. Not clicked through: the recurring
  dialog's party select (covered by an API test), light theme.
- **U15 — Projects (19 Nov 2026):** a near-copy of U14 minus phone and
  role. API: `V10__projects.sql` (`projects` with RLS, unique name per
  workspace ignoring case; `project_id` with a composite FK on
  `transactions` and `recurring_rules`), package `in.hisaab.projects`
  (`Project`, `ProjectRepository`, `ProjectService` with
  `requireOpen`, `ProjectController`, DTOs). Endpoints
  `GET|POST /workspaces/{id}/projects`, `PATCH .../{projectId}`
  (archive only). Transactions and recurring rules accept
  `project_id` (422 `invalid_project` / `project_archived`; an
  archived project already linked may stay); `GET /transactions` and
  `export.csv` filter by `project_id`; the CSV gained a `project`
  column after `party`; the recurring job copies the project. Web:
  `/projects` page, `ProjectSelect` in quick-add and the recurring
  dialog, Project filter, project name chip on list rows, sidebar
  link. 5 new API tests (`ProjectsApiTest`; 164 total), `RlsIsolationTest`
  lists `projects`, CSV test updated. API tests, web lint, typecheck,
  57 web tests and the production build pass. The browser pass was
  first skipped (an old dev API held port 8080) and done on 21 Nov;
  see the U15 session note.
- **U16 — Dues API (20 Nov 2026):** API only. `V11__dues.sql` (`dues`
  with RLS and composite FKs to parties, projects, categories and the
  origin transaction; `transactions.due_id`), package `in.hisaab.dues`
  (`Due`, `DueDirection`, `DueState`, `DueRepository`, `DuePayments`,
  `DueService`, `DueController`, DTOs). Endpoints
  `GET|POST /workspaces/{id}/dues`, `GET|PUT .../{dueId}`,
  `POST .../{dueId}/cancel|reopen`. Payments are ordinary transactions
  sent with `due_id` (`GET /transactions?due_id=` lists them); the
  origin transaction ("money handed over") is created with the due and
  is not a payment. Paid, outstanding and state are computed. 7 new
  API tests (`DuesApiTest`; 171 total) cover spec checks 6 and 8;
  `RlsIsolationTest` lists `dues`. Decisions (20 Nov): payments via
  `due_id` on `/transactions`; party and direction fixed after create;
  cancel and reopen, no delete yet; the client picks the origin's
  category. Web types regenerated; no web code (U17).
- **U17 — Web dues (20 Nov 2026):** web only. `/dues` page
  (`components/dues/{dues-view,due-row,due-dialog,payment-dialog}.tsx`),
  party ledger at `/parties/{id}` (`components/parties/party-ledger.tsx`),
  `lib/queries/dues.ts`, pure helpers in `lib/dues.ts` (`dueSection`,
  `dueWhen`, `partyNet`, `partyTotals`; `lib/dues.test.ts`), sidebar Dues
  link, party rows now open the ledger. Decisions (20 Nov): net balance =
  receivable outstanding − payable outstanding from the party's dues;
  total paid / received are summed in the browser over all pages of
  `/transactions?party_id=` (`usePartyTotals`; an API SUM endpoint is the
  upgrade if a party has thousands of rows). **Bug fixed along the way:**
  editing a payment in quick-add sent a `PUT` without `due_id`, silently
  unlinking it from its due; `Row` now carries `dueId` and the edit sends
  it back. Any transaction change now also refetches `dues`. A dynamic
  route broke `next build` (the shell's `usePathname()` is unknown at
  build time), so `app/(app)/layout.tsx` wraps `AppShell` in `<Suspense>`.
  `make check` passes (171 API, 63 web, production build). **Browser pass
  (Chrome, dev API + web, 20 Nov):** added a receivable of ₹10,000 due
  yesterday with "handed over" (landed in Overdue, "1 day overdue"; Cash
  went to −₹10,000); an overpayment of ₹20,000 showed "Payment is more
  than the outstanding amount"; a ₹4,000 payment left "They owe you
  ₹6,000 of ₹10,000"; the party ledger showed paid ₹10,000, received
  ₹4,000, net "They owe you ₹6,000" and Parties stayed highlighted in
  the sidebar; editing the payment with no change kept it linked
  (outstanding still ₹6,000, one linked payment); cancel moved the due
  to Cancelled with the amount struck through and reopen brought it
  back; no console errors (tracked from the first check, so earlier page
  loads are not covered); `/dues` and the ledger had no horizontal
  overflow at 360px (same-origin iframe). Not clicked through: editing a
  due, the payable direction, the project select, light theme.
- **U19 (API half) — Attachments (21 Nov 2026):** `V13__attachments.sql`
  (`attachments` with RLS, composite FKs to transactions and dues, exactly
  one parent, 10 MiB CHECK), package `in.hisaab.attachments`
  (`ObjectStorage` = the only class that talks to S3/R2, `Attachment`,
  `AttachmentRepository`, `AttachmentService`, `AttachmentController`,
  `UploadRejectedException`, `StorageProperties`, `dto/AttachmentResponse`).
  Endpoints: `GET|POST` on `/transactions/{id}/attachments` and
  `/dues/{id}/attachments`, `GET /attachments/{id}/content`, `DELETE
  /attachments/{id}`. Upload is the raw file as the body (not multipart).
  7 new tests (`AttachmentsApiTest`), `RlsIsolationTest` lists `attachments`;
  `make check` passes (183 API, 65 web, production build). Smoke-tested over
  real HTTP against the dev API and s3mock: upload 201, list, download with
  identical bytes and the nosniff/sandbox headers, 415, 413, chunked upload
  411 (nothing stored), delete 204 with the object gone from the bucket,
  401 without login. Decisions (21 Nov): storage stand-in for R2 is
  **adobe/s3mock 5.2.3** because MinIO's images can no longer be pulled from
  Docker Hub or Quay (the plan said MinIO); it creates the bucket from an env
  var, so no init container; docker-compose service is `s3` (port 9090) and
  `make db-up` starts it. The AWS SDK uses the small URL-connection HTTP client
  (Apache and Netty excluded) and `WHEN_REQUIRED` checksums, which R2 needs.
  New required env vars `STORAGE_ENDPOINT`, `STORAGE_BUCKET`,
  `STORAGE_ACCESS_KEY`, `STORAGE_SECRET_KEY` (`STORAGE_REGION` defaults to
  `auto`); the API will not start without them, so copy the new block from
  `.env.example`. Not verified: a real R2 bucket (deploy-time env vars only);
  real R2 may differ from s3mock on error details.
- **U19 (web half) — Attachments UI (21 Nov 2026):** web only.
  `components/attachments/attachment-list.tsx` is an "Attachments" section
  in the transaction edit dialog (not for transfers) and the due edit dialog:
  list (name, size, link that opens the file in a new tab), "Attach file"
  and a Remove button with an inline Keep / Remove confirm. Files upload and
  delete at once, not on Save. Create mode shows "Save first, then edit to
  attach photos or PDFs." `lib/queries/attachments.ts` (hooks and
  `attachmentUrl`), `lib/attachments.ts` (type and 10 MB checks, same limits
  as the API, tested), `formatBytes` in `lib/format.ts` (tested), and
  `apiFetch` now accepts a raw `body` (a `File`). 9 new web tests (72 total).
  **Browser pass (Chrome, dev API + web, 21 Nov):** attached a PDF to an
  expense and it listed with its size; a file of exactly 10 MB went through
  the Next proxy and downloaded back as all 10,485,760 bytes with `nosniff`;
  a text file and one 10 MB + 1 byte were refused in the form with the
  expected messages and added nothing; Remove then Keep left the file,
  Remove then Remove deleted it; one more upload added exactly one row;
  a due got a JPEG that opens inline (200, `image/jpeg`); create mode shows
  the hint and no button; the Transfer form shows no section; at 360px
  (same-origin iframe) the dialog has no horizontal overflow and the buttons
  are 44px; no console errors (tracked only from the last third of the pass).
  Not checked: the real OS file picker (the pass handed the input in-page
  `File` objects, which runs the same change handler), HEIC with an empty
  type in a real browser, the light theme, clicking the link to see the new
  tab. A duplicate row seen once came from the browser tool re-running a
  script, not from the app (a controlled single upload added one row).
- **U20 — Per-party PDF statement (24 Nov 2026):** `GET /workspaces/{id}/
  parties/{partyId}/statement.pdf` (all time, VIEWER, 404 for a party outside
  the workspace). API: package `in.hisaab.exports` (`PartyStatementController`,
  `PartyStatementService`, `StatementPdf`), `PartyService.get`, PDFBox 3.0.8
  (`pdfbox.version` in `pom.xml`), embedded Noto Sans in `resources/fonts/`.
  Web: an outline "Download statement" `<a download>` on the party ledger.
  Decisions (24 Nov): all time, no date range; lines show date, note (else
  category), paid, received, and leave out account, payment method and tags
  because the party sees the file; characters the font cannot draw print as `?`.
  Two bugs found by *looking* at the rendered PDF, not by the text assertions:
  money was cut short with an ellipsis in a narrow column, and a long party name
  ran off the page. Now money columns are sized to their widest value and only
  text is shortened; both have a test. Also found: `NumberFormat` with `en-IN`
  groups by thousands (₹100,000.00), not lakhs, so amounts are formatted by hand
  from the `long` paise (`PartyStatementService.money`, `MoneyFormatTest`).
  Not stored in R2: built per request. 6 new API tests (189 total), 72 web
  tests; `make check` parts pass (API `spotless:check verify`, web lint,
  typecheck, tests, build). **Browser pass (Chrome, dev API + web, 24 Nov):**
  the button shows beside "Add due" at 44px; fetching its URL in the page with
  the session returned 200, `application/pdf`, an attachment disposition and a
  `%PDF-` body through the Next proxy; no horizontal overflow at 360px
  (same-origin iframe); no console errors (tracked from after the page loaded).
  A 2-page, 45-row PDF and a crore-sized one were opened as images and checked
  by eye. Not done: clicking the button to save a file (not saved to disk from
  the browser), opening the PDF in a desktop viewer, the light theme.
- **U21 — Workspace Excel export (24 Nov 2026):** `GET /workspaces/{id}/
  export.xlsx` (VIEWER, all time, no filters): a Transactions sheet (transfers
  included) and a Dues sheet (live dues, cancelled included). API: package
  `in.hisaab.exports` (`WorkspaceExportController`, `WorkspaceExportService`),
  Apache POI `poi-ooxml` 5.5.1 (`poi.version` in `pom.xml`; 6.0.0 exists but was
  not taken for a first use). `PartyStatementService.slug` and `stateLabel` are
  now package-private and reused. Built per request through the other features'
  services in one read-only transaction (access checks and RLS apply); not
  stored in R2. Decisions (24 Nov): amounts are real number cells (rupees from
  the `long` paise through `BigDecimal`; the one place a double appears, since
  xlsx stores only doubles) with an Indian-grouping number format; dates are
  date cells; text goes in as text cells, so `=SUM(A1)` in a note is never a
  formula (no guard needed, unlike the CSV); fixed column widths instead of
  `autoSizeColumn`, which needs AWT fonts. Web: an "Export all (Excel)" outline
  `<a download>` beside Export CSV on the Transactions page (it ignores the
  filters, so the label says "all"). 2 new API tests (191 total), 72 web tests;
  `make check` passes. **Browser pass (Chrome, dev API + web, 24 Nov):** the
  button sits beside Export CSV; fetching its URL in the page with the session
  returned 200, the xlsx content type and a body starting with `PK` through the
  Next proxy; both buttons on one row at 360px with no horizontal overflow
  (same-origin iframe); no console errors. Not done: saving the file from the
  button click, opening it in Excel (lakh grouping and SUM were checked only
  through POI in the test, not by eye), the light theme.
- **U22 — Nightly database backup (24 Nov 2026):** no Java change. A GitHub
  Actions workflow (`.github/workflows/backup.yml`, cron `30 20 * * *` = 02:00
  IST, plus a manual "Run workflow") runs `scripts/backup-db.sh`: `pg_dump
  --format=custom` to a temp file, `pg_restore --list` to prove it is readable,
  then `aws s3 cp -` to `s3://<backup bucket>/backups/hisaab-<UTC time>.dump`.
  `pg_dump`, `pg_restore` and the AWS CLI all run as Docker images
  (`postgres:18-alpine`, `amazon/aws-cli`), so nothing is installed on the
  runner or on Windows. `make backup` runs the same script against local
  Postgres and s3mock (`docker-compose.yml` now creates `hisaab,hisaab-backups`).
  Decisions (24 Nov): GitHub Actions rather than an API job, because Render's
  free instance sleeps through the night and `pg_dump` needs a role that
  bypasses RLS, which must never be the API's role (invariant 3); a separate
  `hisaab-backups` bucket with its own token, so a leaked API token cannot
  touch backups; retention is an R2 lifecycle rule (30 days), not code; the job
  is gated on the repository variable `BACKUP_ENABLED` so it does not fail
  nightly before deploy. **Verified locally (24 Nov):** `make backup` uploaded a
  136 KB dump; downloading it and restoring into a scratch database gave the
  same row counts for `transactions` (159), `dues` (13), `users` (27) and
  `flyway_schema_history` (13); a dump as `hisaab_app` is refused (`permission
  denied for table flyway_schema_history`), and a dump as a temporary
  `BYPASSRLS` + `pg_read_all_data` role succeeded. Found: a pg 18 dump cannot be
  read by pg 16's `pg_restore` (`unsupported version (1.16)`), so restore uses
  the same image; restoring into a server older than 17 prints a harmless
  `SET transaction_timeout` error, and a real restore into Neon (24 Nov) also
  printed two `ALTER DEFAULT PRIVILEGES FOR ROLE cloud_admin` errors (Neon's
  own defaults; "errors ignored on restore: 3", data restored). Not done: a run on GitHub, a real R2 bucket,
  the real `hisaab_backup` role (see Open Questions); the workflow file was only
  read by eye. `make check` was not re-run (no API or web code changed).
- **U23 — Phone layout (25 Nov 2026):** web only, no API change. Below 768px
  the shell shows a top bar (Hisaab + workspace switcher) and a fixed bottom tab
  bar (`components/shell/bottom-tabs.tsx`): Home, Transactions, a raised Add (+),
  Dues (with the needs-attention badge) and More. More opens the old `Sidebar`
  in a right-hand sheet (every page, user menu, theme). `isCurrent()` moved out
  of `sidebar.tsx` so both navs share it. Quick add is a bottom sheet on phones
  (classes on `DialogContent` in `quick-add-dialog.tsx`; `md:` restores the
  centred dialog) with a sticky, opaque Cancel / Save footer. Toasts are lifted
  above the bar through `--tab-bar-h` (`globals.css`) and Sonner's `offset` /
  `mobileOffset` (`providers.tsx`). `<main>` gets `pb-24` on phones.
  **Verified (25 Nov):** `lint`, `tsc`, Vitest (72) and `next build` pass. In
  Chrome, with the app in 360px and 390px iframes (the window resize tool does
  not change the viewport): no horizontal overflow on any of the 11 pages, with
  and without data; tab highlight, More sheet, bottom-sheet add (Save visible
  while scrolling), Undo toast above the bar; at 1280px the sidebar, centred
  dialog and `N` shortcut are unchanged. Not done: a real phone; the full
  `make check` (API tests were not re-run: no API code changed).

- **U24 — PWA (25 Nov 2026):** web only, no API change, online-only (no
  service worker). `app/manifest.ts` (Next serves it at `/manifest.webmanifest`:
  standalone, teal theme, page-background splash color, 192 / 512 icons and a
  maskable 512), `app/icon.svg` (white "H" of rectangles on the teal accent;
  Next uses it as the favicon), `app/apple-icon.png` (iOS home screen) and
  `public/icon-{192,512}.png`. The PNGs were rendered once from the SVG with
  `sharp`; the command is in a comment at the top of `manifest.ts`.
  `app/layout.tsx` adds `appleWebApp` metadata and a `viewport.themeColor` per
  colour scheme (light / dark page background). Deleted the default Next
  `favicon.ico` and the five unused `public/*.svg` starter images.
  **Verified (25 Nov):** `lint`, `tsc`, Vitest (72) and `next build` pass; with
  `next start`, `/manifest.webmanifest` returns the JSON as
  `application/manifest+json`, all four icon URLs return 200 with the right
  type, and `/login` has the manifest link, apple-touch-icon, icon and both
  theme-color metas. Not done: seeing Chrome's install button or installing on
  a real phone (needs a look in a browser and the deployed HTTPS site); the icon
  is a placeholder letter mark, so swap `icon.svg` and re-run the command if you
  get a real logo.

- **U27 — Pre-deploy fixes (30 Nov 2026):** API only, no migration. **Login
  limit per email:** `AuthService.login` takes a token from a per-email bucket
  (5 a minute, email lowercased) before any bcrypt work and throws the new
  `TooManyRequestsException` (429 `rate_limited`). **Per-IP limits loosened**
  (`AuthRateLimitFilter`: login 60 a minute, signup 20 per 10 minutes) because
  behind Vercel many users may share one egress IP; they are now only a flood
  guard. The LRU map of Bucket4j buckets moved out of the filter into
  `common/security/BucketCache`, used by both. The per-email 429 has no
  `Retry-After` header (the IP filter's still does); nothing in the web app reads
  it. **Digest in lakhs:** `PartyStatementService.money` became
  `common/money/Money.format(long paise)`, used by the statement and the digest;
  the digest's `NumberFormat` and `double` are gone. `MoneyFormatTest` moved to
  `common/money/MoneyTest`. Tests: `AuthRateLimitTest` uses the new thresholds
  and gains a per-email case (6th login for one email gets 429 from any IP, other
  emails unaffected); `DuesDigestTest` now expects `₹1,00,000.00`. `make
  test-api` passes (193 tests). Not run: the web side (no web change). Decisions
  (30 Nov): pinger over paid hosting for sleeping jobs; per-email limit over
  trusting `X-Forwarded-For`, which anyone calling the Render URL directly
  could fake.

- **U28 — Deploy (30 Nov 2026):** the app is live. Web on Vercel (Root Directory
  `apps/web`, `API_URL` set after the API existed, then redeployed because
  `next.config.ts` reads it at build time), API on Render (Docker, free instance,
  Singapore, `PORT=8080`, health check `/api/v1/health`), Postgres 16 on a new Neon
  project `hisaab-prod` in Singapore (direct host, not the pooler), attachments in
  R2 bucket `hisaab-files` (token limited to that bucket), backups in
  `hisaab-backups`. Setup steps and the variable list are in the README (Deploy).
  Code change: `GET /api/v1/health/ping` (no database), plus `APP_JOBS_POLL_MS=900000`
  on Render so a pinger on cron-job.org (every 10 minutes) keeps the API awake
  without keeping Neon's free compute running (see Open Questions, Scheduled jobs).
  **Gotchas found:** (1) A Neon role made with the console's button gets
  `BYPASSRLS`, `CREATEDB` and `CREATEROLE`; create roles with SQL instead, then check
  `pg_roles`. The first attempt used a console-made `hisaab_owner`, so the Neon
  project was recreated. (2) The roles must exist before Flyway runs (V1 grants to
  `hisaab_app`). (3) `WEB_ORIGIN` must equal the Vercel production address exactly,
  or Spring refuses the browser's `Origin`. (4) On the free Render instance the
  API takes about 164 seconds to start, so a cold start is a long wait. (5) The Neon
  free plan allows 100 CU-hours a month; the 5-second job poller would have kept the
  database awake all month. (6) Chrome's cookie panel lists only cookies that apply
  to URLs the page has requested, so the `/api/v1/auth`-scoped refresh cookie is
  not listed until a refresh happens; deleting the access cookie and reloading
  proves the refresh works. **Verified on the live site:** signup, reload, logout and
  login; expense, balance and budget update without reload; a small attachment
  (add, open, remove) and a 9 MiB attachment through Vercel; install and phone
  layout; silent session refresh; a past-dated recurring rule created its entries
  within one poll; `make check` (194 API, 72 web). **Backup verified end to end:** the
  new database's dump restored into a scratch Postgres with the same counts as
  production (1 user, 4 transactions, 0 dues, 14 migrations), which also proves
  `hisaab_backup` bypasses RLS on Neon; the backup password was rotated through the
  Neon console's Reset password after it was pasted into a chat (the SQL Editor's
  login could not run `ALTER ROLE` on it: "must have the CREATEROLE attribute and
  the ADMIN option on the role"; the cause was not investigated). **Not done:**
  the first digest email, the first scheduled backup, Neon usage over days.

- **U29-U31 — Redesign: "J-Card" look and a real Home (1 Dec 2026, web only,
  no API change):** U29, new tokens in `globals.css` (graphite spine, gold stripe,
  separate light and dark sets; light is adapted to match dark), Archivo, Caveat
  Brush (headings only) and Courier Prime (tape counter only), new logo (two reels),
  app icon, manifest and theme colours, the shell rebuilt (232px graphite rail with
  the stripe, phone top bar and bottom tabs on the spine, auth screens with the
  stripe). U30, Home (`components/home/`): greeting by the hour in the user's
  timezone, a tape label (two reels that move as the period plays, `007 / 030`
  days, spent and net sentences, Add button), Side A / Side B (latest five
  expenses and income, ruled-paper lists headed by period totals), dues needing
  attention (top three), balances, budgets, coming up and a "Go to" row; new pure
  helpers in `lib/home.ts` (6 tests) and `daysBetween` in `lib/dates.ts`. U31, one
  shared due badge (`components/dues/due-state.tsx`, icon + word + colour) used on
  Home and the Dues rows, page headings in the display face, report charts on
  `--chart-*` tokens, Budgets warning colour on tokens, Transactions filters wrap
  to four columns below 2xl. `typecheck`, `lint`, 78 web tests and `build` pass;
  checked in a browser at 1280 and 360px in light and dark (no horizontal overflow
  at 360). An independent finish review found 8 issues; all but one were fixed
  (see the next line). `DESIGN.md` records the system. **Left for later (all done
  in U32):** the Reports page still has three equal number cards, and its "vs
  previous period" percentage on Net is misleading when the previous net was
  negative; the Export buttons on Transactions still sit on their own row; the dues
  banner repeats the Home dues list.

- **U32 — J-Card review follow-ups (1 Dec 2026, web only, no API change):** the
  four items the finish review left open. (1) The Home dues banner is gone; its
  "3 dues overdue · 1 due today" summary now sits in the header of the Home dues
  card, and the Dues nav badge is unchanged. `DuesBanner` and its localStorage
  dismissal were deleted; the hook `useDueAlerts` moved to
  `components/dues/use-due-alerts.ts` (the sidebar and bottom tabs use it). (2)
  Side A, Side B and Dues are J-cards: new `components/home/j-card.tsx`, a 36px
  graphite spine with the title in gold, vertical. (3) The Reports top is one panel
  with Net leading and Income and Expense beside it; Net is compared in rupees by
  `netChangeText` in `lib/reports.ts` (a percentage against a negative net reads as
  growth: -₹50 to +₹20 said "+140%"). `percentChange` is unchanged and still
  serves Income, Expense and the Home "spent" sentence. (4) The Transactions title
  and the two Export buttons share one row (the title moved from the page into the
  view, like the Dues page). `typecheck`, `lint` and 80 web tests pass. Checked in a
  browser (local DB, a fresh test user with a negative previous net): Home, Reports
  and Transactions in light and dark at 1280px, and at a true 390px (a 390px iframe,
  because the headed browser window will not go below about 470px) with no horizontal
  overflow. Reports showed Net ₹500 with "+₹5,500 vs previous period" where the old
  code would have said "+110%". **Not yet done:** the commit and push.
  `DESIGN.md`, `.impeccable/design.json`, `ui-context.md` and `project-overview.md`
  are updated.

## In Progress

- None yet.

## Next Up

Units that touch both the API and the web are built as
two steps (API first), per `ai-workflow-rules.md`. Build
in the order listed here. Unit numbers always run in list
order: when a unit is added or moved, renumber the later
ones and every reference to them (see "Keeping Unit
Numbers Sorted" in `ai-workflow-rules.md`).

### Phase 1 — Manual tracker

- [x] **U0 — Repo scaffold:** monorepo layout; Docker
  Postgres with owner/app roles; Spring Boot skeleton
  (Maven Wrapper) with `/api/v1/health` that checks the
  DB; Flyway baseline; error handler; Testcontainers test
  setup; Next.js + Tailwind + shadcn with theme tokens;
  `/api` rewrite proxy; money formatting helpers (date
  helpers come in U7); `make` targets; `.env.example` files; GitHub
  Actions running `make check`.
- [x] **U1 — Core schema & RLS foundation:** users,
  workspaces, workspace_members; `CurrentUser`,
  `RlsTransactionManager`, `WorkspaceAccess`; test
  fixtures with two users proving RLS isolation.
- [x] **U2 — Auth API:** signup, login, logout, refresh
  (rotation + reuse detection), `GET /me`, settings
  update; signup creates the personal workspace and
  defaults; Bucket4j rate limiting on login and signup.
- [x] **U3 — Accounts & categories API:** CRUD, default
  seeding by workspace kind, computed balances (balance =
  opening balance until U4). Also added `POST /workspaces`.
- [x] **U4 — Transactions API:** create, list, filter,
  search, update, soft delete, restore; cursor
  pagination; tags. Also made account balances real.
- [x] **U5 — Transfers API:** linked-pair create,
  update, delete, restore.
- [x] **U6 — Web shell:** auth screens, desktop app
  shell (sidebar, collapsing to a slide-over menu on
  narrow screens), workspace switcher, theme toggle.
- [x] **U7 — Web transactions:** list, quick-add dialog
  (`N` shortcut), edit, delete with Undo; also all list
  filters and note search.
- [x] **U8 — Web accounts & categories management.**
- [x] **U9 — Web settings:** page for name, timezone,
  period start day and the dues digest switch (`PATCH /me`
  already exists); gives the "Settings" sidebar item its
  `href`.
- [x] **U10 — Budgets:** API, then web progress view.
- [x] **U11 — Recurring:** job queue + `@Scheduled`
  poller + recurring rules API, then recurring UI.
- [x] **U12 — Monthly report:** period-aware report API,
  then report page with charts.
- [x] **U13 — CSV export.**

### Phase 1.5 — People & dues

- [x] **U14 — Parties:** API, then web.
- [x] **U15 — Projects (properties/sites):** API, then
  web; project filter on transactions.
- [x] **U16 — Dues API:** create, update, cancel;
  optional origin transaction for lending/borrowing;
  payments linked to dues; computed outstanding and
  state.
- [x] **U17 — Web dues:** Dues screen (overdue / today /
  upcoming / settled), party ledger page, and the "record
  money handed over" option when creating a due.
- [x] **U18 — Due reminders for the user:** Home banner and
  Dues badge (web) and the daily email digest (`V12__dues_digests.sql`,
  `DuesDigestJob`, Spring Mail via Brevo SMTP). Done 21 Nov 2026:
  5 API tests, `make check`, and one real send received. The first
  real digest landed in Gmail spam (see Open Questions).
  `JobPoller.runDue` now loops until a batch is not full.
- [x] **U19 — Attachments (R2)** on transactions and
  dues. Done 21 Nov 2026: API, then web (attach, open and
  remove in the edit dialogs); see Completed.
- [x] **U20 — Per-party PDF statement** (PDFBox). Done 24 Nov 2026:
  API, then web (Download statement on the party ledger); see Completed.
- [x] **U21 — Excel export** for a workspace (Apache POI). Done
  24 Nov 2026: API, then web (Export all (Excel) on Transactions); see
  Completed.
- [x] **U22 — Nightly database backup** to R2. Done 24 Nov 2026: GitHub
  Actions workflow plus `scripts/backup-db.sh`; see Completed.

### Phase 1.6 — Phone

- [x] **U23 — Phone layout:** bottom tab bar, bottom-sheet
  quick add, phone-sized lists and reports. Done 25 Nov 2026
  (web only); see Completed.
- [x] **U24 — PWA:** manifest, icons, installability. Done 25 Nov 2026
  (web only); see Completed.

### Patch-ups after Phase 1

- [x] **U25 — Leaner defaults and navigation:** no default subcategories and
  fewer default categories; sidebar trimmed to five pages plus a collapsible
  "More"; Settings moved into the profile menu; the sidebar link list scrolls
  on its own. Done 25 Nov 2026; see Completed.
- [x] **U26 — Expense-only categories, budget Edit/Remove, no stale pages:**
  income has no categories; the defaults are the user's own list; migration V14
  cleans existing workspaces; budgets get visible Edit and Remove; one global
  refetch after every mutation. Done 25 Nov 2026; see Completed.
- [x] **U27 — Pre-deploy fixes:** login limited per email, looser per-IP limits,
  digest money in lakhs through a shared `Money.format`. Done 30 Nov 2026; see
  Completed.

### Deployment

- [x] **U28 — Deploy:** web on Vercel, API on Render (Docker, Singapore), database
  on a new Neon project, files and backups on R2, keep-alive on cron-job.org.
  Done 30 Nov 2026; setup is in the README (Deploy). Still to watch: the first
  digest email, the first scheduled backup, Neon's compute-hours (see Open
  Questions, "Post-deploy watch list").

### Redesign

- [x] **U29 — Design system and shell:** tokens, fonts, logo, icon, rail, phone bars,
  auth screens. Done 1 Dec 2026; see Completed.
- [x] **U30 — Home page:** greeting, tape counter, Side A / Side B, dues, balances,
  budgets, coming up, links. Done 1 Dec 2026; see Completed.
- [x] **U31 — Restyle every other page:** shared due badge, display headings, chart
  tokens. Done 1 Dec 2026; see Completed.
- [x] **U32 — J-Card review follow-ups:** dues banner folded into the dues card,
  spine cards on Home, Reports top panel with Net in rupees, Transactions header.
  Done and browser-checked 1 Dec 2026; see Completed.

## Open Questions

- **Keep-alive disabled, API slept, site down (1 Dec 2026):** the cron-job.org job
  (`https://hisaab-api-r78f.onrender.com/api/v1/health/ping`) worked from 23:00 to
  02:40 IST, then every run from 02:50 to 07:00 failed in under a second: `403
  Forbidden` twice, then "output too large", and cron-job.org disabled it. The URL
  is right and answers `ok` (2 bytes) from other networks, and the replies came from
  Cloudflare, the edge in front of Render, so the likely cause is Render's edge
  refusing cron-job.org's servers (unproven: the body was not saved). With no pings
  Render slept the API. Separately, Render's health check was `/api/v1/health`
  (queries Neon; a check slower than 5 s restarts the API, which Render reported by
  email); set it to `/api/v1/health/ping`. Next: re-enable the job with "Save
  responses" on; if it is blocked again, use a second pinger (UptimeRobot, 5-minute
  interval). Earlier note here blamed cron-job.org's 30 s timeout; the 700 ms run
  times disproved that.
- **Post-deploy watch list (30 Nov 2026, updated 1 Dec):** (1) the first dues digest
  email (sent at 08:00 in the user's timezone, so up to 08:15 with the 15-minute
  poller); it may land in spam. It only lists dues **with a due date** up to 3 days
  away; the only live due (Ramesh, 50,000) had none, so no email on 1 Dec was
  correct. Set a date to test. (2) Scheduled backups: they do run every night, but
  GitHub started them 1 to 13 hours after 02:00 IST (one at 14:58 IST), so the time
  is best effort; the cron moved to 20:17 UTC. Check the Actions tab and
  `hisaab-backups/backups/`. (3) Neon usage: compute
  hours should rise about 2 a day; 6 or more a day means something keeps the
  database awake (free plan: 100 CU-hours a month). (4) Delete the old, empty Neon
  project `hisaab` after (2) is green (the live one is `hisaab-prod`). (5) GitHub
  switches schedules off after 60 days without repository activity on public
  repositories, and a failed run only emails you.
- **Non-Latin text in statements (U20):** the PDF font (Noto Sans) covers
  Latin and ₹ only, and PDFBox does no text shaping, so Hindi or other
  scripts in a party name, note or reason print as `?`. If statements need
  Hindi, bundle a Devanagari font and a shaping step (or render the page
  with another tool); a plain extra font would draw the letters in the
  wrong shapes.
- **Orphaned files (U19):** if removing a file from storage fails after
  its row was deleted, the file stays in the bucket and is only logged.
  Add a sweep job (list keys, drop those with no row) if it ever matters.
- **Digest lands in spam:** the sender is a personal Gmail
  address sent through Brevo, which Gmail's DMARC policy
  distrusts. Mark "Not spam" once, or later use a sender on a
  domain the app owns (rejected for now: no domain).
- **Email for verification and password reset:** Brevo is the provider (chosen
  in U18, digest only). Verification and reset emails, and whether Google
  sign-in should come first, are still undecided and not planned.
- **Scheduled jobs on free hosting (decided 30 Nov 2026):** Render's free
  instance sleeps after 15 minutes, which pauses `@Scheduled` jobs. Decision: a
  free external pinger (cron-job.org) calls `GET /api/v1/health/ping` every 10
  minutes. **Neon's free plan has 100 CU-hours a month** (about 400 hours of a
  0.25 CU compute) and suspends after 5 idle minutes, but the job poller queries
  the database every 5 s, so an awake API keeps Neon awake and the allowance would
  run out around day 17. Fix (30 Nov 2026): `/ping` answers without touching the
  database (public, `HealthController`), and on Render `APP_JOBS_POLL_MS=900000`
  makes the poller run every 15 minutes, so Neon is awake about a third of the
  time (about 60 CU-hours plus real use). Cost: recurring entries and the digest
  can be up to 15 minutes late. Watch Neon's usage page in the first weeks. Part
  of U28. Check after the first night that a recurring entry was created and the
  digest arrived.
- **API unreachable page (found 30 Nov 2026, fixed 1 Dec 2026):**
  `components/shell/app-shell.tsx` redirects to `/login` only when `GET /me` answers
  401. When the API cannot be reached (Render asleep, restarting or down, a bad
  `API_URL`) the proxy answers 5xx. It used to show "We could not load your account"
  with only "Try again"; it now says "We can't reach the server. It may be waking
  up, which can take a few minutes", with "Try again" (disabled and "Trying…" while
  it retries) and a "Go to login" link. Not yet checked: how long the browser waits
  on a sleeping API before the proxy gives up (a cold start is 2-3 minutes:
  `Started HisaabApplication in 164 seconds`), so the page may only appear after
  a long blank skeleton.
- **Two browser tabs can still log each other out:** the
  web client serialises refreshes inside one tab, but two
  tabs refreshing at the same moment send the same refresh
  cookie twice, which the API treats as reuse. Rare (needs
  both tabs to hit an expired access token together); fix
  later with a short grace window in the API or a
  cross-tab lock.

## Architecture Decisions

- **Java + Spring Boot backend (13 Nov 2026)** — chosen
  to build Java and Spring experience; replaces the
  earlier FastAPI plan. Next.js stays for the web app,
  and an API-first backend still makes a mobile app just
  another client. Phase 3 ML may use a small separate
  Python service.
- **Feature packages, no Lombok, constructor injection
  (13 Nov 2026)** — keeps each feature's code together
  and the Java explicit, so it is easy to read for
  someone new to Spring.
- **Flyway with plain SQL migrations** — RLS policies
  and grants are SQL anyway; Hibernate only validates
  the schema.
- **Testcontainers for API tests** — tests run against
  the same Postgres version and role setup as
  production, so RLS is actually tested.
- **RLS context set by a custom transaction manager** —
  every transaction gets `app.user_id` automatically, so
  a forgotten call can't silently skip RLS.
- **Worker inside the API process (`@Scheduled`
  poller)** — one deployable service on free hosting;
  the `jobs` table and `SKIP LOCKED` claiming are
  unchanged, so a separate worker can be split out later.
- **Workspace-based ownership instead of per-user
  rows** — supports personal and business workspaces
  now, and shared access (e.g. an assistant) later,
  without a schema rewrite.
- **Postgres RLS with forced policies and a non-owner
  runtime role** — defense in depth for multi-user
  financial data; a missed `WHERE` clause cannot leak
  another user's data.
- **Money as BIGINT paise (`long` in Java)** — avoids
  floating-point errors.
- **Derived values computed, not stored** — balances
  and due outstanding amounts cannot drift out of sync.
- **Postgres-backed job queue instead of Redis** — one
  fewer service, fits free tiers, and avoids per-command
  Redis billing from polling workers.
- **Same-origin `/api` proxy with httpOnly cookies** —
  avoids third-party cookie problems and keeps tokens
  out of JavaScript; bearer tokens are reserved for
  mobile.
- **`source`, `raw_description`, and `merchant` on
  transactions from day one** — the Phase 2 import
  pipeline plugs in without changing core semantics.
- **Auth built into the API with Spring Security** — no
  vendor lock-in, and auth design is a useful interview
  topic; scope kept to email + password for Phase 1.
- **Desktop-first, phone later (4 Nov 2026)** — the first
  business user works on a computer. Phone layout and
  PWA moved to Phase 1.6; pages must still work at 360px
  so nothing needs rebuilding later.
- **Reminders go only to the user (4 Nov 2026)** — the
  business user does not want parties contacted. The
  WhatsApp reminder unit was replaced by in-app
  reminders and a daily email digest to the user.
- **Lending counts as expense, borrowing as income (4 Nov
  2026)** — matches how the user thinks about cash
  leaving and entering. The due tracks what is still
  owed, and `dues.origin_transaction_id` links the money
  handed over without counting it as a payment.
- **Parties and projects both kept (4 Nov 2026)** — no
  preference stated between organising by person or by
  property, so the design supports both.

- **Versions and U0 decisions (16 Nov 2026)** — Java 25,
  Spring Boot 4.1.2, springdoc-openapi 3.2.0, Testcontainers
  2.0.5 (managed by Boot), Spotless plugin 3.11.0 with
  google-java-format pinned to 2.0.0 (1.37.0 failed inside
  Spotless 3.11.0, 2.0.0 is Spotless's own default). Local role passwords
  in `init-roles.sql` are dev-only and labelled as such;
  production credentials come only from environment
  variables. `gen_random_uuid()` is built in, so no
  `pgcrypto`. Light `--text-muted` darkened to `#5B6472`
  for WCAG AA on subtle surfaces. Date formatting helpers
  move from U0 to U7.
- **U0 implementation notes (16 Nov 2026)** — Docker volume
  is named `hisaab_api_pgdata` because an older project's
  `hisaab_pgdata` volume already existed and made Postgres
  skip `init-roles.sql` (left untouched; deleted on 21 Nov 2026 after a
  check showed it held only empty `alembic_version` tables from the old plan). shadcn's current
  `base-nova` style brought its own dependencies
  (`@base-ui/react`, `class-variance-authority`, `cn`,
  `tw-animate-css`, `shadcn`). `@types/node` is `^24` because
  Vitest 5 needs 22+. `.gitattributes` forces LF so `mvnw`
  and the Dockerfile work on Linux. Design tokens use CSS
  `light-dark()`, so each token is defined once and follows
  the system theme or a `light`/`dark` class on `<html>`.
  shadcn's `accent-foreground` is mapped to the primary text
  color because our `--accent-foreground` token means "text
  on the accent". On Windows the Makefile switches `SHELL`
  to Git's `sh.exe` and adds Git's `usr/bin` to PATH, and
  calls `npm.cmd` (npm's bash wrapper would pick WSL's
  `bash.exe`); verified from cmd.exe. `ErrorHandlingTest`'s unit tests extend the
  Spring base class; split them out if startup time matters.

- **U1 decisions (16 Nov 2026)** — `users` has no RLS (not
  workspace-owned; signup/login need it before a user is
  known). A workspace is visible to its creator, so the
  insert and the owner membership fit in one transaction.
  Only SELECT/INSERT policies exist on the workspace tables
  until a unit needs more. `CurrentUser` uses Java 25
  `ScopedValue` (`call`/`run`, not `get`, run code with a
  binding). The `User` entity waits for U2.
  `RlsTransactionManager` marks its `CurrentUser` field
  `transient` because `JpaTransactionManager` is
  `Serializable` and `-Xlint:all -Werror` flags the field.
  `Workspace.id` uses `GenerationType.IDENTITY` with a
  database-generated UUID and `WorkspaceMemberId` is a
  record `@IdClass`; both worked with Hibernate as planned.

- **U2 decisions (17 Nov 2026)** — Spring Boot 4.1 starters
  are `spring-boot-starter-security` and
  `spring-boot-starter-security-oauth2-resource-server`;
  Bucket4j 8.22.0 (`bucket4j_jdk17-core`) is pinned because
  Boot does not manage it. The user id is generated in Java
  so signup can bind it with `runAs` before the transaction
  starts (`User` therefore has an app-assigned id, like
  `WorkspaceMember`). `refresh_tokens` has no RLS (see
  `architecture.md`). `/me` returns the user's workspaces so
  the signup result is visible and the U6 switcher has data.
  Login runs bcrypt against a dummy hash for unknown emails
  so timing does not reveal which emails exist, and returns
  one `invalid_credentials` message for both cases. Passwords
  are limited to 72 bytes (bcrypt's limit). CORS moved from
  `WebConfig` into `SecurityConfig`. The rate-limit filter is
  not a Spring bean (Boot would register it twice). Validation
  errors now report snake_case field names (fixed in
  `GlobalExceptionHandler`; before, `periodStartDay` leaked
  through). Tests pass a fake client IP per request
  (`TestFixtures.fromNewIp`) because the limiter's counters
  are shared across the whole test run.

- **U3 decisions (17 Nov 2026)** — Confirmed with the
  developer: `POST /api/v1/workspaces` is part of U3 (no
  later unit had it, and business seeding was otherwise
  unreachable over HTTP); `is_system` is true for every
  seeded category (rename and hide allowed, delete refused
  with 409 `system_category`); names are unique ignoring case
  (accounts per workspace, categories per workspace + kind +
  parent), duplicates answer 409 `name_taken`. A composite
  foreign key lets Postgres enforce that a parent category
  has the same workspace and kind; the one-level rule is in
  `CategoryService`. `NULLS NOT DISTINCT` on the sibling-name
  index needs Postgres 15+ (local and Neon are 16). Writes
  use `saveAndFlush` so constraint violations become 409 inside
  the service instead of a 500 at commit. Categories in use
  are detected through the foreign key (`category_in_use`), so
  U4 and U10 need no change to `delete`. Lists use the shared
  `ListResponse` with `next_cursor: null`. Enums gained
  `@JsonValue` (lowercase) so requests can carry them; an
  unknown enum value is a 400 `malformed_json`. Seeding runs
  after `members.saveAndFlush`, because the seed inserts' RLS
  check needs the membership row to exist. In tests,
  MockMvc's `jsonPath(...).value(List)` does not match
  filter-expression results (`[?(...)]`); read the body with
  `JsonPath.read` and assert with AssertJ. `RlsIsolationTest`
  now finds every table with a `workspace_id` column, so a
  future table that forgets RLS fails there.

- **U4 decisions (17 Nov 2026)** — Confirmed with the
  developer: same-day order is newest entered first
  (`occurred_on DESC, created_at DESC, id DESC`, so
  `code-standards.md` changed from `id DESC`); archived
  accounts refuse new transactions and moves onto them (422
  `account_archived`) but not other edits, delete or restore;
  the category filter includes subcategories; edit is `PUT`
  with full replacement (a `PATCH` with "null = keep" cannot
  clear a category, note or tags). Decided in the plan:
  `payment_method` is nullable (quick-add does not ask for
  it); columns for parties, projects, dues and recurring
  rules wait for the units that create those tables;
  `transaction_tags` carries `workspace_id` (standard RLS
  pattern, found automatically by `RlsIsolationTest`); tags
  are sent as names and created on first use, matching
  ignoring case; transfer types are 422 `invalid_type` until
  U5. Balance sums are native queries in `AccountRepository`
  because `TransactionService` already calls
  `AccountService`, so the reverse call would be a cycle.
  Queries use `JdbcTemplate` (`TransactionQueries`,
  `TagRepository`) for the filtered, keyset-paginated list
  and the tag arrays; writes use JPA. `@Min`/`@Max` on
  `limit` answer 400 through Spring MVC's built-in method
  validation, while a bad `type` filter or `cursor` is 422
  (a business-rule error like the others). Search text has
  `%`, `_` and `\` escaped so they match literally.
  `created_at` is the database's `now()` (transaction start)
  while `updated_at` comes from the app `Clock`, so on a
  create they can differ by a few milliseconds (or more on
  the very first request after startup). Not done yet: an
  index for note search (`ILIKE '%…%'` scans the workspace's
  rows; fine at this size, revisit with a trigram index if
  lists get slow).

- **U5 decisions (17 Nov 2026)** — Confirmed with the
  developer: `PUT`, `DELETE` and restore on a transfer leg
  through `/transactions/{id}` are refused (422 `transfer_leg`
  with `details.transfer_group_id`) rather than acting on both
  rows, so each endpoint keeps one meaning; transfers carry a
  note and a payment method (copied onto both legs), but no
  category or tags. Decided in the plan: the transfer's id is
  the `transfer_group_id` (no separate table); the code lives
  in the `transactions` package (`TransferService`,
  `TransferController`) because it shares the `Transaction`
  entity and repository; the response is assembled from the
  two live legs read through `TransactionQueries` so it matches
  the list; a group that does not have exactly one out and one
  in is treated as not found; `PUT` checks "archived" only for
  a leg whose account changes (same rule as U4); `created_at`
  and `updated_at` come from the out leg. A restore of a live
  transfer is a no-op, as for transactions. Tests that need
  money to move assert balances through `GET /accounts`.
  Note for U7: the web must send edit, delete and Undo of a
  transfer row to `/transfers/{transfer_group_id}`.

- **U6 decisions (18 Nov 2026)** — Confirmed with the
  developer: the active workspace is kept in `localStorage`
  (routes stay `/transactions`, `/dues`), the switcher can create
  workspaces in U6, and the Settings page is a later unit (U9;
  the nav shows it as "Soon"). Decided in the plan: the signed-in
  check is client-side because the auth cookies' paths (`/api`,
  `/api/v1/auth`) mean a page request never carries them, so a
  Next `proxy.ts` cannot see the session; the shell shows a
  skeleton until `GET /me` answers and redirects to
  `/login?next=...` on 401. Zod validates the forms with a plain
  `<form>` and `FormData`; react-hook-form waits for U7's
  quick-add. The theme is read from the `<html>` class (set by a
  script in `<head>` from `localStorage`), so it works even when
  storage is blocked. The init-script constant lives in
  `lib/theme-init.ts` apart from the `useTheme` hook, because the
  server layout cannot import a file that uses a React hook.
  The Next dev server leaves generated types in `.next/dev/types`;
  after deleting a route, remove that folder or `typecheck`
  fails on the missing page. shadcn here is the Base UI flavour:
  triggers take `render={<Button />}` rather than `asChild`, and
  default controls are 32px high, so shell controls add `h-11`
  for the 44px target. `MeResponse` marks every field `@NotNull`
  (including the two primitives) so the generated type has no
  optional fields. Found in the browser and fixed: (1) a U0 bug,
  `--color-base` in `globals.css`, made Tailwind treat `text-base`
  (the font size) as a text color too, so inputs, the select and
  dialog titles had text in the page-background color (near-white
  on white in light mode); the token was removed, and the page
  background is `bg-background`, so never name a theme color
  `base`; (2) the sheet's close button sat on top of the
  workspace switcher's chevron, fixed with top padding in
  `AppShell`; (3) Next's dev-only instant-navigation check
  logged an error for every page in `(app)` (they wait for
  `GET /me`, so they cannot be in the static shell), silenced for
  the whole app with `instantInsights.validationLevel:
  "manual-warning"` in `next.config.ts` (a layout-level
  `instant = false` did not cover pages). The Next dev "Insight"
  badge can cover the user menu in a short window; it is dev
  only. Not done: a redirect away from `/login` when
  already signed in; the Add button (arrives with quick-add in
  U7).

- **U7 decisions (19 Nov 2026)** — Confirmed with the developer:
  all list filters and note search are part of U7; `sonner` is
  the toast library; Delete has no confirm dialog, only the Undo
  toast (confirm dialogs stay for deletes that cannot be undone);
  the daily total is net income minus expense. Decided in the plan:
  a transfer's two legs are shown as one row (`toRows`), and its
  edit, delete and Undo go to `/transfers/{transfer_group_id}`;
  the type cannot be changed while editing (an expense cannot
  become a transfer; delete and add instead), which also keeps
  edit to one endpoint; the type filter offers "Transfer out" and
  "Transfer in" because the API filters one leg at a time, so an
  account or type filter can leave a transfer with only one leg
  in the list, and opening that row fetches the whole transfer
  first (`useTransfer`). Filters live in the URL (`?type=…&q=…`)
  and the search box is debounced 300 ms; the category picker is a
  searchable combobox (recently used first, taken from the newest
  page of transactions), the other selects are native `<select>`s.
  No react-hook-form: one controlled form with Zod is enough (add
  it if forms multiply). `payment_method` is not in the form but is
  sent back on edit, because `PUT` replaces the whole entry. The
  generated `components/ui/sonner.tsx` was edited by hand to use
  our own `useTheme` (`lib/theme.ts`) instead of `next-themes`,
  which does not know our theme choice; `next-themes` was
  removed. The generated `cn` import in `components/ui/*` comes
  from the `cn` package (U0), not `@/lib/utils`; feature code uses
  `@/lib/utils`. Response DTOs now mark never-null fields
  `@NotNull` (see `code-standards.md`); Jackson sends `null`, not
  a missing key, for nullable fields, so check with `??` or
  `!= null`. The window-resize tool did not change the page's
  viewport; a 360px check was done in a same-origin iframe, which
  evaluates media queries at its own width. Pressing `N` before
  the shell has loaded does nothing (the listener mounts with the
  shell). Not done: field-level error marking in the dialog (the
  message shows under the form with `role="alert"`, but the
  input is not set `aria-invalid`); the search box is not
  re-synced if the URL changes while the user is typing; no
  automated component tests (only helper tests), per the standards
  that ask for Vitest on helpers.

- **U8 decisions (19 Nov 2026)** — Confirmed with the developer:
  Accounts and Categories each get their own sidebar link (after
  Transactions), and an opening balance may be negative (money
  owed, e.g. a credit card). Decided in the plan: web only, because
  the U3 endpoints already cover everything; `signedRupeesToPaise`
  (new, `lib/format.ts`) reads one leading `-` or `−`, and
  `paiseToRupeesInput` now handles negatives; hiding a parent also
  hides its subcategories in pickers (`categoryItems`), the API
  still stores `hidden_at` on the parent only; archive and hide have
  no confirm dialog because both reverse, while a category delete
  does; dialogs are mounted only while open, so their form state
  starts fresh without a `session` key; the category icon is drawn
  with `createElement` because the React lint rule rejects `<Icon>`
  when the component comes from a function call (`categoryIcon`).
  `"- 5"` (a space after the minus) is accepted, since the space is
  trimmed. Not done: reordering categories (no API), moving a
  category to another parent (no API), a total-balance headline.

- **Project name stays "Hisaab" (20 Nov 2026)** — no rename.
- **No custom domain (20 Nov 2026)** — the app will not own a
  domain, so email providers that require a verified sending
  domain (Resend, SES) are out; use SMTP with a verified
  single sender (Brevo) and keep host, port and credentials
  in env vars so the provider can change later.
- **S3 stand-in is adobe/s3mock (21 Nov 2026)** — MinIO was the plan,
  but its images can no longer be pulled from Docker Hub or Quay. s3mock
  serves local dev (`s3` service in `docker-compose.yml`, port 9090, files
  kept in the `hisaab_api_s3data` volume) and the tests (a Testcontainers
  `GenericContainer` in `PostgresTestBase`). It creates the bucket from an
  env var, does not check credentials, and has no web console. The app
  code is unchanged by the choice: one `ObjectStorage` class over the S3
  protocol.
- **Attachments upload as the raw body, not multipart (21 Nov 2026)** —
  `Content-Type` is the file type, `Content-Length` is required, `?file_name=`
  carries the name. It streams to storage without buffering (512 MB host),
  and image/PDF content types cannot be sent by a cross-site HTML form, so
  the CSRF reasoning in `SecurityConfig` still holds.

## Session Notes

After each session, add a dated entry (3–5 lines): units
completed, key files, and the Java/Spring concepts
introduced, so later explanations don't repeat them.

- **16 Nov 2026 — Session 1, U0 done.** Key files:
  `apps/api/pom.xml`, `HisaabApplication`, `health/*`,
  `common/web/GlobalExceptionHandler`, `V1__baseline.sql`,
  `PostgresTestBase`; `docker/postgres/init-roles.sql`;
  `apps/web/lib/format.ts`, `app/globals.css`,
  `next.config.ts`. Concepts introduced: Spring Boot startup
  and component scanning, stereotype annotations
  (`@RestController`, `@Service`, `@Configuration`),
  constructor injection, Maven / `pom.xml` / wrapper,
  profiles + environment variables, `@ConfigurationProperties`,
  `@RestControllerAdvice`, Flyway, two database roles,
  Testcontainers.

- **16 Nov 2026 — Session 1 (continued), U1 done.** Key
  files: `V2__users_workspaces.sql`, `CurrentUser`,
  `RlsTransactionManager`, `WorkspaceAccess`,
  `WorkspaceService`, `TestFixtures`, `RlsIsolationTest`.
  Concepts introduced: Postgres RLS policies, JPA entities
  and Spring Data repositories, `@Transactional`
  (including joining a caller's transaction), custom
  `TransactionManager` bean override, JPA attribute
  converters, `@IdClass` composite keys, Java `ScopedValue`,
  `@TestComponent`.
- **17 Nov 2026 — CI fix.** First GitHub Actions run failed at
  web typecheck: `LayoutProps` is a Next 16 generated type
  (`.next/types`) that doesn't exist on a fresh checkout.
  `apps/web` `typecheck` script is now `next typegen && tsc
  --noEmit`. Lesson: scripts that run before `build` can't rely
  on `.next/` existing.
- **17 Nov 2026 — Session 2, U2 done.** Key files: `V3__refresh_tokens.sql`,
  `auth/{AuthController,AuthService,TokenService,AuthCookies}`,
  `users/{User,UserService,UserController}`,
  `common/security/{SecurityConfig,CookieBearerTokenResolver,
  AuthRateLimitFilter,CurrentUser}`, `AuthFlowTest`. Concepts
  introduced: Spring Security filter chain and `SecurityFilterChain`
  bean, stateless JWT auth with the OAuth2 resource server, cookies
  vs headers, bcrypt, token rotation and reuse detection,
  `TransactionTemplate` (programmatic transactions), pessimistic
  locking (`@Lock`), `@Modifying` queries, `@CookieValue`,
  Bean Validation on PATCH bodies, Bucket4j token buckets.
- **17 Nov 2026 — Session 2 (continued), U3 done.** Key files:
  `V4__accounts_categories.sql`,
  `accounts/{Account,AccountService,AccountController}`,
  `categories/{Category,CategoryService,DefaultCategories,
  CategoryController}`, `workspaces/{WorkspaceService,
  WorkspaceController}`, `AccountsApiTest`, `CategoriesApiTest`,
  `RlsIsolationTest`. Concepts introduced: a second RLS policy
  (`FOR ALL` with `USING` and `WITH CHECK`), composite foreign
  keys, unique indexes on `lower(name)`, Spring Data derived
  query methods, `saveAndFlush` and translating
  `DataIntegrityViolationException` into a 409, `@JsonValue`
  on enums, `@ResponseStatus`, `@PathVariable`, nested
  workspace-scoped routes, seeding data inside an existing
  transaction.
- **17 Nov 2026 — Session 2 (continued), U4 done.** Key files:
  `V5__transactions_tags.sql`,
  `transactions/{Transaction,TransactionService,
  TransactionController,TransactionQueries,TagRepository,
  TransactionCursor,TagController}`, `AccountRepository`
  (balance queries), `TransactionsApiTest`, `RlsIsolationTest`.
  Concepts introduced: `PUT` full replace vs `PATCH`, keyset
  (cursor) pagination with a row comparison, `JdbcTemplate`
  with a hand-built dynamic query and bound parameters,
  Postgres `ON CONFLICT DO NOTHING` and `array(subquery)`,
  native `@Query` with an interface projection, `@RequestParam`
  validation with `@Min`/`@Max`, composite foreign keys that
  carry `workspace_id` for defense in depth, `-Xlint`
  "this-escape" (don't call overridable methods from a
  constructor), soft delete and restore.
- **17 Nov 2026 — Session 2 (continued), U5 done.** Key files:
  `V6__transfer_legs.sql`,
  `transactions/{TransferService,TransferController,Transaction,
  TransactionQueries,TransactionService}`,
  `transactions/dto/{TransferRequest,TransferResponse}`,
  `TransfersApiTest`, `TransactionsApiTest`. Concepts introduced:
  one business operation writing two rows atomically in a single
  `@Transactional` method, a partial unique index
  (`WHERE ... IS NOT NULL`) as a structural guard, a static
  factory method on an entity, a private `record` used as a
  local helper type, guarding an older endpoint against rows
  a newer feature owns (`transfer_leg`).
- **18 Nov 2026 — Session 3, U6 done.** Key files:
  `common/config/OpenApiConfig`, `OpenApiDocsTest`,
  `lib/api/{client,schema.d}.ts`, `lib/{workspace.tsx,theme.ts,
  theme-init.ts,safe-redirect.ts}`, `lib/queries/{me,auth,
  workspaces}.ts`, `components/auth/auth-form.tsx`,
  `components/shell/{app-shell,sidebar,workspace-switcher,
  new-workspace-dialog,user-menu}.tsx`, `app/(auth)/*`,
  `app/(app)/*`. Concepts introduced: a springdoc `ModelResolver`
  bean (how the OpenAPI document gets field names), `@NotNull` to
  mark response fields required; on the web: App Router route
  groups and layouts, client vs server components
  (`"use client"`), `<Suspense>` around `useSearchParams`,
  TanStack Query mutations and cache seeding, React context,
  `useSyncExternalStore`, a shared in-flight promise to serialise
  token refreshes, Base UI / shadcn menus, dialogs and sheets.
- **18 Nov 2026 — Units renumbered.** Numbers now run in list
  order: Settings U24→U9, Budgets U9→U10, Recurring U10→U11,
  Monthly report U11→U12, CSV export U12→U13, PWA U13→U24
  (U0–U8 and U14–U23 unchanged). References in the context
  files were updated; old commit messages keep the numbers
  that were true when they were written. The comment
  in `V5__transactions_tags.sql` still says U10 for recurring
  (now U11); it is an applied migration, so it was left as is.
- **19 Nov 2026 — Session 3 (continued), U7 done.** Key files:
  `lib/{dates,transactions,category-icons}.ts` (+ tests),
  `lib/queries/{accounts,categories,tags,transactions}.ts`,
  `components/transactions/{quick-add-provider,quick-add-dialog,
  transaction-filters,transaction-list,transactions-view,
  native-select}.tsx`, `app/(app)/transactions/page.tsx`,
  `components/shell/{app-shell,sidebar}.tsx`. Concepts introduced:
  `useInfiniteQuery` and cursor paging, mutation hooks that
  invalidate several query keys, a React context that owns one
  global dialog plus a `keydown` listener, filters kept in the URL
  with `useSearchParams` and `router.replace`, a debounce with a
  timer ref, the "adjust state while rendering" pattern, Base UI
  combobox, native radio inputs styled as a segmented control,
  `@NotNull` on response records so OpenAPI marks fields required.
- **19 Nov 2026 — Session 3 (continued), U8 done.** Key files:
  `lib/{categories,format}.ts` (+ tests), `lib/queries/{accounts,
  categories}.ts`, `components/accounts/{accounts-view,account-dialog,
  account-types}`, `components/categories/{categories-view,
  category-dialog,delete-category-dialog}.tsx`, `app/(app)/{accounts,
  categories}/page.tsx`, `components/shell/sidebar.tsx`. Concepts
  introduced: a PATCH mutation hook per resource, one dialog serving
  both add and edit (mounted only while open), a confirm dialog that
  shows the API's 409 message, a two-level tree built from a flat
  list, signed money input, and the React lint rule against
  components created during render.
- **19 Nov 2026 — U9 done (web settings).** `/settings` page: name,
  timezone (native select from `Intl.supportedValuesOf`), period start
  day (1–28), dues digest checkbox. `useUpdateSettings` PATCHes `/me`
  and seeds the `me` cache with the answer; `lib/settings.ts`
  `changedSettings` sends only changed fields (tested). Sidebar
  Settings now links to `/settings`. No API change.
- **19 Nov 2026 — U10 done (budgets).** API: `V7__budgets.sql`,
  `budgets/{Period,Budget,BudgetRepository,BudgetService,
  BudgetController}` + `dto/`; tests `PeriodTest`, `BudgetsApiTest`.
  Web: `lib/budgets.ts`, `lib/queries/budgets.ts`,
  `components/budgets/budgets-view.tsx`, `app/(app)/budgets/page.tsx`.
  Concepts: Spring Data interface projections for a native query,
  `JOIN LATERAL` for "latest row at or before", a derived value
  (usage) computed per request, `Clock.withZone` for the user's today,
  `@RequestParam` + `@DateTimeFormat`, and `useSearchParams` behind
  `<Suspense>`. Validation: bean validation (`@Min`) answers 400,
  domain `ValidationException` answers 422.
- **19 Nov 2026 — U11 done (recurring + job queue).** API:
  `V8__jobs_recurring.sql`, `jobs/{JobQueue,JobHandler,JobPoller,
  JobsConfig}`, `recurring/{Frequency,Recurrence,RecurringRule,
  RecurringRuleRepository,RecurringService,RecurringController}` +
  `dto/`; tests `RecurrenceTest`, `RecurringApiTest`. Web:
  `lib/recurring.ts`, `lib/queries/recurring.ts`,
  `components/recurring/{recurring-view,rule-dialog}.tsx`,
  `app/(app)/recurring/page.tsx`. Concepts: `@Scheduled` +
  `@EnableScheduling`, `FOR UPDATE SKIP LOCKED` claiming, a job chain
  (each run queues the next), idempotency from a unique constraint plus
  `ON CONFLICT DO NOTHING`, `CurrentUser.runAs` in a background thread
  so RLS still applies, a partial unique index as a dedupe key,
  `@ConditionalOnProperty`, `ON DELETE SET NULL (column)`. Lesson: the
  JVM and database clocks can disagree (2.5 s in Docker here), so "run
  now" jobs are stamped with the database's `now()`.
- **19 Nov 2026 — U12 done (monthly report).** API: `reports/
  {ReportQueries,ReportService,ReportController}` + `dto/MonthlyReport`;
  test `ReportsApiTest`. Web: `lib/reports.ts`, `lib/queries/reports.ts`,
  `components/reports/report-view.tsx`, `app/(app)/reports/page.tsx`.
  Concepts: aggregate SQL with `SUM(...) FILTER (WHERE ...)`, grouping
  a child category under its parent with `COALESCE(parent.id, id)`,
  `LEFT JOIN` for the optional category, filling gaps in a series in
  Java rather than SQL, nested records as one response DTO, Recharts'
  `ResponsiveContainer` (needs a parent with a fixed height). Lesson:
  OpenAPI marks a primitive `long` as optional unless it has
  `@NotNull`, which made every money field `number | undefined` in the
  web types. Types for this unit were generated from a second API
  instance on port 8081 because the dev API on 8080 was still running
  the old build.
- **19 Nov 2026 — U13 done (CSV export).** API:
  `transactions/TransactionExportService` + one endpoint in
  `TransactionController`; test `TransactionExportApiTest`. Web:
  `components/transactions/transactions-view.tsx` (download link).
  Concepts: `ResponseEntity` to control headers and body, a literal
  path (`/export.csv`) winning over `/{transactionId}`, a service
  calling another service's paged `list` in a do/while on
  `nextCursor`, `BigDecimal.valueOf(unscaled, 2)` for paise to
  rupees, a plain `<a download>` instead of a fetch because the cookie
  rides along through the proxy. Skipped on purpose: streaming (whole
  CSV is built in memory, fine until ~100k rows) and 401 refresh on
  the link.

  *What to know (how it works):* click "Export CSV" -> browser GETs
  `/api/v1/workspaces/{id}/transactions/export.csv?<current filters>`
  -> Next proxies to Spring -> `TransactionController.exportCsv` builds
  a `TransactionFilter` (same parsing as the list) ->
  `TransactionExportService.csv` loads account and category names, then
  calls `TransactionService.list` 200 rows at a time (that call does
  the viewer check and runs under RLS) -> rows become CSV text ->
  response with `Content-Disposition: attachment`. Try it: `make dev`,
  open Transactions, set a date range, click Export CSV, open the file
  in Excel. Read next: `TransactionService.list` and
  `TransactionQueries.page` to see the paging this reuses.
- **19 Nov 2026 — U14 done (parties).** Key files: `V9__parties.sql`,
  `parties/{PartyRole,Party,PartyRepository,PartyService,
  PartyController}` + `dto/`, `PartiesApiTest`; changed
  `transactions/{Transaction,TransactionService,TransactionQueries,
  TransactionController,TransactionExportService,TransferService}` and
  `recurring/{RecurringRule,RecurringService}` + DTOs. Web:
  `lib/queries/parties.ts`, `components/parties/{parties-view,
  party-dialog,party-select}.tsx`, `app/(app)/parties/page.tsx`, plus
  the transaction list, filters, quick-add and recurring dialog.
  Concepts used: a composite foreign key `(party_id, workspace_id)` so
  a link can never cross workspaces; one service (`PartyService`)
  called by two others to share a validation rule; "keep if unchanged"
  on edit for archived links; one small shared React component used by
  two forms. Both U14 commits are pushed to `origin/main`.

  *What to know (how it works):* picking a party in quick-add ->
  `PUT/POST /transactions` with `party_id` -> `TransactionService`
  calls `PartyService.requireOpen` (422 if not in the workspace or
  newly archived) -> row saved -> `TransactionQueries` returns
  `party_id` -> the list maps it to a name with `useParties`. Try it:
  `make dev`, open Parties, add one, add a transaction for them, click
  the party to see their transactions. Read next: `PartyService` beside
  `AccountService` (same shape), then the `V9` migration's foreign keys.
- **19 Nov 2026 — U15 done (projects), browser pass pending.** Key files:
  `V10__projects.sql`, `projects/{Project,ProjectRepository,ProjectService,
  ProjectController}` + `dto/`, `ProjectsApiTest`; changed the same
  `transactions/*` and `recurring/*` classes U14 touched. Web:
  `lib/queries/projects.ts`, `components/projects/{projects-view,
  project-dialog,project-select}.tsx`, `app/(app)/projects/page.tsx`, plus
  the transaction list, filters, quick-add and recurring dialog.
  Concepts used: nothing new. This unit repeats U14's patterns (composite
  foreign key so a link cannot cross workspaces; one service called by
  two others to share a validation rule; "keep if unchanged" for archived
  links; one shared React select used by two forms). Seeing the same
  shape twice is the point: compare `PartyService` and `ProjectService`
  side by side.

  *What to know (how it works):* picking a project in quick-add ->
  `POST/PUT /transactions` with `project_id` -> `TransactionService`
  calls `ProjectService.requireOpen` (422 if not in the workspace or
  newly archived) -> row saved -> `TransactionQueries` returns
  `project_id` -> the list maps it to a name with `useProjects`. Try it
  (after stopping any old dev API on port 8080): `make dev`, open
  Projects, add one, tag a transaction, click the project to see its
  transactions. Read next: `V10__projects.sql`'s foreign keys, then
  U16 (dues), which links to both parties and projects.

- **20 Nov 2026 — U16 done (dues API).** Key files: `V11__dues.sql`,
  `dues/{Due,DueState,DueRepository,DuePayments,DueService,DueController}`
  + `dto/`, `DuesApiTest`; `TransactionService` now calls
  `DuePayments` when a request has `due_id`.
  Concepts used: pessimistic locking (`@Lock(PESSIMISTIC_WRITE)`, a
  `SELECT ... FOR UPDATE`) so two simultaneous payments cannot both pass
  the overpayment check; a small `@Component` split out of the service to
  avoid a circular dependency (`DueService` creates transactions,
  `TransactionService` checks dues); a derived state (`DueState.of`)
  instead of a stored column.

  *What to know (how it works):* `POST /transactions` with `due_id` ->
  `TransactionService.create` -> `DuePayments.requireAcceptsPayment`
  locks the due row, checks cancelled / type / outstanding and returns
  the due's party -> row saved with that party and `due_id` ->
  `GET /dues/{id}` sums live linked transactions into `paid_paise`,
  `outstanding_paise` and `state`. Try it: `make test-api`, or `make
  dev` and `POST /dues` with an `origin`. Read next: `DuePayments`, then
  `DueService.create`, then `DuesApiTest.partPaymentsOverdueAndOverpayment`.

- **20 Nov 2026 — U17 done (web dues).** Key files:
  `lib/dues.ts` (+ test), `lib/queries/dues.ts`, `components/dues/{dues-view,
  due-row,due-dialog,payment-dialog}.tsx`, `components/parties/party-ledger.tsx`,
  `app/(app)/dues/page.tsx`, `app/(app)/parties/[partyId]/page.tsx`,
  `app/(app)/layout.tsx`; changed `lib/transactions.ts`,
  `quick-add-dialog.tsx`, `lib/queries/transactions.ts`, `sidebar.tsx`,
  `parties-view.tsx`. Concepts used: a dynamic route segment
  (`[partyId]`) read with `useParams`, a `<Suspense>` boundary so a
  dynamic route can build, a `useQuery` that loops over cursor pages,
  deriving a display section from API data with a small tested function,
  and "send hidden fields back on a PUT" (the `due_id` bug).

  *What to know (how it works):* "Record payment" -> `PaymentDialog` ->
  `POST /transactions` with `due_id` (income for a receivable, expense for
  a payable) -> `DuePayments` locks the due and checks the amount -> the
  mutation refetches transactions, accounts and dues -> the row shows the
  new outstanding and state. "Add due" with "handed over" -> one
  `POST /dues` with `origin`; the API makes the loan transaction in the
  same database transaction. The ledger at `/parties/{id}` combines
  `GET /dues?party_id=`, the transaction list filtered by party, and
  totals summed in the browser. Try it: start Docker, `make dev`, add a
  party, open Dues. Read next: `lib/dues.ts`, then `DueDialog`'s
  `onSubmit` beside `DueService.create` in the API.

- **20 Nov 2026 — U18 in-app reminders (web only).** Key files:
  `lib/dues.ts` (`dueAlerts`, `dueAlertText`, tested),
  `components/dues/dues-banner.tsx` (`useDueAlerts`, `DuesBanner`),
  changed `home-greeting.tsx` and `sidebar.tsx`. No API change: the
  banner and the Dues badge reuse `useDues` (same cache as the Dues page,
  so any due change updates both) and count overdue + due-today dues for
  the active workspace. Dismissing the banner stores today's date in
  localStorage per workspace, so it returns the next day. The email
  digest is not built (no provider chosen). Concepts used: a shared hook
  used by two components, derived data instead of a new endpoint,
  guarded localStorage. Try it: `make dev`, add a due dated yesterday,
  look at Home and the sidebar. Read next: `dues-banner.tsx`.
  *Browser pass (20 Nov 2026):* no dues -> no banner or badge; one overdue
  due -> badge 1; adding a due-today one -> Home banner "1 due overdue ·
  1 due today" and badge 2; dismiss -> banner gone after reload while the
  badge stays; cancelling the overdue due -> badge 1 and banner "1 due
  today"; 360px (iframe) no horizontal scroll; no console errors.
  `make check` passed. Not checked: light theme (the white-on-red badge
  contrast), several workspaces, a day rollover bringing the banner back.
- **21 Nov 2026 — U18 done (daily dues digest).** Key files:
  `DuesDigestJob.java`, `V12__dues_digests.sql`, `UserService.create`
  (queues a user's first job), `JobPoller.java`, `application.yml` and
  `.env.example` (MAIL_*), `DuesDigestTest.java`. One job per user
  re-queues itself for the next 08:00 in their timezone; the claim row
  in `dues_digests` and the send share one transaction, so a failed send
  retries and a repeat run sends nothing. Concepts used: a self-queuing
  job, `ON CONFLICT DO NOTHING` as a once-a-day lock, row-level
  security on a user-scoped table (even the owner role sees no rows
  without a current user), `@MockitoBean` for the mail sender.
  Try it: set MAIL_* in `apps/api/.env`, run the API with
  `APP_DUES_DIGEST_HOUR=0 APP_JOBS_POLL_MS=30000`, add a user with an
  overdue due. Note: V12 queued jobs for existing users; turn their
  digest off first if they have fake emails. Read next: `DuesDigestJob.handle`.
  *U15 browser pass (21 Nov 2026):* empty state, add project, duplicate
  name in another case rejected ("A project with this name already
  exists"), archive moves it to an "Archived" section and out of the
  pickers, quick-add with a project shows the name on the row, Project
  filter (UI and URL `?project_id=`, Export CSV link keeps it), CSV has
  the `project` column after `party` with the comma-name quoted,
  recurring dialog project select and the job copied the project onto
  both transactions it made. 360px: no horizontal scroll on /projects,
  /transactions, /recurring. Light theme /projects looks fine. No
  console errors. Not checked: editing a project's name/notes, an
  archived project staying on an already-linked transaction (covered by
  API tests).
- **21 Nov 2026 — U19 done (attachments).** Key files:
  `V13__attachments.sql`, `attachments/{ObjectStorage,AttachmentService,
  AttachmentController,Attachment,StorageProperties}`, `AttachmentsApiTest`,
  `PostgresTestBase` (s3mock container), `docker-compose.yml` (`s3`),
  `components/attachments/attachment-list.tsx`, `lib/queries/attachments.ts`.
  Concepts introduced: an S3 client (AWS SDK v2) as the one gateway to object
  storage, streaming a request body with `HttpServletRequest.getInputStream()`
  instead of multipart, `TransactionSynchronization.afterCommit` (do the side
  effect only after the database commit), `CHECK num_nonnulls(...) = 1`
  (exactly one parent), a `GenericContainer` in Testcontainers, response
  headers that make a download safe (`nosniff`, `sandbox`), and on the web an
  invisible `<input type="file">` driven from a button.
  *Housekeeping (21 Nov 2026):* an earlier half-built U19 (untracked files,
  never committed) was deleted and U19 restarted from the plan. Docker is now
  shut down; the orphaned `hisaab-db-1` container and the old `hisaab_pgdata`
  volume were removed (volumes `hisaab_api_pgdata` and `hisaab_api_s3data`
  kept). Four throwaway test users (smoke*, u19-browser-1) have the dues
  digest turned off so no mail goes to example.com. Docs synced: README,
  CLAUDE.md, architecture, project-overview, code-standards, ui-context.
- **24 Nov 2026 — U20 done (per-party PDF statement).** Key files:
  `exports/{PartyStatementController,PartyStatementService,StatementPdf}`,
  `PartyStatementApiTest`, `MoneyFormatTest`, `PartyService.get`,
  `resources/fonts/NotoSans-Regular.ttf`, `components/parties/party-ledger.tsx`.
  Concepts introduced: a pure renderer class that takes strings and returns
  `byte[]` (no Spring, no DB) next to a service that gathers the data through
  other features' services; PDFBox (`PDDocument`, `PDPageContentStream`, an
  embedded `PDType0Font` so ₹ draws, and measuring text with `getStringWidth`
  to size columns); `try`-with-resources for the document and font stream;
  `ResponseEntity<byte[]>` with `ContentDisposition.attachment()`; reading a
  PDF back in a test with `Loader.loadPDF` and `PDFTextStripper`; why money is
  formatted from a `long` by hand (`NumberFormat` groups by one size only).
  Try it: `make db-up && make dev`, open a party, click Download statement.
  Read next: `PartyStatementService.statement`, then `StatementPdf.Page.table`.
- **24 Nov 2026 — U21 done (workspace Excel export).** Key files:
  `exports/{WorkspaceExportController,WorkspaceExportService}`,
  `WorkspaceExportApiTest`, `pom.xml` (`poi.version`),
  `components/transactions/transactions-view.tsx`, `lib/api/schema.d.ts`.
  Concepts introduced: Apache POI's `XSSFWorkbook` (workbook, sheet, row, cell;
  `CellStyle` for bold, number and date formats; `createFreezePane`);
  why a cell's type matters (text vs number vs date, so Excel can sum and sort);
  why money stays a `long` until the cell is written (xlsx only stores doubles);
  reusing a service that is already a security boundary instead of querying
  again; `@Transactional(readOnly = true)` to read two sheets from one snapshot;
  reading a workbook back in a test with `new XSSFWorkbook(InputStream)`.
  Try it: `make db-up && make dev`, open Transactions, click Export all (Excel).
  Read next: `WorkspaceExportService.export`, then `moneyCell` and `sheet`.
- **24 Nov 2026 — U22 done (nightly database backup).** Key files:
  `scripts/backup-db.sh`, `.github/workflows/backup.yml`, `Makefile` (`backup`),
  `docker-compose.yml` (second bucket), `README.md` (Backups). No Java change.
  Concepts introduced: `pg_dump --format=custom` and `pg_restore` (and why the
  restore client must be as new as the dump's); why a backup needs a role with
  `BYPASSRLS` (RLS hides rows from every normal role, including the table owner
  because policies are forced) and why that role stays out of the API; GitHub
  Actions `schedule` (cron in UTC), `workflow_dispatch`, repository secrets and
  variables, and gating a job with `if: vars.X`; running tools as Docker images
  instead of installing them; streaming to S3 from stdin (`aws s3 cp -`); bash
  safety (`set -euo pipefail`, `trap ... EXIT`); R2 lifecycle rules for retention.
  Try it: `make db-up && make backup`, then list the bucket with the aws-cli
  image (see README, Restore). Read next: `scripts/backup-db.sh` top to bottom,
  then `backup.yml`.
- **25 Nov 2026 — U23 done (phone layout).** Key files:
  `components/shell/{bottom-tabs,app-shell,sidebar}.tsx`,
  `components/transactions/quick-add-dialog.tsx`, `components/providers.tsx`,
  `app/globals.css`. Web only. Concepts introduced: Tailwind's mobile-first
  breakpoints (base classes are the phone, `md:` the desktop, `md:hidden` /
  `hidden md:block` to swap whole components); restyling a generated shadcn
  component through `className` (`tailwind-merge` lets the later class win)
  instead of editing `components/ui`; one Base UI dialog used as a centred
  dialog or a bottom sheet; `position: sticky` for a footer inside a scrolling
  popup; a CSS custom property set in a media query and read with `calc(var())`;
  `dvh` units; testing a phone width with a same-origin iframe.
  Try it: `make db-up && make dev`, open http://localhost:3000, make the browser
  narrower than 768px (or use the device toolbar), tap Add and More.
  Read next: `bottom-tabs.tsx`, then the `DialogContent` classes in
  `quick-add-dialog.tsx`, then `app-shell.tsx`.
- **25 Nov 2026 — U24 done (PWA).** Key files: `app/manifest.ts`,
  `app/icon.svg`, `app/apple-icon.png`, `public/icon-*.png`, `app/layout.tsx`.
  Web only. Concepts introduced: the web app manifest and what makes a site
  installable (manifest + icons + HTTPS; a service worker is not required);
  Next.js metadata file conventions (`manifest.ts`, `icon.svg`, `apple-icon.png`
  become routes and `<head>` tags with no wiring); the `viewport` export and
  per-colour-scheme `themeColor`; maskable icons (the OS crops them to a shape,
  so the art stays in the central 80%); rendering PNGs from an SVG with `sharp`.
  Try it: `make dev`, open http://localhost:3000 in Chrome, look for the install
  icon in the address bar, install, and it opens in its own window. On a phone
  it needs the deployed HTTPS site (Chrome menu > Install app; iOS Share > Add
  to Home Screen). Read next: `app/manifest.ts`, then `app/layout.tsx`.
- **25 Nov 2026 — U25 done (leaner defaults and navigation).** Key files:
  `categories/DefaultCategories.java`, `components/shell/sidebar.tsx`,
  `components/shell/user-menu.tsx`. No migration: only new workspaces get the
  shorter lists (personal 15 categories, business 12, none with children);
  existing workspaces keep what they have, and a local dev database can be reset
  with `make db-down && make db-up`. The seeding code (`CategoryService`) did not
  change because every seed simply has an empty child list. Tests that relied on
  a default "Groceries" now create it through the API. Sidebar: Home,
  Transactions, Accounts, Dues, Reports, then a native `<details>` "More" group
  (Budgets, Recurring, Categories, Parties, Projects) that opens itself when the
  current page is inside it. Settings is "Profile & settings" in the user menu.
  The `nav` has `min-h-0 overflow-y-auto`, so only the links scroll. The "Soon"
  placeholder branch was removed (every page exists). Concepts introduced: the
  native `<details>`/`<summary>` disclosure (no state to manage), Tailwind's
  `group-open:` variant, and why a flex child needs `min-h-0` before
  `overflow-y-auto` works. How a request flows: `POST /workspaces` ->
  `WorkspaceService.create` -> `CategoryService.seedDefaults` -> `DefaultCategories.forKind`.
  Try it: `make dev`, sign up a new user, open Categories (10 expense, 5 income,
  no subcategories), add a subcategory under Food, open /budgets and see More
  expand, shrink the window height and watch only the nav scroll. Read next:
  `DefaultCategories.java`, then `sidebar.tsx`.
- **25 Nov 2026 — U26 done (expense-only categories, budget Edit/Remove, no stale
  pages).** Key files: `categories/DefaultCategories.java`,
  `db/migration/V14__expense_only_categories.sql`,
  `categories/ExpenseOnlyMigrationTest.java`, `components/providers.tsx`,
  `components/budgets/budgets-view.tsx`. **Categories:** income has no
  categories (creating one is 422 `invalid_kind`; income transactions are
  uncategorized); defaults are the user's list (personal 8, business 8, no
  children). V14 deletes every income category and the named default expense ones
  from existing workspaces, nulls them on transactions and dues, promotes custom
  children of a deleted parent to top level. **Gotcha found:** these tables have
  `FORCE ROW LEVEL SECURITY`, which applies to the owner too, and a migration has
  no current user, so a plain UPDATE/DELETE changes zero rows silently. V14 lifts
  FORCE on three tables and restores it in the same transaction; the migration
  test seeds old data and runs the file to prove it. **Budgets:** Edit and Remove
  are now outline buttons (Remove = amount 0). **Stale pages:** each mutation hook
  refreshed only its own queries, so a new transaction never refreshed budgets or
  reports. Now `MutationCache.onSuccess` in `providers.tsx` invalidates every query
  after any successful mutation (TanStack awaits it before the caller's
  `onSuccess`); the per-hook invalidations were deleted; logout opts out with
  `meta: { skipRefresh: true }`. Concepts: Postgres FORCE RLS vs the table owner,
  `CREATE TEMP TABLE ... ON COMMIT DROP`, `MutationCache` global callbacks, query
  invalidation prefix matching (`invalidateQueries()` with no key matches all).
  Try it: `make dev` (V14 runs on your local DB), open Categories and Budgets, set
  a budget, add an expense from Add, watch the budget update with no reload. Read
  next: `providers.tsx`, then `V14__expense_only_categories.sql`.
- **30 Nov 2026 — U27 done (pre-deploy fixes).** Key files:
  `auth/AuthService.java` (`login`), `common/security/{AuthRateLimitFilter,BucketCache}.java`,
  `common/web/TooManyRequestsException.java`, `common/money/Money.java`,
  `dues/DuesDigestJob.java`. API only. **Rate limits:** a login now has to pass two
  checks. First the per-IP filter (a wide net: 60 a minute), then, inside
  `AuthService.login`, a per-email bucket (5 a minute). The email check lives in the
  service, not the filter, because the email is inside the JSON body and a servlet
  filter would have to buffer and re-read the body to see it. How a request flows:
  `POST /auth/login` -> `AuthRateLimitFilter` (by IP) -> `AuthController.login` ->
  `AuthService.login` -> `BucketCache.tryConsume(email)` -> bcrypt only if a token was
  left; with none left it throws `TooManyRequestsException`, which
  `GlobalExceptionHandler.handleDomain` turns into a 429 body like every other
  `DomainException`. **Money:** one place formats paise, so the statement and the
  digest cannot disagree. Concepts: token buckets (Bucket4j capacity and greedy
  refill), a `LinkedHashMap` in access order as a bounded LRU cache
  (`removeEldestEntry`), why a limit keyed only by IP breaks behind a shared proxy
  and why a header like `X-Forwarded-For` cannot be trusted unless a trusted proxy
  sets it, `EnumMap`, and moving a test class with `git mv` so history follows.
  Try it: `make db-up && make dev`, then POST a wrong password to
  `/api/v1/auth/login` six times for one email and watch the sixth return 429
  `rate_limited` while another email still gets 401. Read next: `BucketCache.java`,
  then `AuthService.login`, then `AuthRateLimitTest`.
- **30 Nov 2026 — U28 done (deploy).** Key files: `README.md` (Deploy),
  `health/HealthController.java` (`/ping`), `common/security/SecurityConfig.java`,
  `apps/api/Dockerfile`, `application.yml`, `apps/web/next.config.ts`. What a request
  now travels through: browser -> Vercel (serves the pages, and its rewrite forwards
  `/api/*`) -> Render (the Spring Boot API in a Docker container) -> Neon (Postgres,
  over TLS, as `hisaab_app`, so row-level security applies) and R2 for files. Flyway
  runs at API start as `hisaab_owner`. Concepts introduced: hosting split (static and
  server-rendered web on one platform, container API on another, managed Postgres on
  a third); environment variables as the only place credentials live; why the web app
  and API share an origin through a rewrite (cookies stay first-party, but CORS still
  checks the `Origin` header); build-time versus run-time configuration (the rewrite is
  baked in at build); connection pooler versus direct connection and why a migration
  tool needs the direct one; free-tier limits as design constraints (sleep, compute
  hours) and how a polling interval turns into a bill. Try it: open the Vercel
  address, sign up, add an expense. Read next: the README Deploy section, then
  `application.yml`, then `JobPoller.java` (`app.jobs.poll-ms`).
- **2026-11-30 — `/impeccable init`.** Added `PRODUCT.md` at the repo root: users
  (family and friends first), purpose, positioning (personal spending plus a dues
  ledger in one place, plain words), operating context, principles, accessibility.
  It points to `context/project-overview.md` and `context/ui-context.md` instead of
  copying them, so those stay the source of truth. No code changed. Read next:
  `PRODUCT.md`, then run `/impeccable document` to record the current visual system
  in `DESIGN.md`.
- **2026-12-01 — Day-2 deploy issues (no Java or web code changed).** Files:
  `.github/workflows/backup.yml`, `README.md`, this file. Five reports, three
  causes. (1) **Late backup:** GitHub's `schedule` trigger is best effort, not a
  clock; runs started 1 to 13 hours late. The workflow cron moved off the busy `:30`
  slot to `17 20 * * *`. (2) **No digest:** by design, the Ramesh due has no due
  date, and `DuesDigestJob.query` needs `due_date <= today + 3`. (3-5) **Alert, dead
  keep-alive, site down:** two problems, explained in Open Questions ("Keep-alive
  disabled"); the first diagnosis (a restart outlasting cron-job.org's timeout) was
  wrong, corrected the same evening from the job's failure history.
  How a health probe flows: Render -> `HealthController` -> `HealthService.check` ->
  `SELECT 1` on Neon; `/ping` returns "ok" without the database, so it cannot fail
  because Neon is slow. Concepts: liveness (is the process up) versus readiness (are
  its dependencies up), why a platform should restart on the first only, and cascade
  failures (one slow check, then a restart, then monitor timeouts, then sleep). **You
  still have to do:** set Render's health check path to `/api/v1/health/ping`,
  re-enable the cron-job.org job (check its history for the failure reason, turn on
  failure emails). Read next: `HealthController.java`, then README Deploy steps 4
  and 6.
- **2026-12-01 (later) — API-unreachable page.** File: `apps/web/components/shell/app-shell.tsx`
  only. `AppShell` calls `useMe()` (TanStack Query); a 401 `ApiError` means signed
  out and redirects to `/login`, any other error means the API could not be reached,
  and that branch now explains it and offers "Try again" (`me.refetch()`, disabled
  while `me.isFetching`) and a `next/link` "Go to login" styled with `buttonVariants`
  (the same pattern as the transactions page). Concepts: `Link` for client-side
  navigation versus a button that refetches, and telling "not signed in" from "server
  down" by the HTTP status. Verified: lint, `tsc`, 78 web tests; not in a browser.
  Try it: stop the API (or point `API_URL` at a closed port), open a page, see the
  message. Read next: `lib/queries/me.ts` and `components/providers.tsx` (retry rule).
- **2026-12-01 (night) — U32, J-Card review follow-ups.** Files: new
  `components/home/j-card.tsx`; changed `home-dues.tsx`, `sides.tsx`, `home-view.tsx`,
  `lib/reports.ts` (+ test), `components/reports/report-view.tsx`,
  `transactions-view.tsx`, `app/(app)/transactions/page.tsx`; renamed
  `dues-banner.tsx` to `use-due-alerts.ts`. Flow: Home renders `HomeView`, which now
  has no banner; `HomeDues` already held the dues list and today's date, so it calls
  `dueAlerts` and `dueAlertText` (pure functions in `lib/dues.ts`) and prints the
  summary in its header. `Side` and `HomeDues` both wrap their content in `JCard`, a
  presentational component that takes a `spine` string and `children`. On Reports,
  `report-view.tsx` builds `SummaryPanel`; Net's sentence comes from `netChangeText`,
  integer paise subtraction through `formatINR`, no floats. Concepts: a React
  component that only lays out its `children` (the `JCard` wrapper) versus one that
  fetches data; `aria-hidden` for decoration plus an `sr-only` prefix so a
  screen reader hears "Dues, Needing attention" once; CSS `writing-mode:
  vertical-rl` with a 180 degree rotate for the spine text; why a percentage is the
  wrong tool when the base can be negative; Next.js `git mv` rename keeping history.
  Try it: `make db-up`, `make dev`, then Home (spines, dues header), Reports (set a
  previous period with a negative net), Transactions (title and exports on a row, wrap
  at 390px). Read next: `components/home/j-card.tsx`, then `lib/reports.test.ts`.
  Browser-checked the same night (see Completed).
