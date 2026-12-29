#!/usr/bin/env bash
# Runs inside the e2e service (docker-compose.yml): one Playwright shard of the console
# suite. Buildkite's parallelism picks the shard; Playwright splits the tests.
set -euo pipefail

# the container runs as root; give the checkout back to the agent's user whatever happens
trap 'chown -R "$(stat -c %u:%g /workdir)" /workdir' EXIT

SHARD=$((${BUILDKITE_PARALLEL_JOB:-0} + 1))
TOTAL="${BUILDKITE_PARALLEL_JOB_COUNT:-1}"
REPORT_ID="${E2E_REPORT_ID:-${SHARD}}"
# retries keep the earlier attempts' results, so every attempt needs its own file names
ATTEMPT_ID="${REPORT_ID}-${BUILDKITE_RETRY_COUNT:-0}"

apt-get update -qq && apt-get install -y -qq curl lsof >/dev/null
npm install -g bun@1.4.4 >/dev/null

for _ in $(seq 1 90); do
  curl -sf --max-time 2 http://localhost:17608/livez >/dev/null && break
  sleep 2
done

bun install --frozen-lockfile

AUTH_SECRET="$(node -e "process.stdout.write(require('crypto').randomBytes(32).toString('base64'))")"
export AUTH_SECRET NEXTAUTH_SECRET="${AUTH_SECRET}"

# only the server log goes in the artifacts; TMPDIR also holds the workers' signed-in storage states
mkdir -p /workdir/e2e-logs
export E2E_SERVER_LOG="/workdir/e2e-logs/console-server-${ATTEMPT_ID}.log"

export PLAYWRIGHT_BLOB_OUTPUT_DIR=e2e/blob-report
export PLAYWRIGHT_BLOB_OUTPUT_NAME="report-${ATTEMPT_ID}.zip"
export PLAYWRIGHT_JUNIT_OUTPUT_NAME="e2e/results/junit-${ATTEMPT_ID}.xml"
export E2E_FAILED_TESTS_FILE="e2e/results/failed-tests-${ATTEMPT_ID}.json"

cd apps/console

# the console build step's worker build (.cloudflare/output), shared by every shard
if [[ -f /workdir/console-vinext.tgz ]]; then
  tar -xzf /workdir/console-vinext.tgz
  export E2E_SKIP_BUILD=1
fi

# balances shards by duration, update when the shard count or test mix changes
if [[ "${TOTAL}" == 6 ]]; then
  export PWTEST_SHARD_WEIGHTS=288:135:219:329:295:240
fi

# written by the previous-failures plugin on a retry, an empty list means the tests never ran
FAILED_TESTS=/workdir/e2e-retry/failed-tests.json
RERUN_ARGS=()
if [[ -f "${FAILED_TESTS}" ]] && node -e 'process.exit(JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).failedTests.length ? 0 : 1)' "${FAILED_TESTS}"; then
  echo "==> retry: running only the tests the previous attempt failed"
  RERUN_ARGS=(--last-failed --last-failed-file="${FAILED_TESTS}")
fi

bash e2e/run-prod-suite.sh --shard="${SHARD}/${TOTAL}" --reporter=blob,junit,./e2e/failed-tests-reporter.ts "${RERUN_ARGS[@]}" "$@"
