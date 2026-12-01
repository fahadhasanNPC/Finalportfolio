import express from 'express';
import cors from 'cors';
import publicRoutes from './routes/public.js';
import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';
import { requireAuth, requireDb } from './middleware/auth.js';
import { hasDb, connectDB } from './db.js';

const app = express();
app.disable('x-powered-by');
app.use(cors({ origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true }));
app.use(express.json({ limit: '4mb' }));

// Open /api/health in the browser to check your database setup.
app.get('/api/health', async (_req, res) => {
  const env = {
    MONGODB_URI: hasDb(),
    ADMIN_EMAIL: Boolean(process.env.ADMIN_EMAIL),
    ADMIN_PASSWORD: Boolean(process.env.ADMIN_PASSWORD),
    JWT_SECRET: (process.env.JWT_SECRET || '').length >= 16,
    MAL_CLIENT_ID: Boolean(process.env.MAL_CLIENT_ID),
    TMDB_API_KEY: Boolean(process.env.TMDB_API_KEY),
  };
  if (!hasDb()) return res.json({ ok: true, database: 'not configured (MONGODB_URI missing)', env });
  try {
    await connectDB();
    res.json({ ok: true, database: 'connected', env });
  } catch (err) {
    res.status(500).json({ ok: false, database: 'connection failed', error: err.message, env });
  }
});
app.use('/api/auth', authRoutes);
app.use('/api/admin', requireAuth, requireDb, adminRoutes);
app.use('/api', publicRoutes);

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));

// Express 5 forwards async errors here automatically.
app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.status || (err.type === 'entity.too.large' ? 413 : 500);
  res.status(status).json({ error: status === 413 ? 'File too large. Try a smaller image.' : err.message || 'Server error' });
});

export default app;
