import type { CheckResult, CheckContext } from '../types.js'
import type { FixAction, FixHandler } from './types.js'
import { allFixes } from './index.js'

export class FixerEngine {
  private fixes: FixHandler[]

  constructor(customFixes: FixHandler[] = []) {
    this.fixes = [...allFixes, ...customFixes]
  }

  /** Find the right fix for a check result and apply it */
  async fix(result: CheckResult, ctx: CheckContext): Promise<FixAction | null> {
    // Only fix FAIL and WARN
    if (result.status !== 'FAIL' && result.status !== 'WARN') return null

    const handler = this.fixes.find(f => f.checkName === result.name)
    if (!handler) return null

    try {
      const action = await handler.fix(result, ctx)
      return action
    } catch (err) {
      return {
        checkName: result.name,
        description: `Failed to apply fix: ${err instanceof Error ? err.message : String(err)}`,
        applied: false,
        filesChanged: [],
        error: err instanceof Error ? err.message : String(err),
      }
    }
  }

  /** Apply all available fixes for a set of results. Returns actions taken. */
  async fixAll(results: CheckResult[], ctx: CheckContext): Promise<FixAction[]> {
    const actions: FixAction[] = []

    // Sort by priority descending so most important fixes run first
    const fixable = results
      .filter(r => r.status === 'FAIL' || r.status === 'WARN')
      .sort((a, b) => {
        const aHandler = this.fixes.find(f => f.checkName === a.name)
        const bHandler = this.fixes.find(f => f.checkName === b.name)
        return (bHandler?.priority || 0) - (aHandler?.priority || 0)
      })

    for (const result of fixable) {
      const action = await this.fix(result, ctx)
      if (action) actions.push(action)
    }

    return actions
  }
}
