import { v2 as cloudinary } from 'cloudinary';
import crypto from 'crypto';
import fs from 'fs';
import multer from 'multer';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const UPLOADS_ROOT = path.resolve(__dirname, '..', 'uploads');
const LOCAL_IMAGES_DIR = path.join(UPLOADS_ROOT, 'images');
const LOCAL_VIDEOS_DIR = path.join(UPLOADS_ROOT, 'videos');
const TEMP_DIR = path.join(os.tmpdir(), 'swaphub-uploads');

fs.mkdirSync(TEMP_DIR, { recursive: true });

export const isCloudinaryEnabled = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
);

if (isCloudinaryEnabled) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
} else {
  fs.mkdirSync(LOCAL_IMAGES_DIR, { recursive: true });
  fs.mkdirSync(LOCAL_VIDEOS_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, file, cb) => {
    if (isCloudinaryEnabled) {
      cb(null, TEMP_DIR);
    } else {
      const isVideo = file.mimetype.startsWith('video/');
      cb(null, isVideo ? LOCAL_VIDEOS_DIR : LOCAL_IMAGES_DIR);
    }
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.bin';
    const safeExt = ext.replace(/[^a-z0-9.]/g, '');
    cb(null, `${Date.now()}-${crypto.randomUUID()}${safeExt}`);
  },
});

const fileFilter = (_req, file, cb) => {
  if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image and video files are allowed.'), false);
  }
};

export const uploadMedia = multer({
  storage,
  fileFilter,
  limits: {
    files: 8,
    fileSize: 100 * 1024 * 1024, // 100 MB (Cloudinary free tier video limit)
  },
});

export function removeTempFiles(files = []) {
  for (const file of files) {
    if (file?.path) {
      fs.unlink(file.path, () => {});
    }
  }
}

export async function storeMediaFile(file) {
  const isVideo = file.mimetype.startsWith('video/');
  if (!isCloudinaryEnabled) {
    const folder = isVideo ? 'videos' : 'images';
    return {
      kind: isVideo ? 'video' : 'image',
      url: `/uploads/${folder}/${file.filename}`,
      storageKey: '',
    };
  }

  try {
    const result = isVideo
      ? await cloudinary.uploader.upload_large(file.path, {
          folder: 'swaphub-marketplace/videos',
          resource_type: 'video',
          chunk_size: 6 * 1024 * 1024,
        })
      : await cloudinary.uploader.upload(file.path, {
          folder: 'swaphub-marketplace/images',
          resource_type: 'image',
        });

    return {
      kind: isVideo ? 'video' : 'image',
      url: result.secure_url,
      storageKey: result.public_id,
    };
  } finally {
    fs.unlink(file.path, () => {});
  }
}

export async function deleteStoredMedia(mediaRow) {
  if (!mediaRow) return;
  if (mediaRow.storage_key && isCloudinaryEnabled) {
    try {
      await cloudinary.uploader.destroy(mediaRow.storage_key, {
        resource_type: mediaRow.kind === 'video' ? 'video' : 'image',
      });
    } catch {
      // Best-effort cleanup
    }
    return;
  }

  if (mediaRow.url && mediaRow.url.startsWith('/uploads/')) {
    const relative = mediaRow.url.replace(/^\/uploads\//, '');
    const fullPath = path.resolve(UPLOADS_ROOT, relative);
    if (fullPath.startsWith(UPLOADS_ROOT)) {
      fs.unlink(fullPath, () => {});
    }
  }
}
