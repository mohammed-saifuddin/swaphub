const now = Date.now();
const hour = 3600 * 1000;
const day = 24 * hour;

export const SEED_LISTINGS = [
  {
    id: 'seed-macbook-pro-m3',
    title: 'MacBook Pro 14" M3 Pro (18GB / 512GB) — Space Black',
    category: 'electronics',
    condition: 'Like New',
    price: 138000,
    location: 'Bengaluru, KA',
    description:
      'Barely used Space Black MacBook Pro 14-inch M3 Pro with 98% battery health and only 22 charge cycles. Includes original MagSafe charger, braided cable, and retail box.\n\nWatch the attached walkthrough video to see the display, keyboard, and ports in detail.',
    sellerName: 'Rohan Sharma',
    sellerPhone: '+91 98450 22190',
    featured: true,
    createdAt: now - 3 * hour,
    media: [
      {
        id: 'm-mac-img-1',
        kind: 'image',
        url: '/samples/macbook-pro.jpg',
        name: 'macbook-pro.jpg',
      },
      {
        id: 'm-mac-vid-1',
        kind: 'video',
        url: null,
        sampleVideoConfig: {
          storageId: 'sample-video-macbook-v1',
          imageSrc: '/samples/macbook-pro.jpg',
          title: 'MacBook Pro 14" M3 Pro Walkthrough',
          subtitle: '98% Battery Health • Original Box & MagSafe Included',
          durationSeconds: 3,
        },
        duration: 3,
        name: 'macbook-walkthrough.webm',
      },
    ],
  },
  {
    id: 'seed-classic-350',
    title: 'Royal Enfield Classic 350 Stealth Black (2023 • 6,400 km)',
    category: 'vehicles',
    condition: 'Like New',
    price: 179000,
    location: 'Pune, MH',
    description:
      'Single-owner 2023 Classic 350 Dual Channel ABS with full service history at authorized dealership. Zero accidents, ceramic coated tank, and brand new rear tire.\n\nIncludes a short exterior walkaround video.',
    sellerName: 'Vikram Deshmukh',
    sellerPhone: '+91 98220 77412',
    featured: true,
    createdAt: now - 7 * hour,
    media: [
      {
        id: 'm-bike-img-1',
        kind: 'image',
        url: '/samples/classic-bike.jpg',
        name: 'classic-bike.jpg',
      },
      {
        id: 'm-bike-vid-1',
        kind: 'video',
        url: null,
        sampleVideoConfig: {
          storageId: 'sample-video-bike-v1',
          imageSrc: '/samples/classic-bike.jpg',
          title: 'Classic 350 Walkaround Video',
          subtitle: '6,400 km • Single Owner • Dual Channel ABS',
          durationSeconds: 3,
        },
        duration: 3,
        name: 'classic-350-walkaround.webm',
      },
    ],
  },
  {
    id: 'seed-iphone-15-pro',
    title: 'iPhone 15 Pro 256GB Natural Titanium (Box + Bill)',
    category: 'mobiles',
    condition: 'Like New',
    price: 84500,
    location: 'Mumbai, MH',
    description:
      'Indian retail unit with original invoice and box. Battery health at 94%. Always used with tempered glass and MagSafe case—zero scratches on titanium frame or lenses.',
    sellerName: 'Ananya Nair',
    sellerPhone: '+91 99201 33451',
    featured: false,
    createdAt: now - 14 * hour,
    media: [
      {
        id: 'm-phone-img-1',
        kind: 'image',
        url: '/samples/titanium-phone.jpg',
        name: 'titanium-phone.jpg',
      },
    ],
  },
  {
    id: 'seed-sony-a7iv',
    title: 'Sony Alpha A7 IV Full-Frame Camera + 24-70mm f/2.8 Lens',
    category: 'electronics',
    condition: 'Good',
    price: 165000,
    location: 'Delhi NCR',
    description:
      'Shutter count under 11,000. Clean sensor, crisp autofocus, comes with 24-70mm zoom lens, two NP-FZ100 batteries, and dual charger. Check the inspection video for condition.',
    sellerName: 'Kabir Malhotra',
    sellerPhone: '+91 98111 65023',
    featured: true,
    createdAt: now - 1 * day,
    media: [
      {
        id: 'm-cam-img-1',
        kind: 'image',
        url: '/samples/mirrorless-camera.jpg',
        name: 'mirrorless-camera.jpg',
      },
      {
        id: 'm-cam-vid-1',
        kind: 'video',
        url: null,
        sampleVideoConfig: {
          storageId: 'sample-video-camera-v1',
          imageSrc: '/samples/mirrorless-camera.jpg',
          title: 'Sony A7 IV Lens & Body Inspection',
          subtitle: 'Shutter Count < 11k • 24-70mm f/2.8 + 2 Batteries',
          durationSeconds: 3,
        },
        duration: 3,
        name: 'camera-inspection.webm',
      },
    ],
  },
  {
    id: 'seed-velvet-sofa',
    title: '3-Seater Velvet Teal Sofa with Solid Teak Legs',
    category: 'furniture',
    condition: 'Like New',
    price: 24500,
    location: 'Hyderabad, TS',
    description:
      '10-month-old modern 3-seater sofa in plush teal upholstery with removable washable cushion covers and solid teakwood frame. Selling due to relocation.',
    sellerName: 'Sana Mirza',
    sellerPhone: '+91 97012 88940',
    featured: false,
    createdAt: now - 2 * day,
    media: [
      {
        id: 'm-sofa-img-1',
        kind: 'image',
        url: '/samples/sofa-set.svg',
        name: 'sofa-set.svg',
      },
    ],
  },
  {
    id: 'seed-yamaha-guitar',
    title: 'Yamaha F310 Acoustic Guitar + Padded Bag & Capo',
    category: 'sports',
    condition: 'Good',
    price: 7200,
    location: 'Chennai, TN',
    description:
      'Well-seasoned spruce top acoustic guitar with low action and fresh Elixir strings installed last month. Includes padded gig bag, capo, and 5 picks.',
    sellerName: 'Karthik Subramanian',
    sellerPhone: '+91 94440 11298',
    featured: false,
    createdAt: now - 3 * day,
    media: [
      {
        id: 'm-guitar-img-1',
        kind: 'image',
        url: '/samples/acoustic-guitar.svg',
        name: 'acoustic-guitar.svg',
      },
    ],
  },
  {
    id: 'seed-watch-ultra',
    title: 'Apple Watch Ultra 2 Titanium GPS + Cellular (49mm)',
    category: 'fashion',
    condition: 'Brand New',
    price: 64000,
    location: 'Bengaluru, KA',
    description:
      'Sealed-open gift unit, activated for testing only. Comes with Alpine Loop strap, magnetic fast charger, and full Apple warranty.',
    sellerName: 'Neha Kulkarni',
    sellerPhone: '+91 99001 44512',
    featured: false,
    createdAt: now - 4 * day,
    media: [
      {
        id: 'm-watch-img-1',
        kind: 'image',
        url: '/samples/smartwatch.svg',
        name: 'smartwatch.svg',
      },
    ],
  },
  {
    id: 'seed-2bhk-apartment',
    title: '2 BHK Furnished Apartment for Rent — Indiranagar',
    category: 'realestate',
    condition: 'Like New',
    price: 38000,
    location: 'Bengaluru, KA',
    description:
      'Bright east-facing 2 BHK (1,150 sq ft) with modular kitchen, 2 balconies, wardrobe, and covered car parking. 5 minutes walk to Metro station.',
    sellerName: 'Prakash Rao',
    sellerPhone: '+91 98802 55310',
    featured: false,
    createdAt: now - 5 * day,
    media: [
      {
        id: 'm-apt-img-1',
        kind: 'image',
        url: '/samples/apartment.svg',
        name: 'apartment.svg',
      },
    ],
  },
];
