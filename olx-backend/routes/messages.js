import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/listings/:id/messages', requireAuth, async (req, res, next) => {
  try {
    const listingId = Number(req.params.id);
    const { rows } = await query(
      `SELECT m.id, m.listing_id, m.sender_id, m.text, m.created_at, u.name AS sender_name
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.listing_id = $1
       ORDER BY m.created_at ASC, m.id ASC`,
      [listingId]
    );

    return res.json({
      messages: rows.map((r) => ({
        id: r.id,
        listingId: r.listing_id,
        senderId: r.sender_id,
        senderName: r.sender_name,
        text: r.text,
        createdAt: Number(r.created_at),
      })),
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/listings/:id/messages', requireAuth, async (req, res, next) => {
  try {
    const listingId = Number(req.params.id);
    const existing = await query('SELECT id FROM listings WHERE id = $1', [listingId]);
    if (!existing.rows.length) {
      return res.status(404).json({ error: 'Listing not found.' });
    }

    const text = String(req.body?.text || '').trim();
    if (!text) {
      return res.status(400).json({ error: 'Message text cannot be empty.' });
    }

    const now = Date.now();
    const inserted = await query(
      `INSERT INTO messages (listing_id, sender_id, text, created_at)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [listingId, req.user.id, text, now]
    );

    const { rows } = await query(
      `SELECT m.id, m.listing_id, m.sender_id, m.text, m.created_at, u.name AS sender_name
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.id = $1`,
      [inserted.rows[0].id]
    );
    const row = rows[0];

    return res.status(201).json({
      message: {
        id: row.id,
        listingId: row.listing_id,
        senderId: row.sender_id,
        senderName: row.sender_name,
        text: row.text,
        createdAt: Number(row.created_at),
      },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
