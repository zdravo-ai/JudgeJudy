import { existsSync, mkdirSync, writeFileSync, readFileSync, appendFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { CheckResult, CheckContext } from '../types.js'
import type { FixHandler, FixAction } from './types.js'

export const documentationFixes: FixHandler[] = [
  {
    checkName: 'readme-has-badges',
    category: 'Documentation',
    description: 'Add status badges to README.md',
    priority: 20,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const readmePath = resolve(ctx.projectRoot, 'README.md')
      if (!existsSync(readmePath)) return { checkName: 'readme-has-badges', description: 'No README.md to modify', applied: false, filesChanged: [] }

      const content = readFileSync(readmePath, 'utf-8')
      if (content.includes('https://img.shields.io') || content.includes('https://badge.')) {
        return { checkName: 'readme-has-badges', description: 'Badges already present', applied: false, filesChanged: [] }
      }

      const projectName = ctx.config.projectName || 'project'
      const badges = `[![CI](https://img.shields.io/github/actions/workflow/status/${projectName}/ci.yml?branch=main&label=CI)](https://github.com/${projectName}/actions)
[![Version](https://img.shields.io/npm/v/${projectName})](https://www.npmjs.com/package/${projectName})
[![License](https://img.shields.io/npm/l/${projectName})](LICENSE)
[![Coverage](https://img.shields.io/codecov/c/github/${projectName})](https://codecov.io/gh/${projectName})

`

      // Insert badges after first heading
      const headingEnd = content.indexOf('\n', content.indexOf('# ')) + 1
      const newContent = content.slice(0, headingEnd) + '\n' + badges + content.slice(headingEnd)
      writeFileSync(readmePath, newContent, 'utf-8')
      return { checkName: 'readme-has-badges', description: 'Added CI, version, license, and coverage badges to README', applied: true, filesChanged: ['README.md'] }
    },
  },
  {
    checkName: 'docs-directory',
    category: 'Documentation',
    description: 'Create docs/ directory with standard documents',
    priority: 30,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const docsDir = resolve(ctx.projectRoot, 'docs')
      if (existsSync(docsDir)) {
        // Ensure it has at least one document
        const { readdirSync } = await import('node:fs')
        const files = readdirSync(docsDir).filter(f => f.endsWith('.md') || f.endsWith('.rst'))
        if (files.length > 0) return { checkName: 'docs-directory', description: 'docs/ exists with content', applied: false, filesChanged: [] }
      } else {
        mkdirSync(docsDir, { recursive: true })
      }

      const indexContent = `# Documentation

## Overview

Welcome to the project documentation.

## Contents

- [Architecture](ARCHITECTURE.md) — System design and component relationships
- [API Reference](API.md) — API endpoint documentation
- [Deployment](DEPLOYMENT.md) — Deployment instructions
- [Development](DEVELOPMENT.md) — Local development setup
`
      writeFileSync(resolve(docsDir, 'README.md'), indexContent, 'utf-8')
      return { checkName: 'docs-directory', description: 'Created docs/ with index document', applied: true, filesChanged: ['docs/README.md'] }
    },
  },
  {
    checkName: 'architecture-document',
    category: 'Documentation',
    description: 'Create architecture decision records directory and first ADR',
    priority: 30,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const adrDir = resolve(ctx.projectRoot, 'docs/adr')
      const archPath = resolve(ctx.projectRoot, 'docs/ARCHITECTURE.md')

      // Check existing patterns
      const patterns = [
        'docs/ARCHITECTURE.md', 'docs/architecture.md', 'ARCHITECTURE.md',
        'docs/adr/', 'docs/ADR/', 'docs/decisions/',
        'docs/DESIGN.md', 'docs/design.md',
      ]
      for (const p of patterns) {
        const full = resolve(ctx.projectRoot, p)
        if (existsSync(full)) {
          if (p.endsWith('/')) {
            const { readdirSync } = await import('node:fs')
            const files = readdirSync(full)
            if (files.length > 0) return { checkName: 'architecture-document', description: `Already exists: ${p}`, applied: false, filesChanged: [] }
          } else {
            return { checkName: 'architecture-document', description: `Already exists: ${p}`, applied: false, filesChanged: [] }
          }
        }
      }

      // Create ADR directory with first ADR
      if (!existsSync(adrDir)) mkdirSync(adrDir, { recursive: true })

      const adrContent = `# ADR-0001: Project Architecture

## Status

Accepted

## Context

We need to document the architectural decisions made for this project.

## Decision

This project follows a modular architecture with:
- Clear separation of concerns
- Type-safe interfaces between modules
- Testable components with dependency injection

## Consequences

- Modules can be developed and tested independently
- Architecture decisions are documented and reviewable
- New team members can understand design rationale
`
      writeFileSync(resolve(adrDir, '0001-project-architecture.md'), adrContent, 'utf-8')

      return { checkName: 'architecture-document', description: 'Created ADR directory with first architecture decision record', applied: true, filesChanged: ['docs/adr/0001-project-architecture.md'] }
    },
  },
  {
    checkName: 'deployment-guide',
    category: 'Documentation',
    description: 'Create DEPLOYMENT.md',
    priority: 40,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const patterns = ['docs/DEPLOYMENT.md', 'DEPLOYMENT.md', 'docs/deployment.md', 'DOCKER.md', 'docs/DOCKER.md']
      for (const p of patterns) {
        if (existsSync(resolve(ctx.projectRoot, p))) return { checkName: 'deployment-guide', description: `Already exists: ${p}`, applied: false, filesChanged: [] }
      }

      const docsDir = resolve(ctx.projectRoot, 'docs')
      if (!existsSync(docsDir)) mkdirSync(docsDir, { recursive: true })

      const content = `# Deployment Guide

## Prerequisites

- Node.js 18+ and npm
- Docker (optional, for containerized deployment)
- Access to production environment

## Environment Variables

Copy \`.env.example\` to \`.env\` and fill in the required values:

\`\`\`bash
cp .env.example .env
# Edit .env with your production values
\`\`\`

## Building

\`\`\`bash
npm ci
npm run build
\`\`\`

## Docker Deployment

\`\`\`bash
# Build the image
docker build -t myapp:latest .

# Run the container
docker run -d -p 3000:3000 --env-file .env myapp:latest
\`\`\`

## Manual Deployment

\`\`\`bash
# Start the production server
NODE_ENV=production npm start
\`\`\`

## Health Check

Verify the deployment is running:

\`\`\`bash
curl http://localhost:3000/api/health
# Expected: {"status":"ok"}
\`\`\`

## Monitoring

- Application logs: \`journalctl -u myapp -f\` or Docker logs
- Metrics endpoint: \`/api/metrics\`
- Health endpoint: \`/api/health\`

## Rollback

\`\`\`bash
# Docker: redeploy previous image
docker pull myapp:previous-tag

# Manual: checkout previous release
git checkout tags/v1.0.0
npm ci && npm run build && npm start
\`\`\`
`
      writeFileSync(resolve(docsDir, 'DEPLOYMENT.md'), content, 'utf-8')
      return { checkName: 'deployment-guide', description: 'Created deployment guide with Docker and manual instructions', applied: true, filesChanged: ['docs/DEPLOYMENT.md'] }
    },
  },
  {
    checkName: 'testing-documentation',
    category: 'Documentation',
    description: 'Create TESTING.md',
    priority: 30,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const patterns = ['docs/TESTING.md', 'TESTING.md', 'docs/testing.md']
      for (const p of patterns) {
        if (existsSync(resolve(ctx.projectRoot, p))) return { checkName: 'testing-documentation', description: `Already exists: ${p}`, applied: false, filesChanged: [] }
      }

      const docsDir = resolve(ctx.projectRoot, 'docs')
      if (!existsSync(docsDir)) mkdirSync(docsDir, { recursive: true })

      const content = `# Testing Guide

## Test Structure

\`\`\`
__tests__/
  unit/         # Unit tests for individual modules
  integration/  # Integration tests with dependencies
  e2e/          # End-to-end tests
\`\`\`

## Running Tests

\`\`\`bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run with coverage
npx vitest --coverage
\`\`\`

## Writing Tests

### Unit Tests

Test individual functions in isolation with mocked dependencies:

\`\`\`typescript
import { describe, it, expect } from 'vitest'
import { myFunction } from '../src/my-module'

describe('myFunction', () => {
  it('should return expected result', () => {
    expect(myFunction('input')).toBe('expected')
  })
})
\`\`\`

## Coverage Requirements

- Lines: 80%+
- Branches: 75%+
- Functions: 80%+
- Statements: 80%+

## CI Integration

Tests run automatically on every push and pull request via GitHub Actions.
`
      writeFileSync(resolve(docsDir, 'TESTING.md'), content, 'utf-8')
      return { checkName: 'testing-documentation', description: 'Created testing guide with examples', applied: true, filesChanged: ['docs/TESTING.md'] }
    },
  },
  {
    checkName: 'readme-has-api-docs',
    category: 'Documentation',
    description: 'Add API documentation reference to README',
    priority: 20,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const readmePath = resolve(ctx.projectRoot, 'README.md')
      if (!existsSync(readmePath)) return { checkName: 'readme-has-api-docs', description: 'No README.md', applied: false, filesChanged: [] }

      const content = readFileSync(readmePath, 'utf-8')
      if (/\b(api|docs\.|documentation|api\s*docs)\b/i.test(content)) {
        return { checkName: 'readme-has-api-docs', description: 'API docs already referenced', applied: false, filesChanged: [] }
      }

      const section = `

## API Documentation

For detailed API documentation, see [docs/API.md](docs/API.md) or visit the API reference.

### Quick Reference

- \`GET /api/health\` — Health check
- \`POST /api/v1/resource\` — Create resource
- \`GET /api/v1/resource/:id\` — Get resource
- \`PUT /api/v1/resource/:id\` — Update resource
- \`DELETE /api/v1/resource/:id\` — Delete resource
`
      appendFileSync(readmePath, section, 'utf-8')
      return { checkName: 'readme-has-api-docs', description: 'Added API reference section to README', applied: true, filesChanged: ['README.md'] }
    },
  },
]
