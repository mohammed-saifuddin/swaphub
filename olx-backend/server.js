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

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'olx-backend',
    storage: isCloudinaryEnabled ? 'cloudinary' : 'local-disk',
  });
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

async function start() {
  await initDatabase();
  await seedDatabaseIfEmpty();
  app.listen(PORT, () => {
    console.log(`SwapHub backend listening on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start backend:', err);
  process.exit(1);
});
