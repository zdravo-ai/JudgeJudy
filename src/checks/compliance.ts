import { existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import type { CheckDefinition, CheckContext } from '../types.js'
import { readJson } from '../utils.js'

export const complianceChecks: CheckDefinition[] = [
  {
    name: 'license-in-package',
    category: 'Compliance',
    description: 'package.json declares a license',
    severity: 'high',
    run: (ctx: CheckContext) => {
      const pkg = readJson(resolve(ctx.projectRoot, 'package.json'))
      if (!pkg) return { category: 'Compliance', name: 'license-in-package', status: 'SKIP', message: 'No package.json', durationMs: 0 }
      const hasLicense = !!pkg.license
      return { category: 'Compliance', name: 'license-in-package', status: hasLicense ? 'PASS' : 'FAIL', message: hasLicense ? String(pkg.license) : 'Not declared', durationMs: 0, remediation: 'Add "license": "MIT" to package.json' }
    },
  },
  {
    name: 'privacy-policy',
    category: 'Compliance',
    description: 'Privacy policy document exists (GDPR requirement)',
    severity: 'high',
    run: (ctx: CheckContext) => {
      const files = ['PRIVACY.md', 'PRIVACY.txt', 'PRIVACY.pdf', 'docs/PRIVACY.md']
      const found = files.some(f => existsSync(resolve(ctx.projectRoot, f)))
      return { category: 'Compliance', name: 'privacy-policy', status: found ? 'PASS' : 'WARN', message: found ? 'Found' : 'Not detected', durationMs: 0, remediation: 'Add a privacy policy if you handle user data' }
    },
  },
  {
    name: 'terms-of-service',
    category: 'Compliance',
    description: 'Terms of service document exists',
    severity: 'medium',
    run: (ctx: CheckContext) => {
      const files = ['TERMS.md', 'TERMS.txt', 'TERMS.pdf', 'docs/TERMS.md']
      const found = files.some(f => existsSync(resolve(ctx.projectRoot, f)))
      return { category: 'Compliance', name: 'terms-of-service', status: found ? 'PASS' : 'WARN', message: found ? 'Found' : 'Not detected', durationMs: 0, remediation: 'Add terms of service for public-facing applications' }
    },
  },
  {
    name: 'gdpr-data-deletion',
    category: 'Compliance',
    description: 'Data deletion mechanism exists',
    severity: 'high',
    run: async (ctx: CheckContext) => {
      const srcDir = resolve(ctx.projectRoot, 'src')
      if (!existsSync(srcDir)) return { category: 'Compliance', name: 'gdpr-data-deletion', status: 'SKIP', message: 'No src directory to scan', durationMs: 0 }

      let hasDeletionEndpoint = false
      function scan(dir: string) {
        try {
          for (const entry of readdirSync(dir, { withFileTypes: true })) {
            const full = resolve(dir, entry.name)
            if (entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules') scan(full)
            else if (/delete|gdpr|data-deletion|data-subject/i.test(entry.name)) hasDeletionEndpoint = true
          }
        } catch { /* skip */ }
      }
      scan(srcDir)

      return { category: 'Compliance', name: 'gdpr-data-deletion', status: hasDeletionEndpoint ? 'PASS' : 'WARN', message: hasDeletionEndpoint ? 'Data deletion mechanism found' : 'Not detected', durationMs: 0, remediation: 'Implement a data deletion flow for GDPR Article 17 compliance' }
    },
  },
  {
    name: 'data-retention-policy',
    category: 'Compliance',
    description: 'Data retention limits are documented',
    severity: 'medium',
    run: (ctx: CheckContext) => {
      const docs = ['docs/DATA_RETENTION.md', 'DATA_RETENTION.md', 'PRIVACY.md']
      const found = docs.some(f => existsSync(resolve(ctx.projectRoot, f)))
      return { category: 'Compliance', name: 'data-retention-policy', status: found ? 'PASS' : 'WARN', message: found ? 'Documented' : 'Not documented', durationMs: 0, remediation: 'Document your data retention policy' }
    },
  },
  {
    name: 'audit-logging',
    category: 'Compliance',
    description: 'Audit logging is implemented',
    severity: 'high',
    run: async (ctx: CheckContext) => {
      const srcDir = resolve(ctx.projectRoot, 'src')
      if (!existsSync(srcDir)) return { category: 'Compliance', name: 'audit-logging', status: 'SKIP', message: 'No src directory', durationMs: 0 }

      let hasAudit = false
      function scan(dir: string) {
        try {
          for (const entry of readdirSync(dir, { withFileTypes: true })) {
            const full = resolve(dir, entry.name)
            if (entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules') scan(full)
            else if (/audit/i.test(entry.name)) hasAudit = true
          }
        } catch { /* skip */ }
      }
      scan(srcDir)

      return { category: 'Compliance', name: 'audit-logging', status: hasAudit ? 'PASS' : 'WARN', message: hasAudit ? 'Audit-related files found' : 'Not detected', durationMs: 0, remediation: 'Implement audit logging for sensitive operations' }
    },
  },
  {
    name: 'user-consent-mechanism',
    category: 'Compliance',
    description: 'User consent mechanism exists (GDPR Art. 7)',
    severity: 'high',
    run: async (ctx: CheckContext) => {
      const srcDir = resolve(ctx.projectRoot, 'src')
      if (!existsSync(srcDir)) return { category: 'Compliance', name: 'user-consent-mechanism', status: 'SKIP', message: 'No src directory', durationMs: 0 }

      let hasConsent = false
      function scan(dir: string) {
        try {
          for (const entry of readdirSync(dir, { withFileTypes: true })) {
            const full = resolve(dir, entry.name)
            if (entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules') scan(full)
            else if (/consent|cookie|gdpr/i.test(entry.name)) hasConsent = true
          }
        } catch { /* skip */ }
      }
      scan(srcDir)

      return { category: 'Compliance', name: 'user-consent-mechanism', status: hasConsent ? 'PASS' : 'WARN', message: hasConsent ? 'Consent mechanism found' : 'Not detected', durationMs: 0, remediation: 'Implement user consent for data processing' }
    },
  },
  {
    name: 'accessibility-statement',
    category: 'Compliance',
    description: 'Accessibility statement is present',
    severity: 'low',
    run: (ctx: CheckContext) => {
      const files = ['ACCESSIBILITY.md', 'docs/ACCESSIBILITY.md']
      const found = files.some(f => existsSync(resolve(ctx.projectRoot, f)))
      return { category: 'Compliance', name: 'accessibility-statement', status: found ? 'PASS' : 'WARN', message: found ? 'Found' : 'Not detected', durationMs: 0, remediation: 'Add an accessibility statement for WCAG compliance' }
    },
  },
]
