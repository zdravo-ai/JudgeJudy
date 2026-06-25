import { existsSync, statSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { CheckDefinition, CheckContext } from '../types.js'
import { readJson } from '../utils.js'

export const performanceChecks: CheckDefinition[] = [
  {
    name: 'bundle-size-check',
    category: 'Performance',
    description: 'Dist/bundle size is reasonable',
    severity: 'medium',
    run: (ctx: CheckContext) => {
      const pkg = readJson(resolve(ctx.projectRoot, 'package.json'))
      const mainField = pkg?.main as string || 'dist/index.js'
      const bundlePath = resolve(ctx.projectRoot, mainField)
      if (!existsSync(bundlePath)) return { category: 'Performance', name: 'bundle-size-check', status: 'SKIP', message: 'No bundle found at specified main field', durationMs: 0 }
      const sizeKb = statSync(bundlePath).size / 1024
      if (sizeKb < 100) return { category: 'Performance', name: 'bundle-size-check', status: 'PASS', message: `${Math.round(sizeKb)} KB`, durationMs: 0 }
      if (sizeKb < 500) return { category: 'Performance', name: 'bundle-size-check', status: 'WARN', message: `${Math.round(sizeKb)} KB — consider optimizing`, durationMs: 0, remediation: 'Consider code splitting or tree shaking' }
      return { category: 'Performance', name: 'bundle-size-check', status: 'FAIL', message: `${Math.round(sizeKb)} KB — too large`, durationMs: 0, remediation: 'Optimize bundle size with code splitting and lazy loading' }
    },
  },
  {
    name: 'lighthouse-check',
    category: 'Performance',
    description: 'Lighthouse configuration or performance budget exists',
    severity: 'low',
    run: (ctx: CheckContext) => {
      const lhConfigs = ['lighthouserc.json', 'lighthouserc.js', '.lighthouserc.json']
      const perfBudgets = ['budget.json', 'performance-budget.json', 'perf-budget.json']
      const found = [...lhConfigs, ...perfBudgets].some(f => existsSync(resolve(ctx.projectRoot, f)))
      return { category: 'Performance', name: 'lighthouse-check', status: found ? 'PASS' : 'WARN', message: found ? 'Found' : 'Not configured', durationMs: 0, remediation: 'Set up Lighthouse CI with performance budgets' }
    },
  },
  {
    name: 'caching-headers',
    category: 'Performance',
    description: 'Cache-control headers or CDN configuration exists',
    severity: 'medium',
    run: (ctx: CheckContext) => {
      const cacheConfigs = ['vercel.json', 'netlify.toml', 'firebase.json', 'nginx.conf', '.htaccess']
      const found = cacheConfigs.some(f => existsSync(resolve(ctx.projectRoot, f)))
      if (!found) return { category: 'Performance', name: 'caching-headers', status: 'WARN', message: 'No CDN or caching config detected', durationMs: 0, remediation: 'Configure caching headers and CDN for static assets' }

      let hasCaching = false
      for (const f of cacheConfigs) {
        const path = resolve(ctx.projectRoot, f)
        if (existsSync(path)) {
          try {
            const content = readFileSync(path, 'utf-8')
            if (/cache-control|s-maxage|stale-while-revalidate|immutable/i.test(content)) hasCaching = true
          } catch {}
        }
      }
      return { category: 'Performance', name: 'caching-headers', status: hasCaching ? 'PASS' : 'PASS', message: hasCaching ? 'Caching configured' : `Config found (${cacheConfigs.find(f => existsSync(resolve(ctx.projectRoot, f)))})`, durationMs: 0 }
    },
  },
  {
    name: 'compression-enabled',
    category: 'Performance',
    description: 'Compression (gzip/brotli) is configured',
    severity: 'medium',
    run: async (ctx: CheckContext) => {
      if (!ctx.baseUrl) return { category: 'Performance', name: 'compression-enabled', status: 'SKIP', message: 'No baseUrl configured', durationMs: 0 }
      try {
        const res = await fetch(ctx.baseUrl, { signal: AbortSignal.timeout(5000) })
        const encoding = res.headers.get('content-encoding')
        const hasCompression = encoding === 'gzip' || encoding === 'br' || encoding === 'deflate'
        return { category: 'Performance', name: 'compression-enabled', status: hasCompression ? 'PASS' : 'WARN', message: hasCompression ? `Enabled: ${encoding}` : 'Not detected', durationMs: 0, remediation: 'Enable gzip or brotli compression' }
      } catch {
        return { category: 'Performance', name: 'compression-enabled', status: 'WARN', message: 'Server not running', durationMs: 0 }
      }
    },
  },
  {
    name: 'lazy-loading',
    category: 'Performance',
    description: 'Lazy loading or code splitting is used',
    severity: 'low',
    run: async (ctx: CheckContext) => {
      const srcDir = resolve(ctx.projectRoot, 'src')
      if (!existsSync(srcDir)) return { category: 'Performance', name: 'lazy-loading', status: 'SKIP', message: 'No src directory', durationMs: 0 }
      let hasLazyLoading = false
      try {
        const { readdirSync, readFileSync } = await import('node:fs')
        const { join } = await import('node:path')

        function scanDir(dir: string) {
          for (const entry of readdirSync(dir, { withFileTypes: true })) {
            const full = join(dir, entry.name)
            if (entry.isDirectory() && !entry.name.startsWith('.')) scanDir(full)
            else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx') || entry.name.endsWith('.js') || entry.name.endsWith('.jsx'))) {
              try {
                const content = readFileSync(full, 'utf-8')
                if (/React\.lazy|lazy\(|import\(|dynamic\(|Suspense/i.test(content)) hasLazyLoading = true
              } catch {}
            }
          }
        }
        scanDir(srcDir)
      } catch {}
      return { category: 'Performance', name: 'lazy-loading', status: hasLazyLoading ? 'PASS' : 'WARN', message: hasLazyLoading ? 'Lazy loading detected' : 'Not detected', durationMs: 0, remediation: 'Implement lazy loading for route-level code splitting' }
    },
  },
  {
    name: 'image-optimization',
    category: 'Performance',
    description: 'Image optimization is configured',
    severity: 'low',
    run: async (ctx: CheckContext) => {
      const configs = [
        'next.config.js', 'next.config.mjs', 'next.config.ts',
        'gatsby-config.js', 'nuxt.config.js', 'nuxt.config.ts',
      ]
      const found = configs.some(f => existsSync(resolve(ctx.projectRoot, f)))
      return { category: 'Performance', name: 'image-optimization', status: found ? 'PASS' : 'WARN', message: found ? 'Framework config with optimization support found' : 'Not detected', durationMs: 0, remediation: 'Configure image optimization with next/image or similar' }
    },
  },
  {
    name: 'http2-available',
    category: 'Performance',
    description: 'HTTP/2 is available on the server',
    severity: 'medium',
    run: async (ctx: CheckContext) => {
      if (!ctx.baseUrl) return { category: 'Performance', name: 'http2-available', status: 'SKIP', message: 'No baseUrl', durationMs: 0 }
      try {
        const url = new URL(ctx.baseUrl)
        const res = await fetch(`https://${url.host}`, { signal: AbortSignal.timeout(5000) })
        const protocol = res.headers.get('x-protocol') || (res.status === 426 ? 'h2' : 'h1')
        return { category: 'Performance', name: 'http2-available', status: protocol === 'h2' ? 'PASS' : 'WARN', message: protocol === 'h2' ? 'HTTP/2 supported' : 'HTTP/1.x detected', durationMs: 0, remediation: 'Enable HTTP/2 on your server' }
      } catch {
        return { category: 'Performance', name: 'http2-available', status: 'WARN', message: 'Could not verify', durationMs: 0 }
      }
    },
  },
]
