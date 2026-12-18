const TOKEN_KEY = 'swaphub_auth_token_v1';
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export function resolveMediaUrl(url) {
  if (!url) return url;
  if (url.startsWith('/uploads/') && API_BASE) {
    return `${API_BASE}${url}`;
  }
  return url;
}

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

async function apiRequest(path, options = {}) {
  const token = getAuthToken();
  const headers = { ...(options.headers || {}) };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (!API_BASE && typeof window !== 'undefined' && window.location.hostname !== 'localhost') {
      throw new Error(
        'Backend URL (VITE_API_URL) is not configured in Vercel Environment Variables. Set VITE_API_URL and redeploy.'
      );
    }
    throw new Error(`Unexpected response from server (${res.status}).`);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function registerUser(payload) {
  return apiRequest('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginUser(payload) {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchCurrentUser() {
  return apiRequest('/api/auth/me');
}

export function fetchListings(filters = {}) {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.category && filters.category !== 'all') params.set('category', filters.category);
  if (filters.location && filters.location !== 'All Locations') {
    params.set('location', filters.location);
  }
  if (filters.mediaType && filters.mediaType !== 'all') {
    params.set('mediaType', filters.mediaType);
  }
  if (filters.sort) params.set('sort', filters.sort);
  if (filters.favoritesOnly) params.set('favoritesOnly', 'true');
  if (filters.myAdsOnly) params.set('myAdsOnly', 'true');

  const query = params.toString();
  return apiRequest(`/api/listings${query ? `?${query}` : ''}`);
}

export function createListingWithProgress(formData, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE}/api/listings`);

    const token = getAuthToken();
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === 'function') {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch {
        // Ignore parse error
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data);
      } else {
        reject(new Error(data.error || `Upload failed (${xhr.status})`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading listing. Is the backend running?'));
    };

    xhr.send(formData);
  });
}

export function deleteListing(id) {
  return apiRequest(`/api/listings/${id}`, { method: 'DELETE' });
}

export function fetchFavorites() {
  return apiRequest('/api/favorites');
}

export function addFavorite(listingId) {
  return apiRequest(`/api/favorites/${listingId}`, { method: 'POST' });
}

export function removeFavorite(listingId) {
  return apiRequest(`/api/favorites/${listingId}`, { method: 'DELETE' });
}

export function fetchMessages(listingId) {
  return apiRequest(`/api/listings/${listingId}/messages`);
}

export function sendMessage(listingId, text) {
  return apiRequest(`/api/listings/${listingId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
}
