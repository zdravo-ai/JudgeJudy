import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import type { CheckDefinition, CheckContext } from '../types.js'
import { tryFetch, tryHealth, readJson } from '../utils.js'

export const infrastructureChecks: CheckDefinition[] = [
  {
    name: 'health-endpoint',
    category: 'Infrastructure',
    description: 'Project health endpoint responds',
    severity: 'high',
    run: async (ctx: CheckContext) => {
      if (!ctx.baseUrl) return { category: 'Infrastructure', name: 'health-endpoint', status: 'SKIP', message: 'No baseUrl configured', durationMs: 0 }

      const health = await tryHealth(`${ctx.baseUrl}/api/health`)
      if (health.ok) return { category: 'Infrastructure', name: 'health-endpoint', status: 'PASS', message: `Responded in ${health.latency}ms`, durationMs: health.latency }
      return { category: 'Infrastructure', name: 'health-endpoint', status: 'WARN', message: `Unreachable (${health.latency}ms)`, durationMs: health.latency, remediation: 'Ensure your application is running and has a /api/health endpoint' }
    },
  },
  {
    name: 'package-json-exists',
    category: 'Infrastructure',
    description: 'package.json is present',
    severity: 'high',
    run: (ctx: CheckContext) => {
      const exists = existsSync(resolve(ctx.projectRoot, 'package.json'))
      return { category: 'Infrastructure', name: 'package-json-exists', status: exists ? 'PASS' : 'WARN', message: exists ? 'Found' : 'Not found (Node.js project expected)', durationMs: 0, remediation: 'Create a package.json for your project' }
    },
  },
  {
    name: 'engines-field',
    category: 'Infrastructure',
    description: 'Node engine constraint is set',
    severity: 'medium',
    run: (ctx: CheckContext) => {
      const pkg = readJson(resolve(ctx.projectRoot, 'package.json'))
      if (!pkg) return { category: 'Infrastructure', name: 'engines-field', status: 'SKIP', message: 'No package.json', durationMs: 0 }
      const hasEngines = !!(pkg.engines as Record<string, unknown>)?.['node']
      return { category: 'Infrastructure', name: 'engines-field', status: hasEngines ? 'PASS' : 'WARN', message: hasEngines ? `Node ${(pkg.engines as Record<string, string>).node}` : 'Not specified', durationMs: 0, remediation: 'Add "engines": { "node": ">=18.0.0" } to package.json' }
    },
  },
  {
    name: 'tsconfig-exists',
    category: 'Infrastructure',
    description: 'TypeScript config is present (if TypeScript used)',
    severity: 'low',
    run: (ctx: CheckContext) => {
      const tsconfig = existsSync(resolve(ctx.projectRoot, 'tsconfig.json'))
      const hasTsFiles = existsSync(resolve(ctx.projectRoot, 'src'))
      if (!hasTsFiles && !tsconfig) return { category: 'Infrastructure', name: 'tsconfig-exists', status: 'SKIP', message: 'No TypeScript detected', durationMs: 0 }
      return { category: 'Infrastructure', name: 'tsconfig-exists', status: tsconfig ? 'PASS' : 'FAIL', message: tsconfig ? 'Found' : 'Missing', durationMs: 0, remediation: 'Create a tsconfig.json for TypeScript compilation' }
    },
  },
  {
    name: 'gitignore-exists',
    category: 'Infrastructure',
    description: '.gitignore is present',
    severity: 'medium',
    run: (ctx: CheckContext) => {
      const exists = existsSync(resolve(ctx.projectRoot, '.gitignore'))
      return { category: 'Infrastructure', name: 'gitignore-exists', status: exists ? 'PASS' : 'FAIL', message: exists ? 'Found' : 'Missing', durationMs: 0, remediation: 'Create a .gitignore to prevent committing sensitive files' }
    },
  },
  {
    name: 'ci-config-exists',
    category: 'Infrastructure',
    description: 'CI/CD configuration is present',
    severity: 'medium',
    run: (ctx: CheckContext) => {
      const ghActions = existsSync(resolve(ctx.projectRoot, '.github/workflows'))
      const gitlabCi = existsSync(resolve(ctx.projectRoot, '.gitlab-ci.yml'))
      const circleCi = existsSync(resolve(ctx.projectRoot, '.circleci/config.yml'))
      const hasCi = ghActions || gitlabCi || circleCi
      return { category: 'Infrastructure', name: 'ci-config-exists', status: hasCi ? 'PASS' : 'WARN', message: hasCi ? `Found (${ghActions ? 'GitHub Actions' : gitlabCi ? 'GitLab CI' : 'CircleCI'})` : 'No CI config detected', durationMs: 0, remediation: 'Add a CI/CD workflow (e.g. .github/workflows/ci.yml)' }
    },
  },
  {
    name: 'dockerfile-exists',
    category: 'Infrastructure',
    description: 'Dockerfile is present for containerized deployment',
    severity: 'low',
    run: (ctx: CheckContext) => {
      const dockerfile = existsSync(resolve(ctx.projectRoot, 'Dockerfile'))
      const compose = existsSync(resolve(ctx.projectRoot, 'docker-compose.yml')) || existsSync(resolve(ctx.projectRoot, 'docker-compose.yaml'))
      return { category: 'Infrastructure', name: 'dockerfile-exists', status: dockerfile ? 'PASS' : dockerfile || compose ? 'PASS' : 'WARN', message: dockerfile ? 'Dockerfile found' : compose ? 'docker-compose found' : 'Not detected', durationMs: 0, remediation: 'Consider adding a Dockerfile for containerized deployment' }
    },
  },
  {
    name: 'license-file',
    category: 'Infrastructure',
    description: 'LICENSE file is present',
    severity: 'low',
    run: (ctx: CheckContext) => {
      for (const name of ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'LICENCE']) {
        if (existsSync(resolve(ctx.projectRoot, name))) return { category: 'Infrastructure', name: 'license-file', status: 'PASS', message: `Found: ${name}`, durationMs: 0 }
      }
      return { category: 'Infrastructure', name: 'license-file', status: 'WARN', message: 'Not found', durationMs: 0, remediation: 'Add a LICENSE file (e.g. MIT, Apache-2.0)' }
    },
  },
  {
    name: 'readme-file',
    category: 'Infrastructure',
    description: 'README is present',
    severity: 'medium',
    run: (ctx: CheckContext) => {
      for (const name of ['README.md', 'README.rst', 'README.txt', 'README']) {
        if (existsSync(resolve(ctx.projectRoot, name))) return { category: 'Infrastructure', name: 'readme-file', status: 'PASS', message: `Found: ${name}`, durationMs: 0 }
      }
      return { category: 'Infrastructure', name: 'readme-file', status: 'FAIL', message: 'Not found', durationMs: 0, remediation: 'Add a README.md describing your project' }
    },
  },
]
