import express from 'express';
import cors from 'cors';
import { apiRouter } from '../server/routes.js';

const app = express();

app.set('trust proxy', 1);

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

// Route /api to apiRouter
app.use('/api', apiRouter);
app.use('/', apiRouter);

// Catch-all 404 handler to ensure JSON response instead of Express HTML default
app.use((req, res) => {
  res.status(404).json({ error: 'API Endpoint Not Found', path: req.url });
});

// Global error handler to ensure JSON response for unhandled errors
app.use((err: any, req: any, res: any, next: any) => {
  console.error('Unhandled API Error:', err);
  res.status(500).json({ error: err.message || 'Internal Server Error' });
});

export default app;
