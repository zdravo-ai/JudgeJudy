/** A single check result */
export interface CheckResult {
  category: string
  name: string
  status: 'PASS' | 'FAIL' | 'WARN' | 'SKIP'
  message: string
  durationMs: number
  remediation?: string
  docsUrl?: string
}

/** A check function that returns a result */
export type CheckFn = (ctx: CheckContext) => Promise<CheckResult> | CheckResult

/** Context passed to every check */
export interface CheckContext {
  /** Root directory of the project being judged */
  projectRoot: string
  /** Base URL if a server is running */
  baseUrl?: string
  /** Arbitrary config values from judy.config */
  config: Record<string, unknown>
  /** Shared state across checks (e.g. cached fetch results) */
  shared: Map<string, unknown>
  /** Current iteration if in loop mode */
  iteration: number
}

/** A registered check definition */
export interface CheckDefinition {
  name: string
  category: string
  description: string
  severity: 'critical' | 'high' | 'medium' | 'low'
  run: CheckFn
  /** Optional: only run this check if the condition is met */
  if?: (ctx: CheckContext) => boolean | Promise<boolean>
}

/** Reporter function signature */
export type ReporterFn = (report: JudgeReport) => string | Promise<string>

/** Reporter definition */
export interface ReporterDefinition {
  name: string
  description: string
  fileExtension: string
  render: ReporterFn
}

/** Configuration loaded from judy.config.* or defaults */
export interface JudgeConfig {
  /** Project name (auto-detected from package.json if available) */
  projectName?: string
  /** Base URL for HTTP checks */
  baseUrl?: string
  /** Root directory to scan */
  rootDir?: string
  /** Categories to run (empty = all) */
  categories?: string[]
  /** Category-specific configuration */
  categoryConfig?: Record<string, Record<string, unknown>>
  /** Reporter configuration */
  reporter?: {
    format?: ('text' | 'json' | 'html' | 'markdown' | 'github-actions')[]
    outputDir?: string
    openReport?: boolean
  }
  /** Threshold for passing */
  threshold?: {
    minScore?: number
    maxFailures?: number
    maxWarnings?: number
  }
  /** Paths to custom check modules */
  plugins?: string[]
  /** Check overrides */
  overrides?: Record<string, {
    severity?: string
    enabled?: boolean
    config?: Record<string, unknown>
  }>
  /** Files/patterns to ignore */
  ignore?: string[]
  /** Loop mode defaults */
  loop?: {
    delayMs?: number
    maxIterations?: number
    untilPass?: boolean
  }
}

/** Final compiled report */
export interface JudgeReport {
  projectName: string
  version: string
  timestamp: string
  durationMs: number
  config: JudgeConfig
  results: CheckResult[]
  summary: {
    total: number
    passed: number
    failed: number
    warnings: number
    skipped: number
    score: number
  }
  verdict: 'PRODUCTION_READY' | 'NEEDS_WORK' | 'BLOCKED'
  blockedBy: string[]
  failures: CheckResult[]
}
