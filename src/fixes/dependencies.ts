import { existsSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { CheckResult, CheckContext } from '../types.js'
import type { FixHandler, FixAction } from './types.js'
import { readJson } from '../utils.js'

export const dependencyFixes: FixHandler[] = [
  {
    checkName: 'lockfile-committed',
    category: 'Dependencies',
    description: 'Ensure lockfile is generated (npm install)',
    priority: 60,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const lockfiles = ['package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'bun.lockb']
      for (const lf of lockfiles) {
        if (existsSync(resolve(ctx.projectRoot, lf))) {
          return { checkName: 'lockfile-committed', description: `Lockfile exists: ${lf}`, applied: false, filesChanged: [] }
        }
      }
      // Cannot auto-generate lockfile without running install
      return { checkName: 'lockfile-committed', description: 'Run npm install to generate lockfile', applied: false, filesChanged: [] }
    },
  },
  {
    checkName: 'peer-deps-exist',
    category: 'Dependencies',
    description: 'Add peerDependencies if framework detected',
    priority: 30,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const pkgPath = resolve(ctx.projectRoot, 'package.json')
      if (!existsSync(pkgPath)) return { checkName: 'peer-deps-exist', description: 'No package.json', applied: false, filesChanged: [] }

      const pkg = readJson(pkgPath) as Record<string, any>
      if (!pkg) return { checkName: 'peer-deps-exist', description: 'Cannot read package.json', applied: false, filesChanged: [] }

      const allDeps = Object.keys({ ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) })
      const frameworks: Record<string, Record<string, string>> = {
        'react': { 'react': '^18.0.0', 'react-dom': '^18.0.0' },
        'next': { 'next': '^14.0.0', 'react': '^18.0.0', 'react-dom': '^18.0.0' },
        'vue': { 'vue': '^3.0.0' },
      }

      for (const [framework, peers] of Object.entries(frameworks)) {
        if (allDeps.includes(framework)) {
          if (pkg.peerDependencies) return { checkName: 'peer-deps-exist', description: 'peerDependencies already declared', applied: false, filesChanged: [] }
          pkg.peerDependencies = peers
          const { readFileSync, writeFileSync: write } = await import('node:fs')
          const raw = readFileSync(pkgPath, 'utf-8')
          write(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf-8')
          return { checkName: 'peer-deps-exist', description: `Added peerDependencies for ${framework}`, applied: true, filesChanged: ['package.json'] }
        }
      }
      return { checkName: 'peer-deps-exist', description: 'No framework detected that needs peer deps', applied: false, filesChanged: [] }
    },
  },
]
