import { existsSync, readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import type { CheckDefinition, CheckContext } from '../types.js'
import { tryFetch, readJson } from '../utils.js'

export const securityChecks: CheckDefinition[] = [
  {
    name: 'gitignore-has-env',
    category: 'Security',
    description: '.gitignore excludes .env files',
    severity: 'critical',
    run: (ctx: CheckContext) => {
      const gitignorePath = resolve(ctx.projectRoot, '.gitignore')
      if (!existsSync(gitignorePath)) return { category: 'Security', name: 'gitignore-has-env', status: 'FAIL', message: '.gitignore missing', durationMs: 0, remediation: 'Create .gitignore and add .env' }
      const content = readFileSync(gitignorePath, 'utf-8')
      const hasEnv = content.includes('.env') && !content.includes('!.env.example')
      return { category: 'Security', name: 'gitignore-has-env', status: hasEnv ? 'PASS' : 'FAIL', message: hasEnv ? '.env is gitignored' : '.env not in .gitignore', durationMs: 0, remediation: 'Add .env to your .gitignore' }
    },
  },
  {
    name: 'no-env-committed',
    category: 'Security',
    description: '.env file is not committed to git',
    severity: 'critical',
    run: (ctx: CheckContext) => {
      const envPath = resolve(ctx.projectRoot, '.env')
      if (!existsSync(envPath)) return { category: 'Security', name: 'no-env-committed', status: 'PASS', message: 'No .env file present', durationMs: 0 }
      const isGit = existsSync(resolve(ctx.projectRoot, '.git'))
      return { category: 'Security', name: 'no-env-committed', status: 'WARN', message: '.env file found (check .gitignore)', durationMs: 0, remediation: 'Ensure .env is in .gitignore and not tracked by git' }
    },
  },
  {
    name: 'env-example-exists',
    category: 'Security',
    description: '.env.example documents required variables',
    severity: 'medium',
    run: (ctx: CheckContext) => {
      const example = existsSync(resolve(ctx.projectRoot, '.env.example'))
      const template = existsSync(resolve(ctx.projectRoot, '.env.template'))
      const found = example || template
      return { category: 'Security', name: 'env-example-exists', status: found ? 'PASS' : 'WARN', message: found ? 'Found' : 'Missing', durationMs: 0, remediation: 'Create .env.example with documented environment variables' }
    },
  },
  {
    name: 'dependencies-audit',
    category: 'Security',
    description: 'Dependencies are reasonably up-to-date',
    severity: 'high',
    run: async (ctx: CheckContext) => {
      const pkg = readJson(resolve(ctx.projectRoot, 'package.json'))
      if (!pkg) return { category: 'Security', name: 'dependencies-audit', status: 'SKIP', message: 'No package.json', durationMs: 0 }

      const deps = { ...(pkg.dependencies as Record<string, string> || {}), ...(pkg.devDependencies as Record<string, string> || {}) }
      const outdated: string[] = []

      for (const [name, version] of Object.entries(deps)) {
        if (version.startsWith('file:') || version.startsWith('workspace:')) continue
        const match = version.match(/\d+\.\d+\.\d+/)
        if (!match) continue
        const major = parseInt(match[0].split('.')[0], 10)
        if (major === 0) outdated.push(`${name}@${version} (pre-1.0)`)
      }

      if (outdated.length === 0) return { category: 'Security', name: 'dependencies-audit', status: 'PASS', message: `All ${Object.keys(deps).length} deps at stable versions`, durationMs: 0 }
      return { category: 'Security', name: 'dependencies-audit', status: 'WARN', message: `${outdated.length} pre-1.0 deps: ${outdated.slice(0, 3).join(', ')}`, durationMs: 0, remediation: 'Audit and upgrade pre-1.0 dependencies' }
    },
  },
  {
    name: 'no-hardcoded-secrets',
    category: 'Security',
    description: 'No obvious hardcoded secrets in source',
    severity: 'critical',
    run: async (ctx: CheckContext) => {
      const pattern = /(['"])SK[_-]|[A-Za-z0-9_]{32,}|ghp_[A-Za-z0-9_]{36}|sk-[A-Za-z0-9]{32,}|xox[baprs]-[A-Za-z0-9]{10,}/
      const srcDir = resolve(ctx.projectRoot, 'src')
      if (!existsSync(srcDir)) return { category: 'Security', name: 'no-hardcoded-secrets', status: 'SKIP', message: 'No src directory', durationMs: 0 }

      let found = 0
      const { readdirSync } = await import('node:fs')
      const { join } = await import('node:path')

      function scanDir(dir: string) {
        try {
          for (const entry of readdirSync(dir, { withFileTypes: true })) {
            const full = join(dir, entry.name)
            if (entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules') scanDir(full)
            else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.js') || entry.name.endsWith('.py') || entry.name.endsWith('.env'))) {
              try {
                const content = readFileSync(full, 'utf-8')
                if (pattern.test(content)) found++
              } catch { /* skip */ }
            }
          }
        } catch { /* skip */ }
      }
      scanDir(srcDir)
      return { category: 'Security', name: 'no-hardcoded-secrets', status: found === 0 ? 'PASS' : 'FAIL', message: found === 0 ? 'No secrets detected' : `${found} file(s) with potential secrets`, durationMs: 0, remediation: found > 0 ? 'Remove hardcoded secrets and use environment variables' : undefined }
    },
  },
  {
    name: 'cors-configuration',
    category: 'Security',
    description: 'CORS is properly configured',
    severity: 'high',
    run: async (ctx: CheckContext) => {
      if (!ctx.baseUrl) return { category: 'Security', name: 'cors-configuration', status: 'SKIP', message: 'No baseUrl configured', durationMs: 0 }
      const corsTest = await tryFetch(`${ctx.baseUrl}/api/health`, { headers: { Origin: 'https://untrusted-origin.com' } })
      const corsHeader = corsTest.headers?.['access-control-allow-origin']
      const isWildcard = corsHeader === '*'
      const isRestricted = corsHeader && corsHeader !== '*' && corsHeader !== 'null'
      return { category: 'Security', name: 'cors-configuration', status: isRestricted ? 'PASS' : corsHeader === '*' ? 'WARN' : corsTest.status === 0 ? 'WARN' : 'PASS', message: corsTest.status === 0 ? 'Server not running' : isWildcard ? 'Wildcard CORS (*)' : corsHeader ? `Restricted: ${corsHeader}` : 'No CORS header (secure by default)', durationMs: 0, remediation: isWildcard ? 'Restrict CORS to specific origins' : undefined }
    },
  },
  {
    name: 'pre-commit-hook',
    category: 'Security',
    description: 'Git pre-commit hook (Husky or similar) is installed',
    severity: 'medium',
    run: (ctx: CheckContext) => {
      const husky = existsSync(resolve(ctx.projectRoot, '.husky/pre-commit'))
      const preCommit = existsSync(resolve(ctx.projectRoot, '.git/hooks/pre-commit'))
      const lefthook = existsSync(resolve(ctx.projectRoot, 'lefthook.yml'))
      return { category: 'Security', name: 'pre-commit-hook', status: husky || lefthook || preCommit ? 'PASS' : 'WARN', message: husky ? 'Husky' : lefthook ? 'Lefthook' : preCommit ? 'Git hook' : 'Not detected', durationMs: 0, remediation: 'Install Husky or Lefthook for pre-commit checks' }
    },
  },
  {
    name: 'rate-limiting',
    category: 'Security',
    description: 'Rate limiting is configured',
    severity: 'high',
    run: async (ctx: CheckContext) => {
      if (!ctx.baseUrl) return { category: 'Security', name: 'rate-limiting', status: 'SKIP', message: 'No baseUrl configured', durationMs: 0 }
      let got429 = false
      for (let i = 0; i < 60 && !got429; i++) {
        const res = await tryFetch(ctx.baseUrl)
        if (res.status === 429) got429 = true
        if (res.status === 0) break
      }
      return { category: 'Security', name: 'rate-limiting', status: got429 ? 'PASS' : 'WARN', message: got429 ? 'Rate limiting active' : 'Could not trigger rate limit (may not be configured)', durationMs: 0, remediation: 'Ensure rate limiting is configured on production endpoints' }
    },
  },
]
