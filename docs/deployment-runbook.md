# Deployment Runbook: OddCoop Omega

## Staging & Production Deployment Steps

### Environment Prerequisites
Ensure the following environment variables are configured in Cloud Run / hosting environment:
- `NODE_ENV=production`
- `PORT=3000`
- `DATABASE_URL` (Neon Postgres Connection String)
- `JWT_SECRET` (256-bit secure secret string)
- `GEMINI_API_KEY` (Google AI Studio Key)
- `STRIPE_SECRET_KEY` (Stripe API Secret)
- `STRIPE_WEBHOOK_SECRET` (Stripe Webhook Secret)

### Build & Execution Pipeline
1. **Compilation**:
   `npm run build`
   This executes Vite SPA build for static assets and bundles `server.ts` into `dist/server.cjs` via `esbuild`.

2. **Database Migration**:
   `npm run db:push` (or `npx drizzle-kit push`)
   Applies latest database schema changes to Postgres.

3. **Production Server Startup**:
   `npm run start`
   Executes `node dist/server.cjs` binding to host `0.0.0.0` and port `3000`.

4. **Health Check Verification**:
   Verify endpoint `/api/health` returns `{"status":"ok"}`.
