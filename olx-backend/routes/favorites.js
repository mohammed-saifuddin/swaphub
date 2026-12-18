import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const { rows } = await query(
      'SELECT listing_id FROM favorites WHERE user_id = $1 ORDER BY created_at DESC',
      [req.user.id]
    );
    return res.json({ listingIds: rows.map((r) => r.listing_id) });
  } catch (err) {
    return next(err);
  }
});

router.post('/:listingId', requireAuth, async (req, res, next) => {
  try {
    const listingId = Number(req.params.listingId);
    const { rows } = await query('SELECT id FROM listings WHERE id = $1', [listingId]);
    if (!rows.length) {
      return res.status(404).json({ error: 'Listing not found.' });
    }

    await query(
      `INSERT INTO favorites (user_id, listing_id, created_at)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, listing_id) DO NOTHING`,
      [req.user.id, listingId, Date.now()]
    );

    return res.status(201).json({ favorited: true, listingId });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:listingId', requireAuth, async (req, res, next) => {
  try {
    const listingId = Number(req.params.listingId);
    await query('DELETE FROM favorites WHERE user_id = $1 AND listing_id = $2', [
      req.user.id,
      listingId,
    ]);
    return res.json({ favorited: false, listingId });
  } catch (err) {
    return next(err);
  }
});

export default router;
