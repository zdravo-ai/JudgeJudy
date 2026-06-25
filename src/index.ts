#!/usr/bin/env node

import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { program } from 'commander'
import { loadConfig, mergeConfigs } from './config.js'
import { JudgeEngine } from './engine.js'
import { FixerEngine } from './fixes/engine.js'
import { getReporter } from './reporters/index.js'
import type { JudgeConfig } from './types.js'

const pkg = { version: '1.0.0', description: 'Production readiness validation engine' }

program
  .name('judge-judy')
  .description(pkg.description)
  .version(pkg.version)
  .argument('[directory]', 'Project root directory to judge', '.')
  .option('-u, --base-url <url>', 'Base URL for HTTP endpoint checks')
  .option('-c, --config <path>', 'Path to custom config file')
  .option('-f, --format <formats...>', 'Output formats (text, json, html, markdown, github-actions)', ['text'])
  .option('-o, --output-dir <dir>', 'Output directory for reports', './judy-reports')
  .option('-C, --categories <items...>', 'Only run specific categories')
  .option('-L, --loop', 'Run in loop mode, re-checking every N ms')
  .option('-d, --delay <ms>', 'Loop delay in milliseconds', '30000')
  .option('-U, --until-pass', 'Loop until all checks pass')
  .option('-t, --threshold <score>', 'Minimum passing score (0-100)', '80')
  .option('--max-failures <n>', 'Maximum allowed failures', '0')
  .option('--json', 'Shortcut for JSON output')
  .option('--open', 'Open HTML report in browser')
  .option('--auto-fix', 'Automatically fix detected issues between iterations')
  .option('--fix', 'Shortcut for --auto-fix')
  .action(main)

async function main(directory: string, options: Record<string, any>) {
  const rootDir = resolve(process.cwd(), directory)

  if (!existsSync(rootDir)) {
    console.error(`Error: Directory not found: ${rootDir}`)
    process.exit(1)
  }

  const fileConfig = loadConfig(rootDir)

  // Merge custom config if provided
  let customConfig: Record<string, unknown> = {}
  if (options.config) {
    try {
      const raw = readFileSync(resolve(process.cwd(), options.config), 'utf-8')
      customConfig = JSON.parse(raw)
    } catch (err) {
      console.error(`Error reading config: ${err}`)
      process.exit(1)
    }
  }

  const cliConfig: Partial<JudgeConfig> = {
    rootDir,
    baseUrl: options.baseUrl,
    categories: options.categories,
    reporter: {
      format: options.json ? ['json'] : options.format,
      outputDir: options.outputDir,
      openReport: options.open,
    },
    threshold: {
      minScore: parseInt(options.threshold, 10) || 80,
      maxFailures: parseInt(options.maxFailures, 10) || 0,
      maxWarnings: 10,
    },
    loop: {
      delayMs: parseInt(options.delay, 10) || 30000,
      maxIterations: 100,
      untilPass: options.untilPass,
    },
  }

  const config = mergeConfigs(cliConfig, { ...fileConfig, ...customConfig } as JudgeConfig)
  const shouldLoop = options.loop || options.untilPass
  const maxIterations = shouldLoop ? 100 : 1
  const delayMs = config.loop?.delayMs || 30000
  const autoFix = options.autoFix || options.fix
  const fixer = autoFix ? new FixerEngine() : null

  for (let iteration = 1; iteration <= maxIterations; iteration++) {
    if (iteration > 1) {
      console.log(`\n🔄 Iteration ${iteration}/${maxIterations}${autoFix ? ' (attempting fixes after check)' : ''}...`)
    }

    const engine = new JudgeEngine(config)
    const report = await engine.run()
    const formats = options.json ? ['json'] : (config.reporter?.format || ['text'])

    for (const format of formats) {
      const r = getReporter(format)
      if (!r) continue

      const output = await r.render(report)
      if (format === 'text') {
        console.log(output)
      } else {
        const outputDir = resolve(process.cwd(), config.reporter?.outputDir || './judy-reports')
        if (!existsSync(outputDir)) mkdirSync(outputDir, { recursive: true })
        const filename = `${report.projectName}-${report.timestamp.replace(/[:.]/g, '-')}${r.fileExtension}`
        writeFileSync(resolve(outputDir, filename), output, 'utf-8')
        console.log(`  📝 Written: ${filename}`)
      }
    }

    if (report.verdict === 'PRODUCTION_READY') {
      console.log('\n🎉 Production ready! All checks passed.')
      process.exit(0)
    }

    // Auto-fix: apply fixes for failures and warnings
    if (autoFix && fixer && iteration < maxIterations) {
      const ctx = { projectRoot: rootDir, baseUrl: config.baseUrl, config: config as unknown as Record<string, unknown>, shared: new Map(), iteration }
      const actions = await fixer.fixAll(report.results, ctx)
      const fixed = actions.filter(a => a.applied)
      const failed = actions.filter(a => !a.applied)

      if (fixed.length > 0) {
        console.log(`\n🔧 Applied ${fixed.length} fix(es):`)
        for (const action of fixed) {
          console.log(`   ✅ ${action.description}`)
          for (const file of action.filesChanged) {
            console.log(`      📄 ${file}`)
          }
        }
      }
      if (failed.length > 0) {
        for (const action of failed) {
          if (action.error) console.log(`   ⏭️  ${action.description}: ${action.error}`)
        }
      }

      if (fixed.length === 0 && failed.length === 0) {
        console.log('\n⚠️  No auto-fixable issues found. Manual fixes required for remaining items.')
      }

      // Wait before next iteration
      if (iteration < maxIterations - 1) {
        console.log(`\n⏳ Waiting ${delayMs}ms before re-checking...`)
        await new Promise(r => setTimeout(r, delayMs))
      }
    } else if (shouldLoop && iteration < maxIterations) {
      // Loop mode without auto-fix
      console.log(`\n⏳ Waiting ${delayMs}ms before re-checking...`)
      await new Promise(r => setTimeout(r, delayMs))
    }

    if (!shouldLoop || iteration >= maxIterations) {
      if (shouldLoop) {
        console.log(`\n⚠️  Max iterations (${maxIterations}) reached. Not yet production-ready.`)
        console.log(`   Fix ${report.summary.failed} failure(s) and ${report.summary.warnings} warning(s), then re-run.`)
      }
      process.exit(report.summary.failed > 0 ? 1 : 0)
    }
  }
}

program.parseAsync(process.argv).catch(err => {
  console.error('Judge Judy crashed:', err instanceof Error ? err.message : String(err))
  process.exit(2)
})
