import type { CheckDefinition, CheckContext, CheckResult, JudgeConfig, JudgeReport } from './types.js'
import { builtinChecks } from './checks/index.js'

export class JudgeEngine {
  private checks: CheckDefinition[] = []
  private context: CheckContext

  constructor(
    private config: JudgeConfig,
    private customChecks: CheckDefinition[] = [],
  ) {
    this.checks = [...builtinChecks, ...customChecks]
    this.context = this.buildContext()
  }

  private buildContext(): CheckContext {
    return {
      projectRoot: this.config.rootDir || process.cwd(),
      baseUrl: this.config.baseUrl,
      config: this.config as unknown as Record<string, unknown>,
      shared: new Map(),
      iteration: 0,
    }
  }

  addCheck(check: CheckDefinition): void {
    this.checks.push(check)
  }

  async run(): Promise<JudgeReport> {
    const startTime = Date.now()
    const results: CheckResult[] = []
    const categories = this.config.categories
    const overrides = this.config.overrides || {}

    let filteredChecks = this.checks

    // Filter by category if specified
    if (categories && categories.length > 0) {
      filteredChecks = filteredChecks.filter(c =>
        categories.includes(c.category)
      )
    }

    // Apply overrides
    filteredChecks = filteredChecks.filter(c => {
      const override = overrides[c.name]
      return override ? (override.enabled !== false) : true
    })

    // Run checks sequentially
    for (const check of filteredChecks) {
      this.context.iteration++

      // Check conditional
      if (check.if) {
        try {
          const shouldRun = await Promise.resolve(check.if(this.context))
          if (!shouldRun) {
            results.push({
              category: check.category,
              name: check.name,
              status: 'SKIP',
              message: 'Condition not met',
              durationMs: 0,
            })
            continue
          }
        } catch {
          results.push({
            category: check.category,
            name: check.name,
            status: 'SKIP',
            message: 'Condition check failed',
            durationMs: 0,
          })
          continue
        }
      }

      // Run the check
      const checkStart = Date.now()
      try {
        const result = await Promise.resolve(check.run(this.context))
        result.durationMs = Date.now() - checkStart

        // Apply severity from override (informational)
        const _override = overrides[check.name]
        void _override // severity is for display only

        results.push(result)
      } catch (err) {
        results.push({
          category: check.category,
          name: check.name,
          status: 'FAIL',
          message: `Check threw: ${err instanceof Error ? err.message : String(err)}`,
          durationMs: Date.now() - checkStart,
          remediation: 'Review the check implementation and fix the error',
        })
      }
    }

    // Compile summary
    const total = results.length
    const passed = results.filter(r => r.status === 'PASS').length
    const failed = results.filter(r => r.status === 'FAIL').length
    const warnings = results.filter(r => r.status === 'WARN').length
    const skipped = results.filter(r => r.status === 'SKIP').length
    const score = total > 0 ? Math.round((passed / total) * 100) : 0

    const threshold = this.config.threshold || { minScore: 80, maxFailures: 0, maxWarnings: 10 }
    const blockedBy = results.filter(r => r.status === 'FAIL').map(r => `[${r.category}] ${r.name}: ${r.message}`)

    let verdict: JudgeReport['verdict']
    if (failed > threshold.maxFailures!) {
      verdict = 'BLOCKED'
    } else if (warnings > threshold.maxWarnings! || score < threshold.minScore!) {
      verdict = 'NEEDS_WORK'
    } else {
      verdict = 'PRODUCTION_READY'
    }

    return {
      projectName: this.config.projectName || 'unknown',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      durationMs: Date.now() - startTime,
      config: this.config,
      results,
      summary: { total, passed, failed, warnings, skipped, score },
      verdict,
      blockedBy,
      failures: results.filter(r => r.status === 'FAIL'),
    }
  }
}
