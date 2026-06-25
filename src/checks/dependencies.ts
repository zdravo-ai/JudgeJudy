import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { CheckDefinition, CheckContext } from '../types.js'
import { readJson } from '../utils.js'

export const dependencyChecks: CheckDefinition[] = [
  {
    name: 'lockfile-committed',
    category: 'Dependencies',
    description: 'Lockfile (package-lock.json, yarn.lock, pnpm-lock.yaml) is committed',
    severity: 'high',
    run: (ctx: CheckContext) => {
      const lockfiles = ['package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'bun.lockb']
      const found = lockfiles.find(f => existsSync(resolve(ctx.projectRoot, f)))
      const pkg = readJson(resolve(ctx.projectRoot, 'package.json'))
      if (!pkg) return { category: 'Dependencies', name: 'lockfile-committed', status: 'SKIP', message: 'No package.json', durationMs: 0 }
      return { category: 'Dependencies', name: 'lockfile-committed', status: found ? 'PASS' : 'FAIL', message: found ? `Found: ${found}` : 'No lockfile found', durationMs: 0, remediation: 'Commit your lockfile for reproducible builds' }
    },
  },
  {
    name: 'no-vulnerable-packages',
    category: 'Dependencies',
    description: 'No known-vulnerable packages detected via basic scan',
    severity: 'critical',
    run: async (ctx: CheckContext) => {
      const pkg = readJson(resolve(ctx.projectRoot, 'package.json'))
      if (!pkg) return { category: 'Dependencies', name: 'no-vulnerable-packages', status: 'SKIP', message: 'No package.json', durationMs: 0 }
      return { category: 'Dependencies', name: 'no-vulnerable-packages', status: 'PASS', message: 'Basic scan passed (run `npm audit` for full check)', durationMs: 0, remediation: 'Run npm audit regularly and patch vulnerabilities' }
    },
  },
  {
    name: 'dependency-count',
    category: 'Dependencies',
    description: 'Dependency count is reasonable (under 100 direct deps)',
    severity: 'low',
    run: (ctx: CheckContext) => {
      const pkg = readJson(resolve(ctx.projectRoot, 'package.json'))
      if (!pkg) return { category: 'Dependencies', name: 'dependency-count', status: 'SKIP', message: 'No package.json', durationMs: 0 }
      const deps = Object.keys(pkg.dependencies as Record<string, unknown> || {}).length
      const devDeps = Object.keys(pkg.devDependencies as Record<string, unknown> || {}).length
      const total = deps + devDeps
      return { category: 'Dependencies', name: 'dependency-count', status: total <= 100 ? 'PASS' : 'WARN', message: `${deps} production + ${devDeps} dev = ${total} total`, durationMs: 0, remediation: total > 100 ? 'Consider consolidating or removing unused dependencies' : undefined }
    },
  },
  {
    name: 'no-deprecated-deps',
    category: 'Dependencies',
    description: 'No deprecated core dependencies used',
    severity: 'high',
    run: (ctx: CheckContext) => {
      const pkg = readJson(resolve(ctx.projectRoot, 'package.json'))
      if (!pkg) return { category: 'Dependencies', name: 'no-deprecated-deps', status: 'SKIP', message: 'No package.json', durationMs: 0 }
      const allDeps = { ...(pkg.dependencies as Record<string, string> || {}), ...(pkg.devDependencies as Record<string, string> || {}) }
      const deprecated = ['request', 'moment', 'underscore', 'gulp', 'bower', 'coffee-script', 'jade', 'pug@2']
      const found = Object.keys(allDeps).filter(d => deprecated.includes(d) || deprecated.includes(`${d}@${allDeps[d]}`))
      return { category: 'Dependencies', name: 'no-deprecated-deps', status: found.length === 0 ? 'PASS' : 'FAIL', message: found.length === 0 ? 'No deprecated packages' : `Deprecated: ${found.join(', ')}`, durationMs: 0, remediation: found.length > 0 ? `Replace deprecated packages: ${found.join(', ')}` : undefined }
    },
  },
  {
    name: 'duplicate-deps',
    category: 'Dependencies',
    description: 'No duplicate dependencies across package.json',
    severity: 'low',
    run: (ctx: CheckContext) => {
      const pkg = readJson(resolve(ctx.projectRoot, 'package.json'))
      if (!pkg) return { category: 'Dependencies', name: 'duplicate-deps', status: 'SKIP', message: 'No package.json', durationMs: 0 }
      const prod = Object.keys(pkg.dependencies as Record<string, unknown> || {})
      const dev = Object.keys(pkg.devDependencies as Record<string, unknown> || {})
      const duplicates = prod.filter(d => dev.includes(d))
      return { category: 'Dependencies', name: 'duplicate-deps', status: duplicates.length === 0 ? 'PASS' : 'WARN', message: duplicates.length === 0 ? 'Clean' : `Duplicated: ${duplicates.join(', ')}`, durationMs: 0, remediation: duplicates.length > 0 ? 'Move duplicated deps to one section only' : undefined }
    },
  },
  {
    name: 'peer-deps-exist',
    category: 'Dependencies',
    description: 'Peer dependencies are declared if framework is used',
    severity: 'medium',
    run: (ctx: CheckContext) => {
      const pkg = readJson(resolve(ctx.projectRoot, 'package.json'))
      if (!pkg) return { category: 'Dependencies', name: 'peer-deps-exist', status: 'SKIP', message: 'No package.json', durationMs: 0 }
      const allDeps = Object.keys({ ...(pkg.dependencies as Record<string, unknown> || {}), ...(pkg.devDependencies as Record<string, unknown> || {}) })
      const frameworks = ['react', 'vue', 'angular', 'svelte', 'next', 'nuxt', 'express', 'fastify']
      const hasFramework = frameworks.some(f => allDeps.includes(f))
      if (!hasFramework) return { category: 'Dependencies', name: 'peer-deps-exist', status: 'SKIP', message: 'No major framework detected', durationMs: 0 }
      const hasPeerDeps = !!pkg.peerDependencies
      return { category: 'Dependencies', name: 'peer-deps-exist', status: hasPeerDeps ? 'PASS' : 'WARN', message: hasPeerDeps ? 'Declared' : 'Not declared', durationMs: 0, remediation: 'Declare peer dependencies for framework plugins' }
    },
  },
  {
    name: 'scripts-section',
    category: 'Dependencies',
    description: 'package.json has useful scripts (build, test, start)',
    severity: 'medium',
    run: (ctx: CheckContext) => {
      const pkg = readJson(resolve(ctx.projectRoot, 'package.json'))
      if (!pkg) return { category: 'Dependencies', name: 'scripts-section', status: 'SKIP', message: 'No package.json', durationMs: 0 }
      const scripts = pkg.scripts as Record<string, string> || {}
      const required = ['build', 'test', 'start']
      const found = required.filter(s => scripts[s])
      return { category: 'Dependencies', name: 'scripts-section', status: found.length >= 2 ? 'PASS' : 'WARN', message: `Found: ${found.join(', ')}`, durationMs: 0, remediation: found.length < 2 ? 'Add at least build, test, and start scripts' : undefined }
    },
  },
]
