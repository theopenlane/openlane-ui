#!/usr/bin/env python3
"""Unit and e2e summary annotations: title, counts, report link, failures collapsed."""
import glob, os, re, subprocess, sys, tempfile
import xml.etree.ElementTree as ET


def agent(*args, check=True):
    result = subprocess.run(["buildkite-agent", *args], capture_output=True, text=True)
    if check and result.returncode != 0:
        sys.exit(f"buildkite-agent {args[0]} {args[1]} failed ({result.returncode}): {result.stderr.strip()}")
    return result


def step_outcome(key):
    result = agent("step", "get", "outcome", "--step", key, check=False)
    return result.stdout.strip() if result.returncode == 0 else None


# a retry only reruns what failed, so each test counts with its result from the last attempt that ran it
def latest_results(files):
    attempts = [(int(m[2]), m[1], f) for f in files if (m := re.search(r"junit-(.+)-(\d+)\.xml$", f))]
    results = {}
    for _, report, f in sorted(attempts):
        for c in ET.parse(f).getroot().iter("testcase"):
            results[report, c.get("classname"), c.get("name")] = c
    return list(results.values()), len({report for _, report, _ in attempts})


def summarize(title, context, pattern, steps, optional_steps=(), extra="", retried=False):
    with tempfile.TemporaryDirectory() as tmp:
        agent("artifact", "download", pattern, tmp, *(["--include-retried-jobs"] if retried else []), check=False)
        files = glob.glob(f"{tmp}/{pattern}")
        if retried:
            cases, result_count = latest_results(files)
        else:
            cases, result_count = [c for f in files for c in ET.parse(f).getroot().iter("testcase")], len(files)
    failed = [c for c in cases if c.find("failure") is not None or c.find("error") is not None]
    skipped = sum(c.find("skipped") is not None for c in cases)
    outcomes = {key: step_outcome(key) or "unknown" for key in steps}
    outcomes.update({key: outcome for key in optional_steps if (outcome := step_outcome(key)) not in (None, "", "neutral")})
    body = [f"### {title}", f"**{len(cases) - len(failed) - skipped}** passed · **{len(failed)}** failed · {skipped} skipped · {len(cases)} total · {result_count} result file(s)", extra]
    for key, outcome in outcomes.items():
        if outcome != "passed":
            body.append(f":warning: The `{key}` step finished **{outcome}**; if fewer result files arrived than jobs ran, a job died before writing results and its tests are missing from these counts.")
    if failed:
        body += ["<details><summary>Failed tests</summary>\n", *[f"- `{c.get('name')}` in `{c.get('classname')}`" for c in failed], "</details>"]
    style = "success" if cases and not failed and all(outcome == "passed" for outcome in outcomes.values()) else "error"
    agent("annotate", "\n\n".join(filter(None, body)), "--context", context, "--style", style)


job_artifact = agent("artifact", "search", "playwright-report/index.html", "--format", "%j %i", check=False).stdout.split()
link = "/".join(["https://buildkite.com/organizations", os.environ["BUILDKITE_ORGANIZATION_SLUG"], "pipelines",
                 os.environ["BUILDKITE_PIPELINE_SLUG"], "builds", os.environ["BUILDKITE_BUILD_NUMBER"],
                 "jobs", *job_artifact[:1], "artifacts", *job_artifact[1:2]])

summarize("Unit tests", "unit", "test-results/junit-unit.xml", ["unit"])
summarize("E2E tests", "e2e", "console/apps/console/e2e/results/junit-*.xml", ["e2e"], optional_steps=["billing", "billing-files-changed"], retried=True,
          extra=f":bar_chart: [HTML report]({link}) (traces and videos for failures)" if job_artifact else "No HTML report for this build.")
