import { Router } from 'express';
import { query, withTransaction } from '../db.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import {
  deleteStoredMedia,
  removeTempFiles,
  storeMediaFile,
  uploadMedia,
} from '../middleware/upload.js';

const router = Router();

async function attachMediaToListings(rows) {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const { rows: mediaRows } = await query(
    `SELECT id, listing_id, kind, url, name, duration, sort_order
     FROM listing_media
     WHERE listing_id = ANY($1::int[])
     ORDER BY sort_order ASC, id ASC`,
    [ids]
  );

  const byListing = new Map();
  for (const m of mediaRows) {
    if (!byListing.has(m.listing_id)) byListing.set(m.listing_id, []);
    byListing.get(m.listing_id).push({
      id: m.id,
      kind: m.kind,
      url: m.url,
      name: m.name,
      duration: m.duration != null ? Number(m.duration) : null,
    });
  }

  return rows.map((row) => ({
    id: row.id,
    sellerId: row.seller_id,
    sellerName: row.seller_name,
    sellerPhone: row.seller_phone || '+91 98765 43210',
    title: row.title,
    category: row.category,
    condition: row.condition,
    price: Number(row.price),
    location: row.location,
    description: row.description,
    featured: Boolean(row.featured),
    createdAt: Number(row.created_at),
    media: byListing.get(row.id) || [],
  }));
}

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const {
      q = '',
      category = 'all',
      location = 'All Locations',
      mediaType = 'all',
      sort = 'newest',
      favoritesOnly = 'false',
      myAdsOnly = 'false',
    } = req.query;

    const where = [];
    const params = [];
    const addParam = (val) => {
      params.push(val);
      return `$${params.length}`;
    };

    if (category && category !== 'all') {
      where.push(`l.category = ${addParam(category)}`);
    }
    if (location && location !== 'All Locations') {
      where.push(`l.location = ${addParam(location)}`);
    }
    if (String(q).trim()) {
      const p = addParam(`%${String(q).trim().toLowerCase()}%`);
      where.push(
        `(LOWER(l.title) LIKE ${p} OR LOWER(l.description) LIKE ${p} OR LOWER(l.location) LIKE ${p} OR LOWER(u.name) LIKE ${p})`
      );
    }
    if (mediaType === 'video') {
      where.push(
        "EXISTS (SELECT 1 FROM listing_media lm WHERE lm.listing_id = l.id AND lm.kind = 'video')"
      );
    } else if (mediaType === 'image') {
      where.push(
        "EXISTS (SELECT 1 FROM listing_media lm WHERE lm.listing_id = l.id AND lm.kind = 'image')"
      );
    }

    if (favoritesOnly === 'true') {
      if (!req.user) {
        return res.json({ listings: [] });
      }
      where.push(
        `EXISTS (SELECT 1 FROM favorites f WHERE f.listing_id = l.id AND f.user_id = ${addParam(req.user.id)})`
      );
    }

    if (myAdsOnly === 'true') {
      if (!req.user) {
        return res.json({ listings: [] });
      }
      where.push(`l.seller_id = ${addParam(req.user.id)}`);
    }

    let orderBy = 'l.created_at DESC';
    if (sort === 'price-asc') orderBy = 'l.price ASC, l.created_at DESC';
    if (sort === 'price-desc') orderBy = 'l.price DESC, l.created_at DESC';

    const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const { rows } = await query(
      `SELECT l.*, u.name AS seller_name, u.phone AS seller_phone
       FROM listings l
       JOIN users u ON u.id = l.seller_id
       ${whereClause}
       ORDER BY ${orderBy}`,
      params
    );

    const listings = await attachMediaToListings(rows);
    return res.json({ listings });
  } catch (err) {
    return next(err);
  }
});

router.post('/', requireAuth, uploadMedia.array('media', 8), async (req, res, next) => {
  const files = req.files || [];
  const uploadedMedia = [];
  try {
    const {
      title = '',
      category = '',
      condition = '',
      price,
      location = '',
      description = '',
      durations = '[]',
    } = req.body || {};

    const cleanTitle = String(title).trim();
    const cleanDesc = String(description).trim();
    const numPrice = Number(price);

    if (cleanTitle.length < 4) {
      removeTempFiles(files);
      return res.status(400).json({ error: 'Title must be at least 4 characters.' });
    }
    if (!category || !condition || !location) {
      removeTempFiles(files);
      return res.status(400).json({ error: 'Category, condition, and location are required.' });
    }
    if (!Number.isFinite(numPrice) || numPrice <= 0) {
      removeTempFiles(files);
      return res.status(400).json({ error: 'Price must be a positive number.' });
    }
    if (cleanDesc.length < 10) {
      removeTempFiles(files);
      return res.status(400).json({ error: 'Description must be at least 10 characters.' });
    }
    if (!files.length) {
      return res.status(400).json({ error: 'Please upload at least 1 image or video.' });
    }

    let parsedDurations = [];
    try {
      parsedDurations = JSON.parse(durations);
      if (!Array.isArray(parsedDurations)) parsedDurations = [];
    } catch {
      parsedDurations = [];
    }

    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      const stored = await storeMediaFile(file);
      const durationVal =
        stored.kind === 'video' && Number.isFinite(Number(parsedDurations[i]))
          ? Number(parsedDurations[i])
          : null;

      uploadedMedia.push({
        ...stored,
        name: file.originalname || file.filename,
        mimeType: file.mimetype,
        size: file.size,
        duration: durationVal,
        sortOrder: i,
      });
    }

    const now = Date.now();
    const listingId = await withTransaction(async (client) => {
      const lRes = await client.query(
        `INSERT INTO listings (seller_id, title, category, condition, price, location, description, featured, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, FALSE, $8) RETURNING id`,
        [req.user.id, cleanTitle, category, condition, numPrice, location, cleanDesc, now]
      );
      const id = lRes.rows[0].id;

      for (const m of uploadedMedia) {
        await client.query(
          `INSERT INTO listing_media (listing_id, kind, url, storage_key, name, mime_type, size_bytes, duration, sort_order)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [id, m.kind, m.url, m.storageKey, m.name, m.mimeType, m.size, m.duration, m.sortOrder]
        );
      }
      return id;
    });

    const { rows } = await query(
      `SELECT l.*, u.name AS seller_name, u.phone AS seller_phone
       FROM listings l
       JOIN users u ON u.id = l.seller_id
       WHERE l.id = $1`,
      [listingId]
    );

    const [created] = await attachMediaToListings(rows);
    return res.status(201).json({ listing: created });
  } catch (err) {
    removeTempFiles(files);
    for (const m of uploadedMedia) {
      await deleteStoredMedia({ kind: m.kind, url: m.url, storage_key: m.storageKey });
    }
    return next(err);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const listingId = Number(req.params.id);
    const { rows } = await query('SELECT * FROM listings WHERE id = $1', [listingId]);
    const listing = rows[0];
    if (!listing) {
      return res.status(404).json({ error: 'Listing not found.' });
    }
    if (listing.seller_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own listings.' });
    }

    const { rows: mediaRows } = await query(
      'SELECT kind, url, storage_key FROM listing_media WHERE listing_id = $1',
      [listingId]
    );

    await query('DELETE FROM listings WHERE id = $1', [listingId]);

    for (const m of mediaRows) {
      await deleteStoredMedia(m);
    }

    return res.json({ deleted: true, id: listingId });
  } catch (err) {
    return next(err);
  }
});

export default router;
