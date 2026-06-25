import type { ReporterDefinition } from '../types.js'
import { textReporter } from './text.js'
import { jsonReporter } from './json.js'
import { htmlReporter } from './html.js'
import { markdownReporter } from './markdown.js'
import { githubActionsReporter } from './github-actions.js'

export const builtinReporters: Record<string, ReporterDefinition> = {
  text: textReporter,
  json: jsonReporter,
  html: htmlReporter,
  markdown: markdownReporter,
  'github-actions': githubActionsReporter,
}

export function getReporter(name: string): ReporterDefinition | undefined {
  return builtinReporters[name]
}
