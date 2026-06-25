import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import type { CheckDefinition, CheckContext } from '../types.js'
import { readJson } from '../utils.js'

export const documentationChecks: CheckDefinition[] = [
  {
    name: 'readme-has-installation',
    category: 'Documentation',
    description: 'README.md has installation instructions',
    severity: 'high',
    run: (ctx: CheckContext) => {
      const readmePath = resolve(ctx.projectRoot, 'README.md')
      if (!existsSync(readmePath)) return { category: 'Documentation', name: 'readme-has-installation', status: 'SKIP', message: 'No README.md', durationMs: 0 }
      const content = readFileSync(readmePath, 'utf-8').toLowerCase()
      const hasInstall = /\b(install|setup|getting\s*started|quick\s*start|usage)\b/i.test(content)
      return { category: 'Documentation', name: 'readme-has-installation', status: hasInstall ? 'PASS' : 'FAIL', message: hasInstall ? 'Installation section found' : 'No installation or usage section', durationMs: 0, remediation: 'Add installation instructions to README.md' }
    },
  },
  {
    name: 'readme-has-badges',
    category: 'Documentation',
    description: 'README.md has status badges',
    severity: 'low',
    run: (ctx: CheckContext) => {
      const readmePath = resolve(ctx.projectRoot, 'README.md')
      if (!existsSync(readmePath)) return { category: 'Documentation', name: 'readme-has-badges', status: 'SKIP', message: 'No README.md', durationMs: 0 }
      const content = readFileSync(readmePath, 'utf-8')
      const hasBadges = content.includes('https://img.shields.io') || content.includes('https://badge.')
      return { category: 'Documentation', name: 'readme-has-badges', status: hasBadges ? 'PASS' : 'WARN', message: hasBadges ? 'Badges found' : 'No badges detected', durationMs: 0, remediation: 'Add status badges (CI, coverage, version) to README.md' }
    },
  },
  {
    name: 'readme-has-api-docs',
    category: 'Documentation',
    description: 'README.md references API documentation',
    severity: 'medium',
    run: (ctx: CheckContext) => {
      const readmePath = resolve(ctx.projectRoot, 'README.md')
      if (!existsSync(readmePath)) return { category: 'Documentation', name: 'readme-has-api-docs', status: 'SKIP', message: 'No README.md', durationMs: 0 }
      const content = readFileSync(readmePath, 'utf-8').toLowerCase()
      const hasApiRef = /\b(api|docs?\.|documentation|reference|api\s*docs)\b/i.test(content)
      return { category: 'Documentation', name: 'readme-has-api-docs', status: hasApiRef ? 'PASS' : 'WARN', message: hasApiRef ? 'API docs referenced' : 'No API documentation reference', durationMs: 0, remediation: 'Add a link to API documentation in README.md' }
    },
  },
  {
    name: 'docs-directory',
    category: 'Documentation',
    description: 'docs/ directory with supplementary documentation',
    severity: 'low',
    run: (ctx: CheckContext) => {
      const docDir = resolve(ctx.projectRoot, 'docs')
      if (!existsSync(docDir)) return { category: 'Documentation', name: 'docs-directory', status: 'WARN', message: 'Not present', durationMs: 0, remediation: 'Create a docs/ directory with architecture, deployment, and API docs' }
      let fileCount = 0
      try { fileCount = readdirSync(docDir).filter((f: string) => f.endsWith('.md') || f.endsWith('.rst')).length } catch {}
      return { category: 'Documentation', name: 'docs-directory', status: fileCount > 0 ? 'PASS' : 'WARN', message: `Found with ${fileCount} doc files`, durationMs: 0 }
    },
  },
  {
    name: 'architecture-document',
    category: 'Documentation',
    description: 'Architecture decision records or design doc exists',
    severity: 'medium',
    run: (ctx: CheckContext) => {
      const patterns = [
        'docs/ARCHITECTURE.md', 'docs/architecture.md', 'ARCHITECTURE.md',
        'docs/adr/', 'docs/ADR/', 'docs/decisions/',
        'docs/DESIGN.md', 'docs/design.md',
      ]
      const found = patterns.some(p => existsSync(resolve(ctx.projectRoot, p)))
      return { category: 'Documentation', name: 'architecture-document', status: found ? 'PASS' : 'WARN', message: found ? 'Found' : 'Not present', durationMs: 0, remediation: 'Document your architecture decisions (ADRs) in docs/adr/' }
    },
  },
  {
    name: 'deployment-guide',
    category: 'Documentation',
    description: 'Deployment instructions exist',
    severity: 'high',
    run: (ctx: CheckContext) => {
      const patterns = [
        'docs/DEPLOYMENT.md', 'DEPLOYMENT.md', 'docs/deployment.md',
        'DOCKER.md', 'docs/DOCKER.md',
      ]
      const found = patterns.some(p => existsSync(resolve(ctx.projectRoot, p)))
      return { category: 'Documentation', name: 'deployment-guide', status: found ? 'PASS' : 'WARN', message: found ? 'Found' : 'Not present', durationMs: 0, remediation: 'Add deployment instructions in DEPLOYMENT.md' }
    },
  },
  {
    name: 'testing-documentation',
    category: 'Documentation',
    description: 'Testing strategy is documented',
    severity: 'medium',
    run: (ctx: CheckContext) => {
      const patterns = [
        'docs/TESTING.md', 'TESTING.md', 'docs/testing.md',
        'CONTRIBUTING.md',
      ]
      const found = patterns.some(p => existsSync(resolve(ctx.projectRoot, p)))
      return { category: 'Documentation', name: 'testing-documentation', status: found ? 'PASS' : 'WARN', message: found ? 'Found' : 'Not present', durationMs: 0, remediation: 'Document your testing strategy in TESTING.md' }
    },
  },
]
