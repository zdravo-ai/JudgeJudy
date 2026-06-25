import type { ReporterDefinition, JudgeReport } from '../types.js'

export const jsonReporter: ReporterDefinition = {
  name: 'json',
  description: 'Machine-readable JSON output',
  fileExtension: '.json',
  render: (report: JudgeReport) => {
    return JSON.stringify({
      projectName: report.projectName,
      version: report.version,
      timestamp: report.timestamp,
      durationMs: report.durationMs,
      summary: report.summary,
      verdict: report.verdict,
      blockedBy: report.blockedBy,
      results: report.results.map(r => ({
        category: r.category,
        name: r.name,
        status: r.status,
        message: r.message,
        remediation: r.remediation,
        docsUrl: r.docsUrl,
        durationMs: r.durationMs,
      })),
    }, null, 2)
  },
}
