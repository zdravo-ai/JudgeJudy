import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { CheckDefinition, CheckContext } from '../types.js'
import { readJson } from '../utils.js'

export const governanceChecks: CheckDefinition[] = [
  {
    name: 'code-owners',
    category: 'Governance',
    description: 'CODEOWNERS file assigns review responsibilities',
    severity: 'medium',
    run: (ctx: CheckContext) => {
      const paths = [
        resolve(ctx.projectRoot, '.github/CODEOWNERS'),
        resolve(ctx.projectRoot, 'CODEOWNERS'),
        resolve(ctx.projectRoot, 'docs/CODEOWNERS'),
      ]
      const found = paths.find(p => existsSync(p))
      return { category: 'Governance', name: 'code-owners', status: found ? 'PASS' : 'WARN', message: found ? 'Found' : 'Not configured', durationMs: 0, remediation: 'Create a CODEOWNERS file to mandate code review' }
    },
  },
  {
    name: 'contributing-guide',
    category: 'Governance',
    description: 'CONTRIBUTING.md guides external contributors',
    severity: 'low',
    run: (ctx: CheckContext) => {
      const found = existsSync(resolve(ctx.projectRoot, 'CONTRIBUTING.md'))
      return { category: 'Governance', name: 'contributing-guide', status: found ? 'PASS' : 'WARN', message: found ? 'Found' : 'Missing', durationMs: 0, remediation: 'Add CONTRIBUTING.md to set contribution expectations' }
    },
  },
  {
    name: 'code-of-conduct',
    category: 'Governance',
    description: 'CODE_OF_CONDUCT.md establishes community standards',
    severity: 'low',
    run: (ctx: CheckContext) => {
      const found = existsSync(resolve(ctx.projectRoot, 'CODE_OF_CONDUCT.md'))
      return { category: 'Governance', name: 'code-of-conduct', status: found ? 'PASS' : 'WARN', message: found ? 'Found' : 'Missing', durationMs: 0, remediation: 'Add CODE_OF_CONDUCT.md for community standards' }
    },
  },
  {
    name: 'changelog-file',
    category: 'Governance',
    description: 'CHANGELOG.md tracks version history',
    severity: 'medium',
    run: (ctx: CheckContext) => {
      const found = existsSync(resolve(ctx.projectRoot, 'CHANGELOG.md')) || existsSync(resolve(ctx.projectRoot, 'CHANGELOG'))
      return { category: 'Governance', name: 'changelog-file', status: found ? 'PASS' : 'WARN', message: found ? 'Found' : 'Not present', durationMs: 0, remediation: 'Maintain a CHANGELOG.md following keepachangelog.com' }
    },
  },
  {
    name: 'semantic-versioning',
    category: 'Governance',
    description: 'Package version follows semver',
    severity: 'medium',
    run: (ctx: CheckContext) => {
      const pkg = readJson(resolve(ctx.projectRoot, 'package.json'))
      if (!pkg?.version) return { category: 'Governance', name: 'semantic-versioning', status: 'SKIP', message: 'No version in package.json', durationMs: 0 }
      const semver = /^\d+\.\d+\.\d+(-[\w.]+)?(\+[\w.]+)?$/.test(String(pkg.version))
      return { category: 'Governance', name: 'semantic-versioning', status: semver ? 'PASS' : 'FAIL', message: semver ? `v${pkg.version}` : `Invalid: ${pkg.version}`, durationMs: 0, remediation: 'Use semantic versioning (MAJOR.MINOR.PATCH)' }
    },
  },
  {
    name: 'branch-protection',
    category: 'Governance',
    description: 'Branch protection rules (checked via .github)',
    severity: 'high',
    run: (ctx: CheckContext) => {
      const hasBranchConfig = existsSync(resolve(ctx.projectRoot, '.github/settings.yml'))
      const hasBranchProtection = existsSync(resolve(ctx.projectRoot, '.github/branch-protection.yml'))
      const hasCodeOwners = existsSync(resolve(ctx.projectRoot, '.github/CODEOWNERS')) || existsSync(resolve(ctx.projectRoot, 'CODEOWNERS'))
      const score = (hasBranchConfig ? 1 : 0) + (hasBranchProtection ? 1 : 0) + (hasCodeOwners ? 1 : 0)
      return { category: 'Governance', name: 'branch-protection', status: score >= 2 ? 'PASS' : score >= 1 ? 'WARN' : 'WARN', message: score >= 2 ? 'Configured' : 'Partial or missing', durationMs: 0, remediation: 'Set up branch protection rules requiring PR reviews before merge' }
    },
  },
  {
    name: 'issue-templates',
    category: 'Governance',
    description: 'GitHub issue templates exist',
    severity: 'low',
    run: (ctx: CheckContext) => {
      const paths = [
        resolve(ctx.projectRoot, '.github/ISSUE_TEMPLATE'),
        resolve(ctx.projectRoot, '.github/ISSUE_TEMPLATE.md'),
      ]
      const found = paths.some(p => existsSync(p))
      return { category: 'Governance', name: 'issue-templates', status: found ? 'PASS' : 'WARN', message: found ? 'Found' : 'Not configured', durationMs: 0, remediation: 'Add .github/ISSUE_TEMPLATE/ with bug report and feature request templates' }
    },
  },
  {
    name: 'pull-request-template',
    category: 'Governance',
    description: 'PR template guides contributors',
    severity: 'low',
    run: (ctx: CheckContext) => {
      const paths = [
        resolve(ctx.projectRoot, '.github/PULL_REQUEST_TEMPLATE.md'),
        resolve(ctx.projectRoot, '.github/PULL_REQUEST_TEMPLATE'),
        resolve(ctx.projectRoot, 'PULL_REQUEST_TEMPLATE.md'),
      ]
      const found = paths.some(p => existsSync(p))
      return { category: 'Governance', name: 'pull-request-template', status: found ? 'PASS' : 'WARN', message: found ? 'Found' : 'Not configured', durationMs: 0, remediation: 'Add a PR template to streamline code reviews' }
    },
  },
  {
    name: 'security-policy',
    category: 'Governance',
    description: 'Security policy (SECURITY.md) for vulnerability reporting',
    severity: 'high',
    run: (ctx: CheckContext) => {
      const paths = [
        resolve(ctx.projectRoot, 'SECURITY.md'),
        resolve(ctx.projectRoot, '.github/SECURITY.md'),
      ]
      const found = paths.some(p => existsSync(p))
      return { category: 'Governance', name: 'security-policy', status: found ? 'PASS' : 'WARN', message: found ? 'Found' : 'Not configured', durationMs: 0, remediation: 'Add SECURITY.md with instructions for reporting vulnerabilities' }
    },
  },
]
