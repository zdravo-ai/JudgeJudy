import type { FixHandler } from './types.js'
import { infrastructureFixes } from './infrastructure.js'
import { securityFixes } from './security.js'
import { governanceFixes } from './governance.js'
import { complianceFixes } from './compliance.js'
import { documentationFixes } from './documentation.js'
import { dependencyFixes } from './dependencies.js'
import { performanceFixes } from './performance.js'

export const allFixes: FixHandler[] = [
  ...infrastructureFixes,
  ...securityFixes,
  ...governanceFixes,
  ...complianceFixes,
  ...documentationFixes,
  ...dependencyFixes,
  ...performanceFixes,
]

export { infrastructureFixes } from './infrastructure.js'
export { securityFixes } from './security.js'
export { governanceFixes } from './governance.js'
export { complianceFixes } from './compliance.js'
export { documentationFixes } from './documentation.js'
export { dependencyFixes } from './dependencies.js'
export { performanceFixes } from './performance.js'
