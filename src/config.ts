import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { JudgeConfig } from './types.js'
import { detectProjectName, readJson } from './utils.js'

const CONFIG_FILES = [
  'judy.config.json',
  'judy.config.jsonc',
  '.judyrc',
  '.judyrc.json',
]

const DEFAULT_CONFIG: JudgeConfig = {
  reporter: {
    format: ['text'],
    outputDir: './judy-reports',
  },
  threshold: {
    minScore: 80,
    maxFailures: 0,
    maxWarnings: 10,
  },
  loop: {
    delayMs: 30000,
    maxIterations: 100,
    untilPass: false,
  },
}

export function loadConfig(rootDir: string): JudgeConfig {
  let config: JudgeConfig = { ...DEFAULT_CONFIG }

  for (const filename of CONFIG_FILES) {
    const fullPath = resolve(rootDir, filename)
    if (existsSync(fullPath)) {
      try {
        const raw = readFileSync(fullPath, 'utf-8')
        const parsed = JSON.parse(raw) as JudgeConfig
        config = deepMerge(config, parsed)
      } catch {
        // skip invalid config files
      }
      break
    }
  }

  config.projectName = config.projectName || detectProjectName(rootDir)
  config.rootDir = rootDir

  return config
}

export function mergeConfigs(cli: Partial<JudgeConfig>, file: JudgeConfig): JudgeConfig {
  return deepMerge(file, cli)
}

function deepMerge<T extends Record<string, any>>(target: T, source: Partial<T>): T {
  const result = { ...target }
  for (const key of Object.keys(source as object)) {
    const k = key as keyof T
    if (source[k] && typeof source[k] === 'object' && !Array.isArray(source[k])) {
      result[k] = deepMerge(
        (result[k] as Record<string, any>) || {} as any,
        source[k] as Record<string, any>
      ) as T[keyof T]
    } else {
      result[k] = source[k] !== undefined ? source[k] : result[k]
    }
  }
  return result
}
