# Console e2e tests

Runs the console Playwright suite against a core stack the build starts
itself. The stack is core's own compose files, this directory only adds the console layer.

| File                         |                                                                                                                                                                                                                   |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pipeline.yaml`              | the pipeline: checkout of core + this repo, unit tests, console build, sharded e2e, HTML report, test summary, Slack                                                                                              |
| `docker-compose.yml`         | the console layer over core's compose files: the `e2e` runner, no host ports, riverboat and the api adjusted for CI                                                                                               |
| `docker-compose.billing.yml` | the `billing e2e` step only: puts core and the console on the Stripe sandbox and runs `billing-stripe-sandbox.spec.ts` and `billing-stripe-lifecycle.spec.ts` alone through `playwright.stripe-sandbox.config.ts` |
| `run-shard.sh`               | runs inside `e2e`: unpacks the shared console build, serves it, runs one Playwright shard                                                                                                                         |
| `../plugins/core-dev-config` | vendored plugin: checks core out at its newest release tag, copies core's dev configs into place (`config/.config.yaml`, riverboat's `.config.yaml`) as core's `ensure-config` tasks do                           |
| `summarize.py`               | the `test summary` step: reads the JUnit artifacts and writes the unit and e2e annotations                                                                                                                        |
| `console.env`                | console settings for the run; third-party features (AI, chat, analytics, billing) off                                                                                                                             |

## How a run works

1. **`unit tests`** runs the repo's unit tests (`bun test apps/console/src packages`, the
   root `test` script) in `oven/bun`, with JUnit output. The e2e shards depend on it, so a
   unit failure stops the build before any stack is started.
2. **`console build`** runs alongside the unit tests: one production build of the console
   (`bun run build` with `console.env`), uploaded as `console-next.tgz` (`.next` without its
   cache). Every shard downloads it and serves it, instead of building its own.
3. **`console e2e`** runs as `parallelism` jobs. In each one:
   - `custom-checkout` shallow-clones the tip of core's `main` into the job's directory and this
     repo into `console/`;
   - `core-dev-config` (vendored here) checks core out at `E2E_CORE_REF` (its newest release
     tag), then copies core's dev configs into place, as core's `ensure-config-api` /
     `ensure-config-river` tasks do;
   - `docker-compose` runs `e2e` with core's `docker-compose-redis`, `-fga` (which includes
     `-pg`), `-riverboat` and `-published` files plus `docker-compose.yml` from here, the
     same set `task core:published` uses. Compose starts what `e2e` depends on (api,
     riverboat, postgres, openfga, redis) and tears it all down afterwards.

   `e2e` shares the API container's network, so `localhost:17608` is core and
   `localhost:3001` is the console, as on a laptop. Playwright's `--shard` splits the suite
   across the jobs; each writes a blob report and JUnit results as artifacts.

   A retry of a `console e2e` job (automatic or by hand) reruns only the tests its previous
   attempt failed or never reached. `apps/console/e2e/failed-tests-reporter.ts` writes that list
   as an artifact, `../plugins/previous-failures` downloads it, and `run-shard.sh` passes it to
   `--last-failed`. A spec file with serial tests reruns whole. With no list, the whole shard runs.

4. **`billing e2e`** runs `billing-stripe-sandbox.spec.ts` and `billing-stripe-lifecycle.spec.ts` once, against the Stripe sandbox,
   in its own stack: the same plugins as `console e2e`, plus `docker-compose.billing.yml`.
   That file sets `CORE_SUBSCRIPTION_ENABLED`, `CORE_SUBSCRIPTION_PRIVATESTRIPEKEY` and
   `CORE_ENTCONFIG_MODULES_USESANDBOX=true` / `_DEVMODE=false` on the api, and
   `STRIPE_SECRET_KEY` / `E2E_STRIPE_SECRET_KEY` on the runner, all from the one Buildkite
   secret `E2E_STRIPE_SECRET_KEY`. It is a separate step because core creates a Stripe customer
   for every org it creates, so the shards above must never see the key: there the specs skip
   itself. It runs through `apps/console/playwright.stripe-sandbox.config.ts`, which has no
   global setup: each spec registers its own user and org, and the shared seed would leave two
   Stripe customers per run that nothing deletes. The step does not run for pull requests from forks, and fails at compose time if the
   secret is missing. Its blob report and JUnit file are named `billing`, so they merge
   into the same HTML report and summary, and the E2E summary goes red when the step fails
   even if it wrote no results.

5. **`HTML report`** merges the shards' blob reports into one Playwright report
   (`playwright-report/index.html` in the build artifacts, with traces for failures).
   It includes every attempt, so a test that passed on a job retry is listed once per attempt.
   The summary counts only its last result.
6. **`test summary`** (`summarize.py`) adds one annotation per suite to every build: the
   title, then passed / failed / skipped counts, a link to the HTML report (e2e),
   and the failed test names in a collapsed list.
7. **Slack**: the pipeline's `notify` posts when a scheduled (nightly) build fails.
   Passing nightlies, and builds started by hand or by a push, don't notify.

Console server logs from each job are in `console/e2e-logs/` in that job's artifacts.

## Settings

| Setting                 | Where                                 | Default          |                                                                                                                                                   |
| ----------------------- | ------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `E2E_CORE_REF`          | build env                             | newest `vX.Y.Z`  | core tag the compose files, dev configs and api image (`ghcr.io/theopenlane/core:<tag>`) come from; fails if that tag's image isn't published yet |
| `RIVERBOAT_TAG`         | `pipeline.yaml` env                   | `amd64-latest`   | core's riverboat file defaults to `arm64-latest`                                                                                                  |
| bun image               | `pipeline.yaml`                       | `oven/bun:1.4.4` | keep in step with `packageManager` in `package.json`                                                                                              |
| `E2E_STRIPE_SECRET_KEY` | Buildkite secret                      | none             | Stripe **sandbox** test-mode key for the `billing e2e` step; never a live key                                                                     |
| `parallelism`           | `pipeline.yaml`                       | `6`              | number of shards                                                                                                                                  |
| `E2E_WORKERS`           | `pipeline.yaml` env                   | `4`              | Playwright workers per shard                                                                                                                      |
| Playwright image        | `docker-compose.yml`, `pipeline.yaml` | `v1.65.2-noble`  | must match `@playwright/test` in `bun.lock`                                                                                                       |
