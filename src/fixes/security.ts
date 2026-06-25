import { existsSync, mkdirSync, writeFileSync, appendFileSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { CheckResult, CheckContext } from '../types.js'
import type { FixHandler, FixAction } from './types.js'

export const securityFixes: FixHandler[] = [
  {
    checkName: 'gitignore-has-env',
    category: 'Security',
    description: 'Add .env to .gitignore',
    priority: 90,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const gitignorePath = resolve(ctx.projectRoot, '.gitignore')
      if (!existsSync(gitignorePath)) {
        writeFileSync(gitignorePath, '.env\n.env.local\n.env.production\n', 'utf-8')
        return { checkName: 'gitignore-has-env', description: 'Created .gitignore with .env exclusion', applied: true, filesChanged: ['.gitignore'] }
      }
      const content = readFileSync(gitignorePath, 'utf-8')
      if (!content.includes('.env')) {
        appendFileSync(gitignorePath, '\n# Environment variables (secrets)\n.env\n.env.local\n.env.production\n.env.development\n')
        return { checkName: 'gitignore-has-env', description: 'Appended .env to .gitignore', applied: true, filesChanged: ['.gitignore'] }
      }
      return { checkName: 'gitignore-has-env', description: '.env already in .gitignore', applied: false, filesChanged: [] }
    },
  },
  {
    checkName: 'env-example-exists',
    category: 'Security',
    description: 'Create comprehensive .env.example',
    priority: 60,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const envPath = resolve(ctx.projectRoot, '.env.example')
      if (existsSync(envPath)) return { checkName: 'env-example-exists', description: '.env.example already exists', applied: false, filesChanged: [] }

      const content = `# Application
NODE_ENV=development
PORT=3000
HOST=localhost

# Authentication
# Generate with: openssl rand -hex 32
AUTH_SECRET=change-me-to-a-random-string
JWT_SECRET=change-me-to-another-random-string

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/dbname

# API Keys (fill in with your credentials)
API_KEY=
API_SECRET=

# External Services
# REDIS_URL=redis://localhost:6379
# S3_BUCKET=my-bucket
# S3_REGION=us-east-1

# Logging
LOG_LEVEL=debug
LOG_FORMAT=pretty

# Optional: Feature flags
# FEATURE_NEW_PAYFLOW=true
# FEATURE_DARK_MODE=false
`
      writeFileSync(envPath, content, 'utf-8')
      return { checkName: 'env-example-exists', description: 'Created .env.example with documented variables', applied: true, filesChanged: ['.env.example'] }
    },
  },
  {
    checkName: 'pre-commit-hook',
    category: 'Security',
    description: 'Install Husky with pre-commit hook',
    priority: 50,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const huskyDir = resolve(ctx.projectRoot, '.husky')
      const preCommitPath = resolve(huskyDir, 'pre-commit')
      if (existsSync(preCommitPath)) return { checkName: 'pre-commit-hook', description: 'Pre-commit hook already installed', applied: false, filesChanged: [] }

      if (!existsSync(huskyDir)) mkdirSync(huskyDir, { recursive: true })

      // Create pre-commit hook
      const preCommitContent = `#!/usr/bin/env sh
. "$(dirname "$0")/_/husky.sh"

# Lint staged files
npx lint-staged --allow-empty 2>/dev/null || npx eslint . --fix 2>/dev/null || true

# Run type check
npx tsc --noEmit --skipLibCheck 2>/dev/null || true

# Prevent committing .env files
if git diff --cached --name-only | grep -q '^.env$'; then
  echo "ERROR: Attempting to commit .env file!"
  exit 1
fi
`
      writeFileSync(preCommitPath, preCommitContent, 'utf-8')

      // Make executable on Unix
      try {
        const { chmodSync } = await import('node:fs')
        chmodSync(preCommitPath, 0o755)
      } catch { /* Windows: chmod not available */ }

      return { checkName: 'pre-commit-hook', description: 'Created .husky/pre-commit hook', applied: true, filesChanged: ['.husky/pre-commit'] }
    },
  },
  {
    checkName: 'dependencies-audit',
    category: 'Security',
    description: 'Update unstable pre-1.0 dependencies to stable versions in package.json',
    priority: 30,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const pkgPath = resolve(ctx.projectRoot, 'package.json')
      if (!existsSync(pkgPath)) return { checkName: 'dependencies-audit', description: 'No package.json', applied: false, filesChanged: [] }

      const { readJson } = await import('../utils.js')
      const pkg = readJson(pkgPath)
      if (!pkg) return { checkName: 'dependencies-audit', description: 'Cannot read package.json', applied: false, filesChanged: [] }

      const deps = pkg.dependencies as Record<string, string> || {}
      const devDeps = pkg.devDependencies as Record<string, string> || {}
      let changed = false

      for (const section of [deps, devDeps]) {
        for (const [name, version] of Object.entries(section)) {
          const match = version.match(/(\d+)\.(\d+)\.(\d+)/)
          if (match && parseInt(match[1], 10) === 0) {
            // Bump to 1.0.0 or later if it's a well-known stable package
            const knownStable: Record<string, string> = {
              'typescript': '^5.5.0',
              'eslint': '^8.57.0',
              'prettier': '^3.3.0',
              'vitest': '^1.6.0',
              'chalk': '^5.3.0',
              'commander': '^12.1.0',
              'ora': '^8.1.0',
            }
            if (knownStable[name]) {
              section[name] = knownStable[name]
              changed = true
            }
          }
        }
      }

      if (!changed) return { checkName: 'dependencies-audit', description: 'All deps at stable versions or no known stable versions to suggest', applied: false, filesChanged: [] }

      // Write updated package.json with indentation preserved
      const { readFileSync, writeFileSync: write } = await import('node:fs')
      const raw = readFileSync(pkgPath, 'utf-8')
      const indent = raw.match(/^\s+/m)?.[0] || '  '
      pkg.dependencies = deps
      pkg.devDependencies = devDeps
      write(pkgPath, JSON.stringify(pkg, null, indent === '\t' ? '\t' : 2) + '\n', 'utf-8')

      return { checkName: 'dependencies-audit', description: 'Updated unstable deps to stable versions', applied: true, filesChanged: ['package.json'] }
    },
  },
]
