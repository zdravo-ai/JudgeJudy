import type { ReporterDefinition, JudgeReport } from '../types.js'

export const githubActionsReporter: ReporterDefinition = {
  name: 'github-actions',
  description: 'GitHub Actions annotations for PR comments',
  fileExtension: '.txt',
  render: (report: JudgeReport) => {
    const lines: string[] = []

    // Set step output for the score
    lines.push(`::set-output name=score::${report.summary.score}`)
    lines.push(`::set-output name=verdict::${report.verdict}`)
    lines.push(`::set-output name=passed::${report.summary.passed}`)
    lines.push(`::set-output name=failed::${report.summary.failed}`)

    // Create annotations for failures
    for (const result of report.results) {
      if (result.status === 'FAIL') {
        lines.push(`::error title=${result.name} (${result.category})::${result.message}${result.remediation ? ` — Fix: ${result.remediation}` : ''}`)
      } else if (result.status === 'WARN') {
        lines.push(`::warning title=${result.name} (${result.category})::${result.message}${result.remediation ? ` — Fix: ${result.remediation}` : ''}`)
      }
    }

    // Summary notice
    if (report.verdict === 'BLOCKED') {
      lines.push(`::error title=Judge Judy::${report.summary.failed} failure(s) — score ${report.summary.score}% — ${report.verdict}`)
    } else if (report.verdict === 'NEEDS_WORK') {
      lines.push(`::warning title=Judge Judy::${report.summary.warnings} warning(s) — score ${report.summary.score}% — ${report.verdict}`)
    } else {
      lines.push(`::notice title=Judge Judy::All checks passed — score ${report.summary.score}% — ${report.verdict}`)
    }

    return lines.join('\n')
  },
}
