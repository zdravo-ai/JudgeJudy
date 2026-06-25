import { existsSync, mkdirSync, writeFileSync, appendFileSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { CheckResult, CheckContext } from '../types.js'
import type { FixHandler, FixAction } from './types.js'
import { readJson } from '../utils.js'

export const infrastructureFixes: FixHandler[] = [
  {
    checkName: 'dockerfile-exists',
    category: 'Infrastructure',
    description: 'Create a production-grade Dockerfile with multi-stage build',
    priority: 30,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const dockerfile = resolve(ctx.projectRoot, 'Dockerfile')
      if (existsSync(dockerfile)) return { checkName: 'dockerfile-exists', description: 'Dockerfile already exists', applied: false, filesChanged: [] }

      const pkg = readJson(resolve(ctx.projectRoot, 'package.json'))
      const buildCmd = pkg?.scripts && (pkg.scripts as Record<string, string>).build ? 'RUN npm run build' : ''
      const startCmd = pkg?.scripts && (pkg.scripts as Record<string, string>).start ? 'CMD ["npm", "start"]' : 'CMD ["node", "dist/index.js"]'

      const content = `# Multi-stage Docker build
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
${buildCmd}

FROM node:20-alpine AS runner
WORKDIR /app
RUN addgroup --system --gid 1001 app && adduser --system --uid 1001 app
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package*.json ./
USER app
EXPOSE 3000
ENV NODE_ENV=production
${startCmd}
`
      writeFileSync(dockerfile, content, 'utf-8')
      return { checkName: 'dockerfile-exists', description: 'Created production Dockerfile', applied: true, filesChanged: ['Dockerfile'] }
    },
  },
  {
    checkName: 'ci-config-exists',
    category: 'Infrastructure',
    description: 'Create GitHub Actions CI workflow',
    priority: 40,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const ghDir = resolve(ctx.projectRoot, '.github/workflows')
      const workflowPath = resolve(ghDir, 'ci.yml')
      if (existsSync(workflowPath)) return { checkName: 'ci-config-exists', description: 'CI workflow exists', applied: false, filesChanged: [] }

      if (!existsSync(ghDir)) mkdirSync(ghDir, { recursive: true })

      const content = `name: CI
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        node-version: [18, 20]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: \${{ matrix.node-version }}
          cache: 'npm'
      - run: npm ci
      - run: npm run build
      - run: npm test
`
      writeFileSync(workflowPath, content, 'utf-8')
      return { checkName: 'ci-config-exists', description: 'Created GitHub Actions CI workflow', applied: true, filesChanged: ['.github/workflows/ci.yml'] }
    },
  },
  {
    checkName: 'license-file',
    category: 'Infrastructure',
    description: 'Create MIT LICENSE file',
    priority: 30,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const licensePath = resolve(ctx.projectRoot, 'LICENSE')
      if (existsSync(licensePath)) return { checkName: 'license-file', description: 'LICENSE exists', applied: false, filesChanged: [] }

      const content = `MIT License

Copyright (c) ${new Date().getFullYear()} ${ctx.config.projectName || 'The Project'}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`
      writeFileSync(licensePath, content, 'utf-8')
      return { checkName: 'license-file', description: 'Created MIT LICENSE', applied: true, filesChanged: ['LICENSE'] }
    },
  },
  {
    checkName: 'readme-file',
    category: 'Infrastructure',
    description: 'Create README.md with project details',
    priority: 40,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const readmePath = resolve(ctx.projectRoot, 'README.md')
      if (existsSync(readmePath)) return { checkName: 'readme-file', description: 'README exists', applied: false, filesChanged: [] }

      const projectName = ctx.config.projectName || 'My Project'
      const content = `# ${projectName}

## Description

A brief description of what this project does and who it's for.

## Installation

\`\`\`bash
npm install
\`\`\`

## Usage

\`\`\`bash
npm start
\`\`\`

## Development

\`\`\`bash
npm run dev
\`\`\`

## Testing

\`\`\`bash
npm test
\`\`\`

## License

MIT
`
      writeFileSync(readmePath, content, 'utf-8')
      return { checkName: 'readme-file', description: 'Created README.md', applied: true, filesChanged: ['README.md'] }
    },
  },
  {
    checkName: 'tsconfig-exists',
    category: 'Infrastructure',
    description: 'Create TypeScript configuration',
    priority: 30,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const tsconfigPath = resolve(ctx.projectRoot, 'tsconfig.json')
      if (existsSync(tsconfigPath)) return { checkName: 'tsconfig-exists', description: 'tsconfig.json exists', applied: false, filesChanged: [] }

      const content = JSON.stringify({
        compilerOptions: {
          target: 'ES2022',
          module: 'ES2022',
          moduleResolution: 'bundler',
          strict: true,
          esModuleInterop: true,
          skipLibCheck: true,
          forceConsistentCasingInFileNames: true,
          outDir: './dist',
          rootDir: './src',
          declaration: true,
          sourceMap: true,
        },
        include: ['src'],
        exclude: ['node_modules', 'dist'],
      }, null, 2)

      writeFileSync(tsconfigPath, content, 'utf-8')
      return { checkName: 'tsconfig-exists', description: 'Created tsconfig.json', applied: true, filesChanged: ['tsconfig.json'] }
    },
  },
  {
    checkName: 'gitignore-exists',
    category: 'Infrastructure',
    description: 'Create .gitignore with standard entries',
    priority: 40,
    fix: async (_result: CheckResult, ctx: CheckContext): Promise<FixAction> => {
      const gitignorePath = resolve(ctx.projectRoot, '.gitignore')
      if (existsSync(gitignorePath)) {
        // Ensure .env is in it
        const content = readFileSync(gitignorePath, 'utf-8')
        if (!content.includes('.env')) {
          appendFileSync(gitignorePath, '\n.env\n.env.local\n.env.production\n')
          return { checkName: 'gitignore-exists', description: 'Appended .env to .gitignore', applied: true, filesChanged: ['.gitignore'] }
        }
        return { checkName: 'gitignore-exists', description: '.gitignore exists with .env', applied: false, filesChanged: [] }
      }

      const content = `# Dependencies
node_modules/

# Build outputs
dist/
build/
*.tsbuildinfo

# Environment
.env
.env.local
.env.production
.env.development

# IDE
.vscode/
.idea/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# Logs
*.log
npm-debug.log*

# Coverage
coverage/

# Misc
.cache/
.tmp/
`
      writeFileSync(gitignorePath, content, 'utf-8')
      return { checkName: 'gitignore-exists', description: 'Created .gitignore', applied: true, filesChanged: ['.gitignore'] }
    },
  },
]
