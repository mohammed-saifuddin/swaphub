import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { initDatabase } from './db.js';
import { isCloudinaryEnabled, UPLOADS_ROOT } from './middleware/upload.js';
import authRoutes from './routes/auth.js';
import favoritesRoutes from './routes/favorites.js';
import listingsRoutes from './routes/listings.js';
import messagesRoutes from './routes/messages.js';
import { seedDatabaseIfEmpty } from './seed.js';

const app = express();
const PORT = Number(process.env.PORT) || 4000;

const allowedOrigins = process.env.FRONTEND_URL
  ? process.env.FRONTEND_URL.split(',').map((s) => s.trim()).filter(Boolean)
  : null;

app.use(
  cors({
    origin: allowedOrigins && allowedOrigins.length ? allowedOrigins : true,
    credentials: true,
  })
);
app.use(express.json());

if (!isCloudinaryEnabled) {
  app.use('/uploads', express.static(UPLOADS_ROOT));
}

let dbInitPromise = null;

function ensureDbReady() {
  if (!dbInitPromise) {
    dbInitPromise = (async () => {
      await initDatabase();
      await seedDatabaseIfEmpty();
    })().catch((err) => {
      dbInitPromise = null;
      throw err;
    });
  }
  return dbInitPromise;
}

app.get('/', (_req, res) => {
  res.json({
    ok: true,
    service: 'SwapHub OLX Backend',
    health: '/api/health',
    listings: '/api/listings',
  });
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'olx-backend',
    storage: isCloudinaryEnabled ? 'cloudinary' : 'local-disk',
  });
});

app.use('/api', async (req, _res, next) => {
  if (req.path === '/health') return next();
  try {
    await ensureDbReady();
    return next();
  } catch (err) {
    return next(err);
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/listings', listingsRoutes);
app.use('/api/favorites', favoritesRoutes);
app.use('/api', messagesRoutes);

app.use((err, _req, res, _next) => {
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'Uploaded file exceeds the 100 MB size limit.' });
  }
  if (err?.code === 'LIMIT_FILE_COUNT') {
    return res.status(400).json({ error: 'Maximum 8 media files allowed per listing.' });
  }
  return res.status(err?.status || 500).json({
    error: err?.message || 'Unexpected server error.',
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`SwapHub backend listening on port ${PORT}`);
  ensureDbReady().catch((err) => {
    console.error('Database initialization error:', err.message);
  });
});
