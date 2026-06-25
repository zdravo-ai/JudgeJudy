import { describe, it, expect } from 'vitest'
import { JudgeEngine } from '../src/engine.js'
import { builtinChecks } from '../src/checks/index.js'
import type { JudgeConfig } from '../src/types.js'

const testConfig: JudgeConfig = {
  projectName: 'test-project',
  rootDir: process.cwd(),
  threshold: { minScore: 0, maxFailures: 100, maxWarnings: 100 },
}

describe('Judge Judy Engine', () => {
  it('should run all checks without crashing', async () => {
    const engine = new JudgeEngine(testConfig)
    const report = await engine.run()
    expect(report).toBeDefined()
    expect(report.summary.total).toBeGreaterThan(0)
    expect(report.verdict).toBeDefined()
  })

  it('should return results for all built-in checks', async () => {
    const engine = new JudgeEngine(testConfig)
    const report = await engine.run()
    expect(report.results.length).toBe(builtinChecks.length)
  })

  it('should filter by category', async () => {
    const config = { ...testConfig, categories: ['Security'] }
    const engine = new JudgeEngine(config)
    const report = await engine.run()
    report.results.forEach(r => expect(r.category).toBe('Security'))
  })

  it('should include custom checks', async () => {
    const customCheck = {
      name: 'custom-test',
      category: 'Custom',
      description: 'Test check',
      severity: 'high' as const,
      run: () => ({
        category: 'Custom',
        name: 'custom-test',
        status: 'PASS' as const,
        message: 'Custom check passed',
        durationMs: 0,
      }),
    }
    const engine = new JudgeEngine(testConfig, [customCheck])
    const report = await engine.run()
    const found = report.results.find(r => r.name === 'custom-test')
    expect(found).toBeDefined()
    expect(found!.status).toBe('PASS')
  })

  it('should fail on throwing checks', async () => {
    const throwingCheck = {
      name: 'throwing-check',
      category: 'Custom',
      description: 'Throws error',
      severity: 'medium' as const,
      run: () => { throw new Error('Boom!') },
    }
    const engine = new JudgeEngine(testConfig, [throwingCheck])
    const report = await engine.run()
    const found = report.results.find(r => r.name === 'throwing-check')
    expect(found).toBeDefined()
    expect(found!.status).toBe('FAIL')
  })

  it('should skip checks with unmet conditions', async () => {
    const conditionalCheck = {
      name: 'conditional-check',
      category: 'Custom',
      description: 'Only runs on condition',
      severity: 'low' as const,
      if: () => false,
      run: () => ({
        category: 'Custom',
        name: 'conditional-check',
        status: 'PASS' as const,
        message: 'Should not run',
        durationMs: 0,
      }),
    }
    const engine = new JudgeEngine(testConfig, [conditionalCheck])
    const report = await engine.run()
    const found = report.results.find(r => r.name === 'conditional-check')
    expect(found).toBeDefined()
    expect(found!.status).toBe('SKIP')
  })

  it('should calculate correct summary stats', async () => {
    const engine = new JudgeEngine(testConfig)
    const report = await engine.run()
    expect(report.summary.total).toBe(report.results.length)
    expect(report.summary.passed + report.summary.failed + report.summary.warnings + report.summary.skipped)
      .toBe(report.summary.total)
    expect(report.summary.score).toBeGreaterThanOrEqual(0)
    expect(report.summary.score).toBeLessThanOrEqual(100)
  })

  it('should produce a valid report structure', async () => {
    const engine = new JudgeEngine(testConfig)
    const report = await engine.run()
    expect(report.projectName).toBe('test-project')
    expect(report.timestamp).toBeDefined()
    expect(report.durationMs).toBeGreaterThan(0)
    expect(report.config).toBeDefined()
    expect(report.verdict).toMatch(/PRODUCTION_READY|NEEDS_WORK|BLOCKED/)
    expect(report.blockedBy).toBeInstanceOf(Array)
    expect(report.failures).toBeInstanceOf(Array)
  })
})

describe('Built-in Checks Registry', () => {
  it('should have all required categories', () => {
    const categories = new Set(builtinChecks.map(c => c.category))
    expect(categories.has('Infrastructure')).toBe(true)
    expect(categories.has('Security')).toBe(true)
    expect(categories.has('Governance')).toBe(true)
    expect(categories.has('Compliance')).toBe(true)
    expect(categories.has('Dependencies')).toBe(true)
    expect(categories.has('Documentation')).toBe(true)
    expect(categories.has('Performance')).toBe(true)
  })

  it('every check should have required fields', () => {
    for (const check of builtinChecks) {
      expect(check.name).toBeTruthy()
      expect(check.category).toBeTruthy()
      expect(check.description).toBeTruthy()
      expect(check.severity).toMatch(/critical|high|medium|low/)
      expect(typeof check.run).toBe('function')
    }
  })

  it('should have at least 50 built-in checks', () => {
    expect(builtinChecks.length).toBeGreaterThanOrEqual(50)
  })
})

describe('Reporters', () => {
  it('text reporter should produce output', async () => {
    const engine = new JudgeEngine(testConfig)
    const report = await engine.run()
    const { textReporter } = await import('../src/reporters/text.js')
    const output = textReporter.render(report)
    expect(output.length).toBeGreaterThan(100)
    expect(output).toContain('JUDGE JUDY')
    expect(output).toContain(report.verdict)
  })

  it('json reporter should produce valid JSON', async () => {
    const engine = new JudgeEngine(testConfig)
    const report = await engine.run()
    const { jsonReporter } = await import('../src/reporters/json.js')
    const output = jsonReporter.render(report)
    const parsed = JSON.parse(output)
    expect(parsed.verdict).toBe(report.verdict)
    expect(parsed.summary.score).toBe(report.summary.score)
  })

  it('html reporter should produce valid HTML', async () => {
    const engine = new JudgeEngine(testConfig)
    const report = await engine.run()
    const { htmlReporter } = await import('../src/reporters/html.js')
    const output = htmlReporter.render(report)
    expect(output).toContain('<!DOCTYPE html>')
    expect(output).toContain('Judge Judy')
    expect(output).toContain(report.verdict)
  })

  it('markdown reporter should produce output', async () => {
    const engine = new JudgeEngine(testConfig)
    const report = await engine.run()
    const { markdownReporter } = await import('../src/reporters/markdown.js')
    const output = markdownReporter.render(report)
    expect(output).toContain('# ')
    expect(output).toContain('Judge Judy')
    expect(output).toContain(report.verdict)
  })
})
