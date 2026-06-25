# Deployment Guide

## Prerequisites

- Node.js 18+ and npm
- Docker (optional, for containerized deployment)
- Access to production environment

## Environment Variables

Copy `.env.example` to `.env` and fill in the required values:

```bash
cp .env.example .env
# Edit .env with your production values
```

## Building

```bash
npm ci
npm run build
```

## Docker Deployment

```bash
# Build the image
docker build -t myapp:latest .

# Run the container
docker run -d -p 3000:3000 --env-file .env myapp:latest
```

## Manual Deployment

```bash
# Start the production server
NODE_ENV=production npm start
```

## Health Check

Verify the deployment is running:

```bash
curl http://localhost:3000/api/health
# Expected: {"status":"ok"}
```

## Monitoring

- Application logs: `journalctl -u myapp -f` or Docker logs
- Metrics endpoint: `/api/metrics`
- Health endpoint: `/api/health`

## Rollback

```bash
# Docker: redeploy previous image
docker pull myapp:previous-tag

# Manual: checkout previous release
git checkout tags/v1.0.0
npm ci && npm run build && npm start
```
