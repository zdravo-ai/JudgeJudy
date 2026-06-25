import type { ReporterDefinition, JudgeReport } from '../types.js'

export const htmlReporter: ReporterDefinition = {
  name: 'html',
  description: 'Interactive HTML dashboard',
  fileExtension: '.html',
  render: (report: JudgeReport) => {
    const byCategory = new Map<string, typeof report.results>()
    for (const result of report.results) {
      const group = byCategory.get(result.category) || []
      group.push(result)
      byCategory.set(result.category, group)
    }

    const categoryRows = Array.from(byCategory.entries()).map(([category, results]) => {
      const rows = results.map(r => {
        const statusColor = r.status === 'PASS' ? '#22c55e' : r.status === 'FAIL' ? '#ef4444' : r.status === 'WARN' ? '#f59e0b' : '#6b7280'
        const icon = r.status === 'PASS' ? '&#10003;' : r.status === 'FAIL' ? '&#10007;' : r.status === 'WARN' ? '&#9888;' : '&#9654;'
        return `
          <tr>
            <td style="padding: 8px 12px; border-bottom: 1px solid #e5e7eb;">
              <span style="color: ${statusColor}; font-weight: bold;">${icon} ${r.name}</span>
            </td>
            <td style="padding: 8px 12px; border-bottom: 1px solid #e5e7eb;">
              <span style="
                display: inline-block;
                padding: 2px 8px;
                border-radius: 4px;
                font-size: 12px;
                font-weight: bold;
                background: ${statusColor}20;
                color: ${statusColor};
              ">${r.status}</span>
            </td>
            <td style="padding: 8px 12px; border-bottom: 1px solid #e5e7eb; color: #4b5563; font-size: 14px;">${escapeHtml(r.message)}</td>
            <td style="padding: 8px 12px; border-bottom: 1px solid #e5e7eb; color: #9ca3af; font-size: 12px;">${r.durationMs}ms</td>
          </tr>
          ${r.remediation ? `<tr style="background: #fffbeb;">
            <td colspan="4" style="padding: 4px 12px 8px; color: #92400e; font-size: 13px;">
              <strong>Fix:</strong> ${escapeHtml(r.remediation)}
            </td>
          </tr>` : ''}
        `
      }).join('\n')

      return `
        <div style="margin-bottom: 32px;">
          <h2 style="font-size: 18px; font-weight: 700; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 2px solid #e5e7eb;">${escapeHtml(category)}</h2>
          <table style="width: 100%; border-collapse: collapse;">
            <thead>
              <tr style="background: #f9fafb; text-align: left;">
                <th style="padding: 8px 12px; font-size: 12px; text-transform: uppercase; color: #6b7280;">Check</th>
                <th style="padding: 8px 12px; font-size: 12px; text-transform: uppercase; color: #6b7280;">Status</th>
                <th style="padding: 8px 12px; font-size: 12px; text-transform: uppercase; color: #6b7280;">Message</th>
                <th style="padding: 8px 12px; font-size: 12px; text-transform: uppercase; color: #6b7280;">Time</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      `
    }).join('\n')

    const scoreColor = report.summary.score >= 90 ? '#22c55e' : report.summary.score >= 70 ? '#f59e0b' : '#ef4444'
    const verdictColor = report.verdict === 'PRODUCTION_READY' ? '#22c55e' : report.verdict === 'NEEDS_WORK' ? '#f59e0b' : '#ef4444'

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Judge Judy — ${escapeHtml(report.projectName)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 32px; background: #f3f4f6; color: #111827; }
    .container { max-width: 960px; margin: 0 auto; }
    .header { background: white; border-radius: 12px; padding: 24px 32px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); margin-bottom: 24px; }
    .header h1 { margin: 0 0 4px; font-size: 24px; }
    .header .meta { color: #6b7280; font-size: 14px; }
    .verdict { display: inline-block; padding: 6px 16px; border-radius: 8px; font-weight: 700; font-size: 16px; margin-top: 12px; }
    .score-ring { width: 120px; height: 120px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 32px; font-weight: 800; margin: 0 auto 16px; }
    .metrics { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px; }
    .metric { background: white; border-radius: 8px; padding: 16px; text-align: center; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
    .metric .value { font-size: 28px; font-weight: 800; }
    .metric .label { font-size: 12px; color: #6b7280; text-transform: uppercase; margin-top: 4px; }
    .checks { background: white; border-radius: 12px; padding: 24px 32px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>⚖️ Judge Judy</h1>
      <p class="meta">${escapeHtml(report.projectName)} &middot; ${report.timestamp} &middot; ${report.durationMs}ms</p>
      <div class="verdict" style="background: ${verdictColor}20; color: ${verdictColor};">${report.verdict}</div>
    </div>

    <div class="score-ring" style="background: conic-gradient(${scoreColor} ${report.summary.score}%, #e5e7eb 0);">
      <span style="background: white; width: 90px; height: 90px; border-radius: 50%; display: flex; align-items: center; justify-content: center;">${report.summary.score}%</span>
    </div>

    <div class="metrics">
      <div class="metric"><div class="value" style="color: #22c55e;">${report.summary.passed}</div><div class="label">Passed</div></div>
      <div class="metric"><div class="value" style="color: #ef4444;">${report.summary.failed}</div><div class="label">Failed</div></div>
      <div class="metric"><div class="value" style="color: #f59e0b;">${report.summary.warnings}</div><div class="label">Warnings</div></div>
      <div class="metric"><div class="value" style="color: #6b7280;">${report.summary.skipped}</div><div class="label">Skipped</div></div>
    </div>

    ${report.blockedBy.length > 0 ? `
    <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 12px 16px; margin-bottom: 24px;">
      <strong style="color: #991b1b;">Blocked by ${report.blockedBy.length} issue(s):</strong>
      <ul style="margin: 8px 0 0; color: #991b1b;">
        ${report.blockedBy.map(b => `<li>${escapeHtml(b)}</li>`).join('')}
      </ul>
    </div>` : ''}

    <div class="checks">
      ${categoryRows}
    </div>
  </div>
</body>
</html>`
  },
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
