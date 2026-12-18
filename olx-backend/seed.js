import bcrypt from 'bcryptjs';
import { query, withTransaction } from './db.js';

export async function seedDatabaseIfEmpty() {
  const { rows } = await query('SELECT COUNT(*)::int AS count FROM users');
  if (rows[0].count > 0) return;

  const now = Date.now();
  const hour = 3600 * 1000;
  const day = 24 * hour;
  const passwordHash = bcrypt.hashSync('demo1234', 10);

  await withTransaction(async (client) => {
    const u1Res = await client.query(
      `INSERT INTO users (name, email, phone, password_hash, created_at)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      ['Rohan Sharma', 'rohan@swaphub.local', '+91 98450 22190', passwordHash, now - 10 * day]
    );
    const u2Res = await client.query(
      `INSERT INTO users (name, email, phone, password_hash, created_at)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      ['Ananya Nair', 'ananya@swaphub.local', '+91 99201 33451', passwordHash, now - 9 * day]
    );

    const u1 = u1Res.rows[0].id;
    const u2 = u2Res.rows[0].id;

    const listingsData = [
      {
        sellerId: u1,
        title: 'MacBook Pro 14" M3 Pro (18GB / 512GB) — Space Black',
        category: 'electronics',
        condition: 'Like New',
        price: 138000,
        location: 'Bengaluru, KA',
        description:
          'Barely used Space Black MacBook Pro 14-inch M3 Pro with 98% battery health and only 22 charge cycles. Includes original MagSafe charger, braided cable, and retail box.\n\nWatch the attached walkthrough video to see the display, keyboard, and ports in detail.',
        featured: true,
        createdAt: now - 3 * hour,
        media: [
          { kind: 'image', url: '/samples/macbook-pro.jpg', name: 'macbook-pro.jpg', mimeType: 'image/jpeg' },
          { kind: 'video', url: 'sample-synth:/samples/macbook-pro.jpg', name: 'macbook-walkthrough.webm', mimeType: 'video/webm', duration: 3 },
        ],
      },
      {
        sellerId: u2,
        title: 'Royal Enfield Classic 350 Stealth Black (2023 • 6,400 km)',
        category: 'vehicles',
        condition: 'Like New',
        price: 179000,
        location: 'Pune, MH',
        description:
          'Single-owner 2023 Classic 350 Dual Channel ABS with full service history at authorized dealership. Zero accidents, ceramic coated tank, and brand new rear tire.\n\nIncludes a short exterior walkaround video.',
        featured: true,
        createdAt: now - 7 * hour,
        media: [
          { kind: 'image', url: '/samples/classic-bike.jpg', name: 'classic-bike.jpg', mimeType: 'image/jpeg' },
          { kind: 'video', url: 'sample-synth:/samples/classic-bike.jpg', name: 'classic-350-walkaround.webm', mimeType: 'video/webm', duration: 3 },
        ],
      },
      {
        sellerId: u2,
        title: 'iPhone 15 Pro 256GB Natural Titanium (Box + Bill)',
        category: 'mobiles',
        condition: 'Like New',
        price: 84500,
        location: 'Mumbai, MH',
        description:
          'Indian retail unit with original invoice and box. Battery health at 94%. Always used with tempered glass and MagSafe case—zero scratches on titanium frame or lenses.',
        featured: false,
        createdAt: now - 14 * hour,
        media: [
          { kind: 'image', url: '/samples/titanium-phone.jpg', name: 'titanium-phone.jpg', mimeType: 'image/jpeg' },
        ],
      },
      {
        sellerId: u1,
        title: 'Sony Alpha A7 IV Full-Frame Camera + 24-70mm f/2.8 Lens',
        category: 'electronics',
        condition: 'Good',
        price: 165000,
        location: 'Delhi NCR',
        description:
          'Shutter count under 11,000. Clean sensor, crisp autofocus, comes with 24-70mm zoom lens, two NP-FZ100 batteries, and dual charger. Check the inspection video for condition.',
        featured: true,
        createdAt: now - 1 * day,
        media: [
          { kind: 'image', url: '/samples/mirrorless-camera.jpg', name: 'mirrorless-camera.jpg', mimeType: 'image/jpeg' },
          { kind: 'video', url: 'sample-synth:/samples/mirrorless-camera.jpg', name: 'camera-inspection.webm', mimeType: 'video/webm', duration: 3 },
        ],
      },
      {
        sellerId: u2,
        title: '3-Seater Velvet Teal Sofa with Solid Teak Legs',
        category: 'furniture',
        condition: 'Like New',
        price: 24500,
        location: 'Hyderabad, TS',
        description:
          '10-month-old modern 3-seater sofa in plush teal upholstery with removable washable cushion covers and solid teakwood frame. Selling due to relocation.',
        featured: false,
        createdAt: now - 2 * day,
        media: [
          { kind: 'image', url: '/samples/sofa-set.svg', name: 'sofa-set.svg', mimeType: 'image/svg+xml' },
        ],
      },
      {
        sellerId: u1,
        title: 'Yamaha F310 Acoustic Guitar + Padded Bag & Capo',
        category: 'sports',
        condition: 'Good',
        price: 7200,
        location: 'Chennai, TN',
        description:
          'Well-seasoned spruce top acoustic guitar with low action and fresh Elixir strings installed last month. Includes padded gig bag, capo, and 5 picks.',
        featured: false,
        createdAt: now - 3 * day,
        media: [
          { kind: 'image', url: '/samples/acoustic-guitar.svg', name: 'acoustic-guitar.svg', mimeType: 'image/svg+xml' },
        ],
      },
      {
        sellerId: u2,
        title: 'Apple Watch Ultra 2 Titanium GPS + Cellular (49mm)',
        category: 'fashion',
        condition: 'Brand New',
        price: 64000,
        location: 'Bengaluru, KA',
        description:
          'Sealed-open gift unit, activated for testing only. Comes with Alpine Loop strap, magnetic fast charger, and full Apple warranty.',
        featured: false,
        createdAt: now - 4 * day,
        media: [
          { kind: 'image', url: '/samples/smartwatch.svg', name: 'smartwatch.svg', mimeType: 'image/svg+xml' },
        ],
      },
      {
        sellerId: u1,
        title: '2 BHK Furnished Apartment for Rent — Indiranagar',
        category: 'realestate',
        condition: 'Like New',
        price: 38000,
        location: 'Bengaluru, KA',
        description:
          'Bright east-facing 2 BHK (1,150 sq ft) with modular kitchen, 2 balconies, wardrobe, and covered car parking. 5 minutes walk to Metro station.',
        featured: false,
        createdAt: now - 5 * day,
        media: [
          { kind: 'image', url: '/samples/apartment.svg', name: 'apartment.svg', mimeType: 'image/svg+xml' },
        ],
      },
    ];

    for (const item of listingsData) {
      const lRes = await client.query(
        `INSERT INTO listings (seller_id, title, category, condition, price, location, description, featured, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
        [
          item.sellerId,
          item.title,
          item.category,
          item.condition,
          item.price,
          item.location,
          item.description,
          item.featured,
          item.createdAt,
        ]
      );
      const listingId = lRes.rows[0].id;

      for (let idx = 0; idx < item.media.length; idx += 1) {
        const m = item.media[idx];
        await client.query(
          `INSERT INTO listing_media (listing_id, kind, url, storage_key, name, mime_type, size_bytes, duration, sort_order)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            listingId,
            m.kind,
            m.url,
            '',
            m.name,
            m.mimeType || '',
            0,
            m.duration || null,
            idx,
          ]
        );
      }
    }
  });
}
