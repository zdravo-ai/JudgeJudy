import type { CheckDefinition } from '../types.js'
import { infrastructureChecks } from './infrastructure.js'
import { securityChecks } from './security.js'
import { governanceChecks } from './governance.js'
import { complianceChecks } from './compliance.js'
import { documentationChecks } from './documentation.js'
import { dependencyChecks } from './dependencies.js'
import { performanceChecks } from './performance.js'

/**
 * All built-in check definitions registered by category.
 * Plugins can add additional checks at runtime.
 */
export const builtinChecks: CheckDefinition[] = [
  ...infrastructureChecks,
  ...securityChecks,
  ...governanceChecks,
  ...complianceChecks,
  ...documentationChecks,
  ...dependencyChecks,
  ...performanceChecks,
]

/** Group checks by category for display */
export function groupByCategory(checks: CheckDefinition[]): Map<string, CheckDefinition[]> {
  const groups = new Map<string, CheckDefinition[]>()
  for (const check of checks) {
    const existing = groups.get(check.category) || []
    existing.push(check)
    groups.set(check.category, existing)
  }
  return groups
}
