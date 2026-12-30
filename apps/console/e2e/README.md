# Console E2E Tests

End-to-end tests for the Openlane console app, using **Playwright**.

> **Status:** active. Storage-state auth and multi-role seeding are implemented.

## Storage-state auth (implemented)

`e2e/global-setup.ts` runs automatically and seeds four users into **one shared
org**, saving each session to `e2e/.auth/<role>.json` plus a `manifest.json`
(emails + shared org id). **Every run seeds fresh sessions** (~40s). Opt into
reuse with `E2E_REUSE_AUTH=1`, which is only honoured after a probe proves the
captured sessions still return authenticated data from core.

On top of that, **each Playwright worker logs its own profiles in** rather than
replaying the captured state. That matters because `auth.ts`'s signOut event
POSTs `/v1/logout` and revokes tokens _server-side_: with one shared session, a
single test tripping the session-expired modal killed every worker in the run.

| Profile    | Backend role | Seeded state            |
| ---------- | ------------ | ----------------------- |
| owner      | OWNER        | `.auth/owner.json`      |
| superadmin | SUPER\_ADMIN | `.auth/superadmin.json` |
| admin      | ADMIN        | `.auth/admin.json`      |
| member     | MEMBER       | `.auth/member.json`     |
| readonly   | AUDITOR      | `.auth/readonly.json`   |

`superadmin` covers `OrgMembershipRole.SUPER_ADMIN`, which the console treats as
owner-equivalent via `isOwnerOrSuperAdmin` — the Billing page and its nav entry
are the gates that distinguish it from `admin`, and `permissions.spec.ts` asserts
that split across all five profiles.

Core's FGA model is the source of truth for what `superadmin` may do:
`fga/model/roles/roles.fga` defines it as _"equivalent to the owner except no
access to delete the organization itself"_. `permissions-matrix.spec.ts` encodes
exactly that in one place — `withSuperAdmin()` grants `superadmin` wherever a
gate grants `owner`, rather than repeating the role in every gate's list. No gate
currently exercises org deletion; if one is added, it must opt out of that helper.

**Every profile above is registered by `global-setup.ts` against core's public
API**, so the suite runs for anyone who can run core locally.

Switch role with the **`authProfile`** test option — never with
`storageState: authFile(...)`. `authProfile` routes through the worker-scoped
`sessionFor` fixture, which gives each worker its own login; pinning
`storageState` directly replays one shared session and reintroduces the
cross-worker logout cascade described above.

```ts
import { test, expect } from '../fixtures/auth' // logged in as owner by default

test.describe('as readonly', () => {
  test.use({ authProfile: 'readonly' }) // switch role
  test('...', async ({ page }) => { ... })
})
```

Seeding is programmatic (no email service): the owner onboards via UI, then
`e2e/utils/api.ts` creates the shared org and adds each role through a request
to join that the owner approves, then sets their `defaultOrgID` so login lands
in that org.

### Storage state vs. fresh users — which to use

- **Storage state** (`import { test } from '../fixtures/auth'`) — the default for
  render, search/filter, additive-create, validation, and permission specs.
  Fast (~2–9s, no per-test login). The Owner org is **long-lived, shared, and
  concurrently mutated by 8 workers**, so within these tests:
  - Do NOT assert empty-state, exact counts, or rely on a pristine org.
  - After creating an entity, **search its unique name** before asserting on /
    operating on its row — never assume the new row is on the default/first page
    (pagination + concurrent creates will bury it → flaky).
  - Every test must start with its own `await page.goto(...)` (there is no implicit
    post-onboarding landing page like the seeded path had).
- **Fresh per-test user** (`seedLoggedInUser(page, slug)`, ~12–15s) — only for
  tests that need a **pristine/empty org** (empty-state assertions, exact member
  counts, invite-list contents) or exercise **login/onboarding**. A spec keeps
  these in-file via a second test instance:
  ```ts
  import { test, expect } from '../fixtures/auth'      // shared Owner (fast)
  import { test as freshTest } from '@playwright/test'  // un-authed → seeds its own org
  // ...share-safe tests use test(...)...
  freshTest.describe('<area> — fresh org', () => {
    freshTest('empty state ...', async ({ page }) => { await seedLoggedInUser(page, '<slug>'); ... })
  })
  ```
  `auth.spec.ts` (login UI) and `public.spec.ts` (unauthenticated routes) use the
  bare `@playwright/test` `test` with no storage state.

**Gotchas worth knowing:**

- **reCAPTCHA:** the dev `.env` ships a real `NEXT_PUBLIC_RECAPTCHA_SITE_KEY`, so
  `login.tsx` gates submit on it. `loginViaForm` installs the reCAPTCHA shim
  (stubs grecaptcha, mocks `/api/recaptchaVerify`, blocks the Google bundle) — a
  no-op when the key is unset.
- **GraphQL `/query` auth:** needs `Authorization: Bearer` **and** the
  `temporary-cookie` session **and** CSRF. CSRF is double-submit (header must
  equal cookie, value arbitrary) so `api.ts` mints its own token instead of
  calling the flaky `/csrf` endpoint.
- **FGA lag:** a new membership is not visible to the member right away
  (authorization propagation lag); it is verified out-of-band by polling the
  member's own session.

## Layout

```
apps/console/e2e/
├── README.md            # this file
├── tests/               # Playwright spec files, one per area
├── fixtures/            # custom test fixtures (auth, seeded org, API client)
├── pages/               # page-object models, one per high-traffic page
└── utils/               # helpers (selectors, network mocks, data factories)
```

## Running

Two prerequisites for either mode:

1. **Backend** — `theopenlane/core` running on port **17608** with `server.dev: true`
   (returns verify tokens so we can register users without email). `task run-dev`.
2. **Console** on port **3001** — either the dev server or a production build (below).

Every runner is a `task` in the root `Taskfile.yaml`, runnable from anywhere in
the repo. Arguments after `--` are passed straight through to Playwright.

```bash
task e2e:full                            # RECOMMENDED for a full run — builds, serves, runs, tears down
task e2e                                 # all tests against whatever is already on :3001
task e2e -- --grep auth                  # filter by title
task e2e -- tests/tasks.spec.ts          # one file
task e2e -- --last-failed                # re-run only previous failures
task e2e:ui                              # interactive UI mode
task e2e:headed                          # visible browser
task e2e:report                          # open the HTML report from the last run
task e2e:typecheck                       # tsc the e2e project (no run)
task e2e:sharded                         # self-managing sharded runner (restarts server on bloat)
task e2e -- --project=controls           # one segment (see below)
```

Each task is a thin wrapper over the matching `apps/console` package script, so
`cd apps/console && bun run e2e …` still works if you prefer it.

### Segments

The suite is split into 14 Playwright projects by product area, so a failing
area can be re-run on its own instead of paying for the whole suite (~1250 tests).

| Segment         | Files | Tests | Covers                                                               |
| --------------- | ----: | ----: | -------------------------------------------------------------------- |
| `accessibility` |     5 |   320 | axe WCAG 2.2 AA scans of every page, detail tab and key overlay      |
| `permissions`   |     3 |   235 | permission matrix, role gating                                       |
| `automation`    |    10 |   150 | campaigns, questionnaires, templates, workflows, tasks               |
| `admin`         |    12 |   143 | org settings, user management, developers, integrations, custom data |
| `registry`      |    11 |   120 | vendors, assets, personnel, platforms, system details                |
| `controls`      |    14 |   110 | controls, subcontrols, objectives, mapping, standards                |
| `exposure`      |     9 |    98 | risks, findings, vulnerabilities, action plans, reviews              |
| `documents`     |     8 |    88 | policies, procedures                                                 |
| `programs`      |     3 |    74 | programs list, CRUD, wizard                                          |
| `platform`      |     9 |    74 | dashboard, search, notifications, cross-cutting, table prefs         |
| `auth`          |     6 |    74 | login, onboarding, org lifecycle, public routes, user settings       |
| `trust-center`  |     3 |    48 | trust center, documents, NDAs                                        |
| `evidence`      |     2 |    39 | evidence list and CRUD                                               |
| `smoke`         |     1 |     1 | single sanity check                                                  |

The counts are a snapshot and drift as specs land; `task e2e -- --project=<name>
--list` is the authoritative answer.

```bash
task e2e -- --project=controls                     # one segment
task e2e -- --project=evidence --project=smoke     # several
task e2e:segment -- controls                       # shorthand for the above
task e2e -- --project=admin --grep delete          # filter inside a segment
task e2e -- --project=permissions --shard=1/4      # still composes with sharding
```

A typo prints the full list of valid names, so there is nothing to memorise.

Membership lives in [`segments.ts`](./segments.ts). Every spec must belong to
**exactly one** segment — `playwright.config.ts` calls
`assertSegmentsCoverAllSpecs()` at load, so an unassigned or double-assigned
spec fails every Playwright command with a message naming the file. That is
deliberate: it makes it impossible for a new spec to quietly stop running.
When you add a spec, add it to a segment in the same commit.

### Mode A — dev server (simplest, slowest)

```bash
task dev:console            # next dev on :3001 (Turbopack)
task e2e                    # against the dev server on :3001
```

`next dev` compiles each route on first hit (3–45s) and the server bloats over a
long run, so a full suite is ~30 min. Fine for iterating on a few specs; use
Mode B for the whole suite. (Or set `PLAYWRIGHT_USE_WEBSERVER=1` to let Playwright
start the dev server itself.)

### Mode B — production build (fast, recommended for full runs)

A `vinext` build served by `vite preview` has **no compile tax and no memory
degradation**, so a full run is a small fraction of Mode A's. `task e2e:full`
(`e2e/run-prod-suite.sh`) does the whole dance for you — build, serve, run, tear
down — and serves on **:3004** so it never fights a `next dev` already on :3001:

```bash
task e2e:full                                   # everything
E2E_SKIP_BUILD=1 task e2e:full                  # reuse the last build
task e2e:full -- tests/tasks.spec.ts            # pass through to playwright
```

> The build needs several GB of RAM and a few minutes.

Doing it by hand is still fine. Over HTTP `localhost` it needs two test-only env
flags (both **default-off**, so production deploys are unaffected):

```bash
export COOKIE_PLAYWRIGHT_INSECURE=true AUTH_TRUST_HOST=true
bun run build:vinext
bun run start:vinext --port 3001
# in another shell:
task e2e
```

- `COOKIE_PLAYWRIGHT_INSECURE=true` — emits dev-style cookies (`secure:false`, no
  `Domain`, `sameSite:lax`) so the browser accepts the session/CSRF cookies over
  HTTP. Without it a prod build sets `Secure; SameSite=None; Domain=.theopenlane.io`,
  which the browser rejects on localhost → CSRF / session-expired errors. It must
  be set on both commands: the build declares it for the Worker, and the server reads
  its value when it starts. See `packages/dally/src/index.ts` → `useInsecureCookies`.
- `AUTH_TRUST_HOST=true` — Auth.js auto-trusts the host only in dev; a prod build
  rejects every host (`UntrustedHost`) unless you opt in. Read when the server
  starts, so set it on `bun run start:vinext`.

> Re-run `bun run build:vinext` only when app/auth code changes — not between test runs.

### Environment variables

| Variable                         | Default                  | Purpose                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| -------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `COOKIE_PLAYWRIGHT_INSECURE`     | off                      | **Mode B only.** Dev-style insecure cookies so a prod build works over HTTP localhost.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `AUTH_TRUST_HOST`                | off                      | **Mode B only.** Make Auth.js trust `localhost` in a prod build.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `E2E_WORKERS`                    | `8`                      | Local parallel worker count (CI is always 1). 16-core box handles ~12.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `E2E_RESEED`                     | off                      | Legacy no-op alias — seeding is already fresh every run.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `E2E_REUSE_AUTH`                 | off                      | Set to `1` to reuse `.auth/` between runs for tight iteration. Honoured only if a probe proves the captured sessions still work.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `E2E_RUN_ID`                     | timestamp                | Pin the per-run id so all users/emails in one invocation match.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `E2E_BASE_URL` / `E2E_PORT`      | `http://localhost:3001`  | Console URL / port under test. `e2e:full` defaults `E2E_PORT` to `3004`. **Must be 3001 or 3004** — core's CORS `alloworigins` allows no other origin, and the browser calls core directly.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `E2E_API_BASE`                   | `http://localhost:17608` | Backend (core) base URL.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `E2E_EMAIL_DOMAIN`               | `e2e-${runId}.invalid`   | Per-run email domain for seeded users.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `E2E_STRIPE_SECRET_KEY`          | off                      | Opts in to `billing-stripe-sandbox.spec.ts` and `billing-stripe-lifecycle.spec.ts` (post-trial states on a Stripe test clock, ~6 min). Test-mode key only. Core, the console (`STRIPE_SECRET_KEY`) and this key must all use **Openlane's** Stripe sandbox. Core needs `CORE_SUBSCRIPTION_ENABLED=true`, `CORE_SUBSCRIPTION_PRIVATESTRIPEKEY`, `CORE_ENTCONFIG_MODULES_USESANDBOX=true` and `CORE_ENTCONFIG_MODULES_DEVMODE=false`. Never point it at a core holding a live key: creating the org would create a live customer. Run them with `--config=playwright.stripe-sandbox.config.ts`, which skips global setup, so the seeded orgs do not leave Stripe customers behind. |
| `E2E_SKIP_BUILD`                 | off                      | **`e2e:full` only.** Reuse the existing production build instead of rebuilding.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `PLAYWRIGHT_USE_WEBSERVER`       | off                      | Let Playwright start the dev server via `webServer` config (Mode A).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` | (from `.env`)            | If set, login gates on reCAPTCHA; the login helper shims it. Build-time inlined.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `CI`                             | off                      | Enables `forbidOnly` + the `github` reporter and drops the default worker count to 4. `retries` is `1` everywhere (see `playwright.config.ts`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

`E2E_SHARD_SIZE` and `E2E_RSS_LIMIT_MB` tune `task e2e:sharded` (see
`run-sharded.sh`).

## CI

Two workflows cover this suite:

| Workflow                               | Trigger                                 | What it does                                                                                                                                              |
| -------------------------------------- | --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.github/workflows/console-checks.yml` | every pull request + push to `main`     | Console type-check, unit tests (`apps/console/src` + `packages`), E2E type-check, `playwright test --list`. No backend needed, fails in ~1 min.           |
| `.github/workflows/console-e2e.yml`    | every pull request, `workflow_dispatch` | The full suite, **sharded across 4 parallel jobs**, each with its own `theopenlane/core` stack. A fifth job merges the blob reports into one HTML report. |

`console-checks` fails fast: it catches broken specs (type errors, duplicate
titles, unresolvable imports) in about a minute without any backend, so a typo
never costs four full E2E shards.

`console-e2e` runs the real suite on every PR. Notes if you touch it:

- **On CI the reporter is `blob`, not `html`.** Each shard emits a blob report;
  the `merge-reports` job combines them into the HTML report and the GitHub
  annotations. Do not "restore" the `github`/`html` reporters to the shard jobs
  — that breaks the merge and leaves you with four partial reports.
- **Every shard brings up its own core stack.** GitHub-hosted runners cannot
  share a service between matrix jobs. That is why shards are data-isolated for
  free, and why `next build` and the ~40s seed are paid four times.
- Shard balance is even (181/181/181/180 of 723) because `fullyParallel` splits
  at the test level. Turning it off would split by file and wreck that.
- **Port 3001, not 3004.** `core/config/config-dev.example.yaml` lists only
  `http://localhost:3001` under `server.cors.alloworigins`. The browser calls
  core directly, so any other origin silently fails every GraphQL POST with no
  error in either log. The local `.config.yaml` many of us run also allows 3004
  — CI does not.
- Core's runtime config is **not** committed in that repo; the workflow copies
  `config/config-dev.example.yaml` to `config/.config.yaml`.

Local commits never run E2E: the pre-commit hook type-checks `apps/console`
(whose `tsconfig.json` excludes `e2e`) and runs `bun test apps/console/src
packages`, which is path-scoped so Playwright `.spec.ts` files are never
collected. E2E type errors are caught by `console-checks` in CI, or locally on
demand with `task e2e:typecheck`.

## Test users

Each test run creates a fresh set of users via the backend register-and-verify
endpoints (relies on `server.dev: true` returning the verify token). Emails
are suffixed with a `runId` so reruns don't collide:

| Role     | Email                                 | Used by                               |
| -------- | ------------------------------------- | ------------------------------------- |
| Owner    | `e2e-owner-${runId}@openlane.test`    | Most specs (storage state)            |
| Admin    | `e2e-admin-${runId}@openlane.test`    | Permission specs                      |
| Member   | `e2e-member-${runId}@openlane.test`   | Permission specs                      |
| ReadOnly | `e2e-readonly-${runId}@openlane.test` | Permission gates                      |
| Pending  | `e2e-pending-${runId}@openlane.test`  | Invite-accept spec (no storage state) |

Password for everyone: `mattisthebest1234` (matches the backend default).

## Auth strategy

Two-tier:

1. **Seeded profiles** — `e2e/global-setup.ts` registers + verifies + logs in
   each role once per `playwright test` invocation, saving cookies to
   `e2e/.auth/<role>.json`. Most specs use `test.use({ authProfile })` to
   skip the login UI; the worker-scoped `sessionFor` fixture then logs that
   profile in once per worker so no two workers share a server session.
2. **Login spec** — `tests/auth.spec.ts` exercises the real login UI without
   storage state.

See `fixtures/auth.ts` and `global-setup.ts` for the implementation.

## Conventions

- **One spec file per product area.** For example
  `tests/programs.spec.ts`.
- **Page-object models** for any page touched by 3+ specs. Otherwise inline
  selectors are fine.
- **Selectors:** prefer `getByRole`, `getByLabel`, `getByTestId`. Avoid CSS
  selectors. Add `data-testid` to the app where roles/labels aren't enough —
  don't bend tests around brittle DOM.
- **Backend filtering only.** This codebase always uses GraphQL `where` clauses
  — never assert on client-side filtered data.
- **No flaky waits.** Use `expect(locator).toBeVisible()` polling, never
  `waitForTimeout`.
- **One assertion per concept.** Each `expect` checks one user-visible fact.
- **Test independence.** Every test must clean up its own state (or run against
  data scoped to a fresh test org).

## Priority

In short: auth → onboarding → policies/controls/programs CRUD → tasks → the rest.
