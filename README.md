# ⚖️ Judge Judy

[![CI](https://img.shields.io/github/actions/workflow/status/judge-judy/ci.yml?branch=main&label=CI)](https://github.com/judge-judy/actions)
[![Version](https://img.shields.io/npm/v/judge-judy)](https://www.npmjs.com/package/judge-judy)
[![License](https://img.shields.io/npm/l/judge-judy)](LICENSE)
[![Coverage](https://img.shields.io/codecov/c/github/judge-judy)](https://codecov.io/gh/judge-judy)


**Production Readiness Validation Engine**

Judge Judy runs a comprehensive suite of checks against your project and tells you exactly what needs to be fixed before you ship to production.

## Features

- **55+ built-in checks** across Infrastructure, Security, Governance, Compliance, Dependencies, Documentation, and Performance
- **Zero config mode** — works out of the box with sensible defaults
- **Multiple report formats** — terminal, JSON, HTML dashboard, Markdown, GitHub Actions annotations
- **Loop mode** — keeps checking until your project passes (great for CI/CD pipelines)
- **Extensible plugin system** — write custom checks in TypeScript/JavaScript
- **CI/CD native** — exits with codes 0 (pass), 1 (fail), 2 (error) for pipeline integration
- **Framework agnostic** — works with any project (Node.js, Python, Rust, Go, etc.)

## Quick Start

```bash
# Run from your project directory
npx judge-judy

# Or install globally
npm install -g judge-judy
judge-judy

# Run with HTML report
judge-judy --format html --open

# Watch mode: keep checking until everything passes
judge-judy --loop --until-pass
```

## Usage

```bash
judge-judy [directory] [options]

Arguments:
  directory                  Project root directory (default: ".")

Options:
  -u, --base-url <url>       Base URL for HTTP endpoint checks
  -c, --config <path>        Path to custom config file
  -f, --format <formats...>  Output formats (text, json, html, markdown, github-actions)
  -o, --output-dir <dir>     Output directory for reports (default: "./judy-reports")
  -C, --categories <items>   Only run specific categories
  -L, --loop                 Run in loop mode
  -d, --delay <ms>           Loop delay in ms (default: 30000)
  -U, --until-pass           Loop until all checks pass
  -t, --threshold <score>    Minimum passing score 0-100 (default: 80)
  --max-failures <n>         Maximum allowed failures (default: 0)
  --json                     JSON output shortcut
  --open                     Open HTML report in browser
  -V, --version              Show version
  -h, --help                 Show help
```

## Configuration

Create `judy.config.json` in your project root:

```json
{
  "baseUrl": "https://staging.example.com",
  "reporter": {
    "format": ["text", "html", "github-actions"],
    "outputDir": "./judy-reports"
  },
  "threshold": {
    "minScore": 90,
    "maxFailures": 0,
    "maxWarnings": 3
  },
  "categories": ["Infrastructure", "Security", "Compliance"]
}
```

## Check Categories

| Category | Checks | What it validates |
|---|---|---|
| 📦 Infrastructure | 10 | Health endpoint, package.json, CI config, Docker, README, LICENSE |
| 🔒 Security | 8 | .env protection, secrets scanning, CORS, rate limiting, pre-commit hooks |
| 🛡️ Governance | 8 | CODEOWNERS, contributing guide, CHANGELOG, semver, issue/PR templates |
| ⚖️ Compliance | 7 | License declaration, GDPR deletion, audit logging, consent mechanism |
| 📦 Dependencies | 7 | Lockfile, vulnerable packages, deprecated deps, bundle size |
| 📚 Documentation | 7 | README completeness, API docs, architecture docs, deployment guide |
| ⚡ Performance | 6 | Bundle size, caching, compression, lazy loading, HTTP/2 |

## Writing Custom Checks

Create a plugin file:

```typescript
// checks/my-custom-check.ts
import { CheckDefinition, CheckContext } from 'judge-judy'

export const myCheck: CheckDefinition = {
  name: 'my-custom-check',
  category: 'Custom',
  description: 'Validates something important',
  severity: 'high',
  run: async (ctx: CheckContext) => {
    // Your validation logic
    return {
      category: 'Custom',
      name: 'my-custom-check',
      status: 'PASS',
      message: 'Everything looks good',
      durationMs: 0,
    }
  },
}
```

Then reference it in your config:

```json
{
  "plugins": ["./checks/my-custom-check.ts"]
}
```

## GitHub Actions Integration

```yaml
name: Production Readiness
on: [deployment]

jobs:
  judge:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Run Judge Judy
        uses: judge-judy/action@v1
        with:
          base-url: ${{ secrets.STAGING_URL }}
          format: github-actions
```

## Exit Codes

| Code | Meaning |
|------|---------|
| 0 | All checks passed — production ready |
| 1 | Checks failed — needs work before deploy |
| 2 | Judge Judy crashed — internal error |

## License

MIT — Free for open source and commercial use.
