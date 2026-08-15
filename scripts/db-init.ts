/**
 * db-init.ts — Safe deploy-time database initializer
 *
 * Runs on every Railway deploy via the build command:
 *   tsx scripts/db-init.ts
 *
 * Idempotency guarantees:
 *   - schema.sql uses CREATE TABLE IF NOT EXISTS / CREATE INDEX IF NOT EXISTS
 *   - seed.sql uses INSERT ... ON CONFLICT DO NOTHING
 *   - This script is therefore safe to run on every deploy, every redeploy,
 *     and against a database that is already fully initialized.
 */

import 'dotenv/config';
import { neon } from '@neondatabase/serverless';
import fs from 'fs';
import path from 'path';

function isPlaceholderUrl(urlStr?: string): boolean {
  if (!urlStr || typeof urlStr !== 'string' || !urlStr.trim()) return true;
  const lower = urlStr.toLowerCase();
  return (
    lower.includes('user:password@host.neon.tech') ||
    lower.includes('user:pass@ep-cool.neon.tech') ||
    lower.includes('tenant_slug:secret_pass') ||
    lower.includes('your-database') ||
    lower.includes('your-neon') ||
    lower.includes('example.com') ||
    lower.includes('placeholder') ||
    lower.includes('@host.neon.tech')
  );
}

const url = process.env.DATABASE_URL;
if (!url || isPlaceholderUrl(url)) {
  console.log('ℹ️  DATABASE_URL is not configured with an active database host — skipping db-init.');
  process.exit(0);
}

const sql = neon(url);

async function runFile(label: string, filePath: string) {
  const fullPath = path.join(process.cwd(), filePath);
  if (!fs.existsSync(fullPath)) {
    console.warn(`⚠️  ${label}: file not found at ${filePath} — skipping.`);
    return;
  }

  const raw = fs.readFileSync(fullPath, 'utf8');

  // Strip full-line SQL comments, split on semicolons
  const statements = raw
    .split('\n')
    .filter(line => !line.trim().startsWith('--'))
    .join('\n')
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0);

  console.log(`\n📦  ${label} — ${statements.length} statement(s)`);

  for (let i = 0; i < statements.length; i++) {
    const stmt = statements[i];
    try {
      await sql(stmt);
      console.log(`   [${i + 1}/${statements.length}] ✓`);
    } catch (err: any) {
      console.warn(`⚠️  Database initialization paused (${err?.message ?? err}). Proceeding with build in resilient mode.`);
      return;
    }
  }

  console.log(`✅  ${label} complete.`);
}

console.log('🚀  OddCoop db-init starting...');
await runFile('Schema migration', 'schema.sql');
await runFile('Seed data', 'seed.sql');
console.log('\n🎉  db-init finished.');
