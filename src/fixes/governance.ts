import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { CheckResult, CheckContext } from '../types.js'
import type { FixHandler, FixAction } from './types.js'

export const governanceFixes: FixHandler[] = [
  {
    checkName: 'code-owners',
    category: 'Governance',
    description: 'Create CODEOWNERS file',
    priority: 40,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const ghDir = resolve(ctx.projectRoot, '.github')
      const paths = [
        resolve(ghDir, 'CODEOWNERS'),
        resolve(ctx.projectRoot, 'CODEOWNERS'),
      ]
      for (const p of paths) { if (existsSync(p)) return { checkName: 'code-owners', description: 'CODEOWNERS already exists', applied: false, filesChanged: [] } }

      if (!existsSync(ghDir)) mkdirSync(ghDir, { recursive: true })

      const content = `# Each line is a file pattern followed by one or more owners
# Order is important: the last matching pattern takes precedence

# Default owners for everything
* @${ctx.config.projectName || 'team'}-maintainers

# Security-critical code
/src/auth/ @security-team
/src/api/ @api-team

# Configuration files
*.config.* @devops-team
Dockerfile @devops-team

# Documentation
*.md @docs-team
/docs/ @docs-team

# CI/CD
.github/ @devops-team
`
      writeFileSync(paths[0], content, 'utf-8')
      return { checkName: 'code-owners', description: 'Created CODEOWNERS', applied: true, filesChanged: ['.github/CODEOWNERS'] }
    },
  },
  {
    checkName: 'contributing-guide',
    category: 'Governance',
    description: 'Create CONTRIBUTING.md',
    priority: 30,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const path = resolve(ctx.projectRoot, 'CONTRIBUTING.md')
      if (existsSync(path)) return { checkName: 'contributing-guide', description: 'Already exists', applied: false, filesChanged: [] }

      const content = `# Contributing to ${ctx.config.projectName || 'this project'}

## Getting Started

1. Fork the repository
2. Clone your fork: \`git clone https://github.com/your-username/project.git\`
3. Create a feature branch: \`git checkout -b feature/amazing-feature\`
4. Install dependencies: \`npm install\`
5. Make your changes
6. Run tests: \`npm test\`
7. Commit your changes: \`git commit -m 'Add amazing feature'\`
8. Push: \`git push origin feature/amazing-feature\`
9. Open a Pull Request

## Code Style

- Run \`npm run lint\` before committing
- Follow the existing code conventions
- Write tests for new features
- Update documentation for API changes

## Pull Request Process

1. Ensure all tests pass
2. Update the README.md with details of changes if needed
3. Update the CHANGELOG.md
4. A maintainer will review your PR
`
      writeFileSync(path, content, 'utf-8')
      return { checkName: 'contributing-guide', description: 'Created CONTRIBUTING.md', applied: true, filesChanged: ['CONTRIBUTING.md'] }
    },
  },
  {
    checkName: 'code-of-conduct',
    category: 'Governance',
    description: 'Create CODE_OF_CONDUCT.md',
    priority: 20,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const path = resolve(ctx.projectRoot, 'CODE_OF_CONDUCT.md')
      if (existsSync(path)) return { checkName: 'code-of-conduct', description: 'Already exists', applied: false, filesChanged: [] }

      const content = `# Contributor Covenant Code of Conduct

## Our Pledge

We as members, contributors, and leaders pledge to make participation in our
community a harassment-free experience for everyone, regardless of age, body
size, visible or invisible disability, ethnicity, sex characteristics, gender
identity and expression, level of experience, education, socio-economic status,
nationality, personal appearance, race, religion, or sexual identity
and orientation.

## Our Standards

Examples of behavior that contributes to a positive environment:

* Demonstrating empathy and kindness toward other people
* Being respectful of differing opinions, viewpoints, and experiences
* Giving and gracefully accepting constructive feedback
* Accepting responsibility and apologizing to those affected by our mistakes
* Focusing on what is best not just for us as individuals, but for the whole community

## Enforcement

Project maintainers are responsible for clarifying and enforcing our standards.
Instances of abusive, harassing, or otherwise unacceptable behavior may be
reported to the project team. All complaints will be reviewed and investigated.

## Attribution

This Code of Conduct is adapted from the [Contributor Covenant](https://www.contributor-covenant.org).
`
      writeFileSync(path, content, 'utf-8')
      return { checkName: 'code-of-conduct', description: 'Created CODE_OF_CONDUCT.md', applied: true, filesChanged: ['CODE_OF_CONDUCT.md'] }
    },
  },
  {
    checkName: 'changelog-file',
    category: 'Governance',
    description: 'Create CHANGELOG.md',
    priority: 30,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const path = resolve(ctx.projectRoot, 'CHANGELOG.md')
      if (existsSync(path)) return { checkName: 'changelog-file', description: 'Already exists', applied: false, filesChanged: [] }

      const { readJson } = await import('../utils.js')
      const pkg = readJson(resolve(ctx.projectRoot, 'package.json'))
      const version = pkg?.version || '0.1.0'

      const content = `# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [${version}] - ${new Date().toISOString().split('T')[0]}

### Added

- Initial release

### Changed

### Deprecated

### Removed

### Fixed

### Security
`
      writeFileSync(path, content, 'utf-8')
      return { checkName: 'changelog-file', description: 'Created CHANGELOG.md', applied: true, filesChanged: ['CHANGELOG.md'] }
    },
  },
  {
    checkName: 'branch-protection',
    category: 'Governance',
    description: 'Create GitHub branch protection settings',
    priority: 40,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const ghDir = resolve(ctx.projectRoot, '.github')
      const settingsPath = resolve(ghDir, 'settings.yml')
      if (existsSync(settingsPath)) return { checkName: 'branch-protection', description: 'Settings already exist', applied: false, filesChanged: [] }

      if (!existsSync(ghDir)) mkdirSync(ghDir, { recursive: true })

      const content = `# GitHub repository settings
# Applied via GitHub API or probot/settings

repository:
  allow_merge_commit: true
  allow_squash_merge: true
  allow_rebase_merge: false
  delete_branch_on_merge: true

branches:
  - name: main
    protection:
      required_pull_request_reviews:
        required_approving_review_count: 1
        dismiss_stale_reviews: true
        require_code_owner_reviews: true
      required_status_checks:
        strict: true
        contexts:
          - "test (18)"
          - "test (20)"
      enforce_admins: true
      restrictions: null
`
      writeFileSync(settingsPath, content, 'utf-8')
      return { checkName: 'branch-protection', description: 'Created GitHub branch protection settings', applied: true, filesChanged: ['.github/settings.yml'] }
    },
  },
  {
    checkName: 'issue-templates',
    category: 'Governance',
    description: 'Create GitHub issue templates',
    priority: 20,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const templateDir = resolve(ctx.projectRoot, '.github/ISSUE_TEMPLATE')
      if (existsSync(templateDir)) return { checkName: 'issue-templates', description: 'Issue templates exist', applied: false, filesChanged: [] }

      mkdirSync(templateDir, { recursive: true })

      // Bug report template
      const bugTemplate = `---
name: Bug Report
about: Create a report to help us improve
title: '[BUG] '
labels: bug
assignees: ''

---

**Describe the bug**
A clear and concise description of what the bug is.

**To Reproduce**
Steps to reproduce the behavior:
1. Go to '...'
2. Click on '....'
3. Scroll down to '....'
4. See error

**Expected behavior**
A clear and concise description of what you expected to happen.

**Environment**
- OS: [e.g. Ubuntu 22.04]
- Node Version: [e.g. 20]
- Package Version: [e.g. 1.0.0]
`
      writeFileSync(resolve(templateDir, 'bug_report.md'), bugTemplate, 'utf-8')

      // Feature request template
      const featureTemplate = `---
name: Feature Request
about: Suggest an idea for this project
title: '[FEATURE] '
labels: enhancement
assignees: ''

---

**Is your feature request related to a problem?**
A clear and concise description of what the problem is.

**Describe the solution you'd like**
A clear and concise description of what you want to happen.

**Describe alternatives you've considered**
A clear and concise description of any alternative solutions or features you've considered.

**Additional context**
Add any other context or screenshots about the feature request here.
`
      writeFileSync(resolve(templateDir, 'feature_request.md'), featureTemplate, 'utf-8')

      return { checkName: 'issue-templates', description: 'Created issue templates for bugs and features', applied: true, filesChanged: ['.github/ISSUE_TEMPLATE/bug_report.md', '.github/ISSUE_TEMPLATE/feature_request.md'] }
    },
  },
  {
    checkName: 'pull-request-template',
    category: 'Governance',
    description: 'Create GitHub PR template',
    priority: 20,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const ghDir = resolve(ctx.projectRoot, '.github')
      const prTemplatePath = resolve(ghDir, 'PULL_REQUEST_TEMPLATE.md')
      if (existsSync(prTemplatePath)) return { checkName: 'pull-request-template', description: 'PR template exists', applied: false, filesChanged: [] }

      if (!existsSync(ghDir)) mkdirSync(ghDir, { recursive: true })

      const content = `## Description

Please include a summary of the change and which issue is fixed.

Fixes # (issue)

## Type of change

- [ ] Bug fix (non-breaking change which fixes an issue)
- [ ] New feature (non-breaking change which adds functionality)
- [ ] Breaking change (fix or feature that would cause existing functionality to not work as expected)
- [ ] Documentation update

## Checklist

- [ ] My code follows the style guidelines of this project
- [ ] I have performed a self-review of my code
- [ ] I have commented on complex code
- [ ] I have added tests that prove my fix is effective
- [ ] New and existing unit tests pass locally
- [ ] Any dependent changes have been merged

## How Has This Been Tested?

Please describe the tests that you ran to verify your changes.
`
      writeFileSync(prTemplatePath, content, 'utf-8')
      return { checkName: 'pull-request-template', description: 'Created PR template', applied: true, filesChanged: ['.github/PULL_REQUEST_TEMPLATE.md'] }
    },
  },
  {
    checkName: 'security-policy',
    category: 'Governance',
    description: 'Create SECURITY.md',
    priority: 50,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const paths = [
        resolve(ctx.projectRoot, 'SECURITY.md'),
        resolve(ctx.projectRoot, '.github/SECURITY.md'),
      ]
      for (const p of paths) { if (existsSync(p)) return { checkName: 'security-policy', description: 'SECURITY.md exists', applied: false, filesChanged: [] } }

      const ghDir = resolve(ctx.projectRoot, '.github')
      if (!existsSync(ghDir)) mkdirSync(ghDir, { recursive: true })

      const content = `# Security Policy

## Supported Versions

| Version | Supported |
|---------|-----------|
| 1.x     | ✅ Active development |
| < 1.0   | ❌ Not supported |

## Reporting a Vulnerability

We take security vulnerabilities seriously. Please report them via email rather than public issues.

**Do not** create a public GitHub issue for security vulnerabilities.

### How to Report

1. Email: security@example.com
2. Include a detailed description of the vulnerability
3. Include steps to reproduce if possible
4. We will acknowledge receipt within 48 hours
5. We will provide a timeline for fix and disclosure

### What to Expect

- Acknowledgment of your report within 2 business days
- Regular updates on the fix progress
- Credit in the release notes for verified reports
- A CVE assignment if applicable

We appreciate your help keeping the project and its users safe.
`
      writeFileSync(paths[1], content, 'utf-8')
      return { checkName: 'security-policy', description: 'Created SECURITY.md', applied: true, filesChanged: ['.github/SECURITY.md'] }
    },
  },
]
