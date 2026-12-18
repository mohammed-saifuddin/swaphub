const DB_NAME = 'swaphub_marketplace_db';
const DB_VERSION = 1;
const MEDIA_STORE = 'media_blobs';
const LISTINGS_STORE = 'user_listings';

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(MEDIA_STORE)) {
        db.createObjectStore(MEDIA_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(LISTINGS_STORE)) {
        db.createObjectStore(LISTINGS_STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveMediaBlob(id, blob, meta = {}) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(MEDIA_STORE, 'readwrite');
    const store = tx.objectStore(MEDIA_STORE);
    store.put({
      id,
      blob,
      type: meta.type || blob.type,
      name: meta.name || 'media',
      size: blob.size,
      duration: meta.duration || null,
      createdAt: Date.now(),
    });
    tx.oncomplete = () => resolve(id);
    tx.onerror = () => reject(tx.error);
  });
}

export async function getMediaBlob(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(MEDIA_STORE, 'readonly');
    const store = tx.objectStore(MEDIA_STORE);
    const req = store.get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteMediaBlob(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(MEDIA_STORE, 'readwrite');
    const store = tx.objectStore(MEDIA_STORE);
    store.delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveUserListing(listing) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(LISTINGS_STORE, 'readwrite');
    const store = tx.objectStore(LISTINGS_STORE);
    store.put(listing);
    tx.oncomplete = () => resolve(listing);
    tx.onerror = () => reject(tx.error);
  });
}

export async function getAllUserListings() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(LISTINGS_STORE, 'readonly');
    const store = tx.objectStore(LISTINGS_STORE);
    const req = store.getAll();
    req.onsuccess = () => {
      const items = req.result || [];
      items.sort((a, b) => b.createdAt - a.createdAt);
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteUserListing(listing) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([LISTINGS_STORE, MEDIA_STORE], 'readwrite');
    tx.objectStore(LISTINGS_STORE).delete(listing.id);
    const mediaStore = tx.objectStore(MEDIA_STORE);
    for (const item of listing.media || []) {
      if (item.storageId) {
        mediaStore.delete(item.storageId);
      }
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function hydrateListingMedia(listing) {
  const hydratedMedia = await Promise.all(
    (listing.media || []).map(async (item) => {
      if (item.storageId) {
        const record = await getMediaBlob(item.storageId);
        if (record && record.blob) {
          return {
            ...item,
            url: URL.createObjectURL(record.blob),
            isObjectUrl: true,
          };
        }
      }
      return item;
    })
  );
  return {
    ...listing,
    media: hydratedMedia.filter((m) => Boolean(m.url)),
  };
}
