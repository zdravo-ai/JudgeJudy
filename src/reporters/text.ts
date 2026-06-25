import type { ReporterDefinition, JudgeReport } from '../types.js'
import chalk from 'chalk'

export const textReporter: ReporterDefinition = {
  name: 'text',
  description: 'Human-readable terminal output with colors',
  fileExtension: '.txt',
  render: (report: JudgeReport) => {
    const lines: string[] = []

    lines.push('')
    lines.push(chalk.bold('══════════════════════════════════════════════════'))
    lines.push(chalk.bold('  JUDGE JUDY — PRODUCTION READINESS REPORT'))
    lines.push(chalk.bold('══════════════════════════════════════════════════'))
    lines.push(`  Project: ${chalk.cyan(report.projectName)}`)
    lines.push(`  Started: ${report.timestamp}`)
    lines.push(`  Duration: ${report.durationMs}ms`)
    lines.push('')

    // Group results by category
    const byCategory = new Map<string, typeof report.results>()
    for (const result of report.results) {
      const group = byCategory.get(result.category) || []
      group.push(result)
      byCategory.set(result.category, group)
    }

    for (const [category, results] of byCategory) {
      lines.push(chalk.bold(`📦 ${category}`))
      lines.push(chalk.dim('─'.repeat(60)))

      for (const r of results) {
        const icon = r.status === 'PASS' ? chalk.green('✅') :
          r.status === 'FAIL' ? chalk.red('❌') :
          r.status === 'WARN' ? chalk.yellow('⚠️') : chalk.dim('⏭️')
        const statusTag = r.status === 'PASS' ? chalk.green('PASS') :
          r.status === 'FAIL' ? chalk.red('FAIL') :
          r.status === 'WARN' ? chalk.yellow('WARN') : chalk.dim('SKIP')

        lines.push(`  ${icon} ${chalk.bold(r.name)}`)
        lines.push(`     ${statusTag} ${r.message}`)
        if (r.remediation) {
          lines.push(`     ${chalk.dim('Fix:')} ${chalk.yellow(r.remediation)}`)
        }
      }
      lines.push('')
    }

    // Summary
    lines.push(chalk.bold('══════════════════════════════════════════════════'))
    lines.push(chalk.bold('  SUMMARY'))
    lines.push(chalk.bold('══════════════════════════════════════════════════'))
    lines.push(`  Score:     ${colorScore(report.summary.score)}%`)
    lines.push(`  Total:     ${report.summary.total}`)
    lines.push(`  ${chalk.green('Passed')}:    ${report.summary.passed}`)
    lines.push(`  ${chalk.red('Failed')}:    ${report.summary.failed}`)
    lines.push(`  ${chalk.yellow('Warnings')}:  ${report.summary.warnings}`)
    lines.push(`  ${chalk.dim('Skipped')}:   ${report.summary.skipped}`)

    lines.push('')
    lines.push(chalk.bold(`  Verdict: ${colorVerdict(report.verdict)}`))
    lines.push('')

    if (report.blockedBy.length > 0) {
      lines.push(chalk.red('  Blocked by:'))
      for (const b of report.blockedBy) {
        lines.push(chalk.red(`    ❌ ${b}`))
      }
      lines.push('')
    }

    lines.push(chalk.bold('══════════════════════════════════════════════════'))
    lines.push('')

    return lines.join('\n')
  },
}

function colorScore(score: number): string {
  if (score >= 90) return chalk.green(String(score))
  if (score >= 70) return chalk.yellow(String(score))
  return chalk.red(String(score))
}

function colorVerdict(verdict: string): string {
  switch (verdict) {
    case 'PRODUCTION_READY': return chalk.green.bold(verdict)
    case 'NEEDS_WORK': return chalk.yellow.bold(verdict)
    case 'BLOCKED': return chalk.red.bold(verdict)
    default: return verdict
  }
}
