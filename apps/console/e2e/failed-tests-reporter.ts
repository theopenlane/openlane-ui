import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { FullConfig, Reporter, Suite, TestCase } from '@playwright/test/reporter'

const SERIAL_MODE = /mode:\s*['"]serial['"]|describe\.serial/

const needsRerun = (test: TestCase): boolean => !test.ok() || test.results.length === 0 || (test.outcome() === 'skipped' && test.expectedStatus !== 'skipped')

// Writes the failed test ids in the format --last-failed-file reads
class FailedTestsReporter implements Reporter {
  private suite?: Suite

  onBegin(_config: FullConfig, suite: Suite): void {
    this.suite = suite
  }

  onEnd(): void {
    const outputFile = process.env.E2E_FAILED_TESTS_FILE
    if (!outputFile || !this.suite) return

    const tests = this.suite.allTests()
    const failed = new Set(tests.filter(needsRerun))
    // serial tests build on the ones before them, so their whole file reruns
    const serialFiles = new Set([...new Set([...failed].map((test) => test.location.file))].filter((file) => SERIAL_MODE.test(readFileSync(file, 'utf8'))))
    const failedTests = tests.filter((test) => failed.has(test) || serialFiles.has(test.location.file)).map((test) => test.id)

    mkdirSync(path.dirname(outputFile), { recursive: true })
    writeFileSync(outputFile, JSON.stringify({ status: failedTests.length ? 'failed' : 'passed', failedTests }, null, 2))
  }

  printsToStdio(): boolean {
    return false
  }
}

export default FailedTestsReporter
