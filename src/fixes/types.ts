import type { CheckResult, CheckContext } from '../types.js'

/** What a single fix action produces */
export interface FixAction {
  /** Unique name matching the check it fixes */
  checkName: string
  /** Human-readable description */
  description: string
  /** Whether the fix was applied */
  applied: boolean
  /** File path(s) created or modified */
  filesChanged: string[]
  /** Error message if the fix failed */
  error?: string
}

/** A fix handler knows how to fix one specific check failure */
export interface FixHandler {
  /** Must match a CheckDefinition.name */
  checkName: string
  /** What category this fix belongs to */
  category: string
  /** Human description */
  description: string
  /** Priority: higher number = fix first */
  priority: number
  /** Apply the fix. Return true if something changed. */
  fix: (result: CheckResult, ctx: CheckContext) => Promise<FixAction>
}
