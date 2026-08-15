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
  console.log('ℹ️  DATABASE_URL is not configured with an active database host — skipping migration.');
  process.exit(0);
}

const sql = neon(url);
const raw = fs.readFileSync(path.join(process.cwd(), 'schema.sql'), 'utf8');

// Strip full-line comments, then split on semicolons
const cleaned = raw
  .split('\n')
  .filter(line => !line.trim().startsWith('--'))
  .join('\n');

const statements = cleaned
  .split(';')
  .map(s => s.trim())
  .filter(s => s.length > 0);

console.log(`Running schema migration — ${statements.length} statements...`);

for (let i = 0; i < statements.length; i++) {
  const stmt = statements[i];
  try {
    await sql(stmt);
    console.log(`  [${i + 1}/${statements.length}] OK`);
  } catch (err) {
    console.error(`  [${i + 1}/${statements.length}] FAILED:\n${stmt}\n`);
    throw err;
  }
}

console.log('✅ Migration complete.');
