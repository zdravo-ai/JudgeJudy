import { createHash } from 'node:crypto'
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { resolve, sep as pathSep } from 'node:path'

export function hashString(input: string): string {
  return createHash('sha256').update(input).digest('hex').slice(0, 12)
}

export function readJson(path: string): Record<string, unknown> | null {
  try {
    return JSON.parse(readFileSync(path, 'utf-8')) as Record<string, unknown>
  } catch {
    return null
  }
}

export function detectProjectName(root: string): string {
  const pkg = readJson(resolve(root, 'package.json'))
  if (pkg?.name) return String(pkg.name)
  return root.split(/[\\/]/).pop() || 'unknown'
}

export function tryFetch(url: string, options?: RequestInit): Promise<{ ok: boolean; status: number; body: any; headers: Record<string, string> }> {
  return fetch(url, {
    ...options,
    signal: AbortSignal.timeout(5000),
  })
    .then(async (res) => {
      const body = await res.json().catch(() => null)
      const headers: Record<string, string> = {}
      res.headers.forEach((v, k) => { headers[k] = v })
      return { ok: res.ok, status: res.status, body, headers }
    })
    .catch(() => ({ ok: false, status: 0, body: null, headers: {} }))
}

export function tryHealth(url: string): Promise<{ ok: boolean; latency: number }> {
  const start = Date.now()
  return fetch(url, { signal: AbortSignal.timeout(5000) })
    .then(r => ({ ok: r.ok, latency: Date.now() - start }))
    .catch(() => ({ ok: false, latency: Date.now() - start }))
}

export function findFiles(root: string, namePattern: RegExp, maxDepth = 5): string[] {
  const results: string[] = []
  function walk(dir: string, depth: number) {
    if (depth > maxDepth) return
    let entries: string[]
    try { entries = readdirSync(dir) } catch { return }
    for (const entry of entries) {
      const full = resolve(dir, entry)
      try {
        const s = statSync(full)
        if (s.isDirectory()) {
          if (!entry.startsWith('node_modules') && !entry.startsWith('.')) {
            walk(full, depth + 1)
          }
        } else if (namePattern.test(entry)) {
          results.push(full)
        }
      } catch { /* skip */ }
    }
  }
  walk(root, 0)
  return results
}
