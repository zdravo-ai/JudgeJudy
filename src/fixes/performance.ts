import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { CheckResult, CheckContext } from '../types.js'
import type { FixHandler, FixAction } from './types.js'

export const performanceFixes: FixHandler[] = [
  {
    checkName: 'lighthouse-check',
    category: 'Performance',
    description: 'Create Lighthouse CI configuration',
    priority: 30,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const configs = ['lighthouserc.json', 'lighthouserc.js', '.lighthouserc.json']
      for (const c of configs) {
        if (existsSync(resolve(ctx.projectRoot, c))) return { checkName: 'lighthouse-check', description: `Already exists: ${c}`, applied: false, filesChanged: [] }
      }

      const content = JSON.stringify({
        ci: {
          collect: {
            url: ['http://localhost:3000'],
            startServerCommand: 'npm start',
            numberOfRuns: 3,
          },
          assert: {
            assertions: {
              'categories:performance': ['error', { minScore: 0.9 }],
              'categories:accessibility': ['error', { minScore: 0.9 }],
              'categories:best-practices': ['error', { minScore: 0.9 }],
              'categories:seo': ['error', { minScore: 0.9 }],
            },
          },
          upload: {
            target: 'temporary-public-storage',
          },
        },
      }, null, 2)

      writeFileSync(resolve(ctx.projectRoot, 'lighthouserc.json'), content, 'utf-8')
      return { checkName: 'lighthouse-check', description: 'Created Lighthouse CI config with performance budgets', applied: true, filesChanged: ['lighthouserc.json'] }
    },
  },
  {
    checkName: 'caching-headers',
    category: 'Performance',
    description: 'Create CDN/caching configuration',
    priority: 30,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const configs = ['vercel.json', 'netlify.toml', 'firebase.json', 'nginx.conf', '.htaccess']
      for (const c of configs) {
        if (existsSync(resolve(ctx.projectRoot, c))) return { checkName: 'caching-headers', description: `Config exists: ${c}`, applied: false, filesChanged: [] }
      }

      // Create vercel.json for Vercel deployments
      const vercelPath = resolve(ctx.projectRoot, 'vercel.json')
      const vercelConfig = JSON.stringify({
        headers: [
          {
            source: '/(.*)',
            headers: [
              { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
              { key: 'X-Content-Type-Options', value: 'nosniff' },
              { key: 'X-Frame-Options', value: 'DENY' },
              { key: 'X-XSS-Protection', value: '1; mode=block' },
            ],
          },
          {
            source: '/_next/static/(.*)',
            headers: [
              { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
            ],
          },
          {
            source: '/static/(.*)',
            headers: [
              { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
            ],
          },
        ],
      }, null, 2)

      writeFileSync(vercelPath, vercelConfig, 'utf-8')
      return { checkName: 'caching-headers', description: 'Created vercel.json with caching and security headers', applied: true, filesChanged: ['vercel.json'] }
    },
  },
  {
    checkName: 'image-optimization',
    category: 'Performance',
    description: 'Configure image optimization in framework config',
    priority: 20,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const nextConfigs = ['next.config.js', 'next.config.mjs', 'next.config.ts']
      for (const c of nextConfigs) {
        const fullPath = resolve(ctx.projectRoot, c)
        if (existsSync(fullPath)) {
          // Check if image optimization is already configured
          const { readFileSync } = await import('node:fs')
          const content = readFileSync(fullPath, 'utf-8')
          if (content.includes('images') || content.includes('unoptimized')) {
            return { checkName: 'image-optimization', description: 'Already configured in framework', applied: false, filesChanged: [] }
          }
          return { checkName: 'image-optimization', description: 'Framework config exists; manually add image optimization', applied: false, filesChanged: [] }
        }
      }
      return { checkName: 'image-optimization', description: 'No framework config detected', applied: false, filesChanged: [] }
    },
  },
]
