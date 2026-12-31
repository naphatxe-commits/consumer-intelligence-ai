# Consumer Intelligence AI

A lightweight Cloudflare Worker prototype for consumer demand intelligence.

## Deploy

This project is a Cloudflare Worker using the Workers Builds / Wrangler workflow.

- Entry point: `src/index.js`
- Configuration: `wrangler.toml`
- Health check: `/health`

If deploying locally:

```bash
npm install
npx wrangler login
npm run deploy
```

## Prototype scope

The current UI uses illustrative demo metrics only. It does not connect to live sales, marketplace, search, or customer datasets. Do not use the sample values as actual business forecasts.

## Deployment

Production deployments are triggered by pushes to the `main` branch through the connected Cloudflare Workers Git integration.
