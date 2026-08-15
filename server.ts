import express from 'express';
import http from 'http';
import path from 'path';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { apiRouter } from './server/routes.js';
import { realtimeHub } from './server/ws.js';

// ── STARTUP ENV CHECKS ───────────────────────────────────────────────────────
const OPTIONAL_ENV: { key: string; hint: string }[] = [
  {
    key: 'DATABASE_URL',
    hint: 'Neon database URL. Running in resilient in-memory mode if not provided.'
  },
  {
    key: 'JWT_SECRET',
    hint: 'Any long random string. Defaults to fallback key if not set.'
  },
  {
    key: 'ADMIN_EMAIL',
    hint: 'Email address for admin login. Defaults to brandon.peterson@oddcoop.com'
  },
  {
    key: 'ADMIN_PASSWORD',
    hint: 'Password for admin account. Default fallback active if not set.'
  },
  {
    key: 'SMTP_HOST',
    hint: 'SMTP server hostname for emails. Dry-run mode if not set.'
  }
];

for (const { key, hint } of OPTIONAL_ENV) {
  if (!process.env[key]) {
    console.warn(`⚠️   Optional env var not set: ${key}`);
    console.warn(`    → ${hint}`);
  }
}

// ── SERVER STARTUP ───────────────────────────────────────────────────────────
async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  const PORT = Number(process.env.PORT) || 3000;
  const IS_PROD = process.env.NODE_ENV === 'production';
  const server = http.createServer(app);

  realtimeHub.init(server);

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  app.use((req, res, next) => {
    const cookieHeader = req.headers.cookie;
    const cookies: Record<string, string> = {};
    if (cookieHeader) {
      cookieHeader.split(';').forEach((cookie) => {
        const parts = cookie.split('=');
        cookies[parts[0].trim()] = decodeURIComponent(parts[1] || '');
      });
    }
    (req as any).cookies = cookies;
    next();
  });

  const getRateLimitKey = (req: express.Request): string => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      if (token) return `auth_token:${token}`;
    }
    const cookieToken = (req as any).cookies?.token;
    if (cookieToken) return `auth_cookie:${cookieToken}`;
    const sessionId = req.headers['x-session-id'] as string;
    if (sessionId) return `session:${sessionId}`;
    return req.ip || req.socket.remoteAddress || '127.0.0.1';
  };

  const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    statusCode: 429,
    standardHeaders: true,
    legacyHeaders: false,
    validate: false,
    keyGenerator: getRateLimitKey,
    handler: (req, res) => {
      res.status(429).json({
        error: 'Too Many Requests',
        message: 'API rate limit exceeded. Please wait before retrying.',
        retryAfterSeconds: Math.ceil(
          (req as any).rateLimit?.resetTime
            ? ((req as any).rateLimit.resetTime.getTime() - Date.now()) / 1000
            : 900
        )
      });
    }
  });

  const sensitiveOpLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 40,
    statusCode: 429,
    standardHeaders: true,
    legacyHeaders: false,
    validate: false,
    keyGenerator: getRateLimitKey,
    handler: (req, res) => {
      res.status(429).json({
        error: 'Too Many Requests',
        message: 'Sensitive operation rate limit exceeded. Please wait a few minutes before retrying.',
        retryAfterSeconds: Math.ceil(
          (req as any).rateLimit?.resetTime
            ? ((req as any).rateLimit.resetTime.getTime() - Date.now()) / 1000
            : 900
        )
      });
    }
  });

  app.use('/api/', globalLimiter);
  app.use('/api/auth/', sensitiveOpLimiter);
  app.use('/api/admin/coops', sensitiveOpLimiter);

  // API routes first
  app.use('/api', apiRouter);

  if (!IS_PROD) {
    // Lazy import Vite only in development — never bundled into the prod CJS output
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
    console.log('⚡  Vite dev middleware attached (HMR active)');
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log(`📦  Serving static build from ${distPath}`);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`\n✅  OddCoop Server running → http://0.0.0.0:${PORT}`);
    console.log(`    ENV: ${process.env.NODE_ENV || 'development'}`);
    console.log(`    DB:  ${process.env.DATABASE_URL ? '✓ Connected (Neon)' : '✗ NOT SET'}\n`);
  });
}

startServer().catch((err) => {
  console.error('\n💥  Fatal error during server startup:', err);
  process.exit(1);
});
