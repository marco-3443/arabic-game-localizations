const CACHE_STORAGE_KEY = 'agl_tr_cache_v1';
const memoryCache = new Map();

export function hasArabicText(text) {
  return /[\u0600-\u06FF]/.test(String(text || ''));
}

function loadSessionCache() {
  try {
    const raw = sessionStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveSessionCache(key, value) {
  try {
    const store = loadSessionCache();
    store[key] = value;
    const keys = Object.keys(store);
    if (keys.length > 350) {
      delete store[keys[0]];
    }
    sessionStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

export async function translateText(text, targetLang = 'en') {
  const clean = String(text || '').trim();
  if (!clean) return '';

  const tl = targetLang === 'ar' ? 'ar' : 'en';
  const cacheKey = `${tl}::${clean}`;

  if (memoryCache.has(cacheKey)) {
    return memoryCache.get(cacheKey);
  }

  const sessionStore = loadSessionCache();
  if (typeof sessionStore[cacheKey] === 'string' && sessionStore[cacheKey]) {
    memoryCache.set(cacheKey, sessionStore[cacheKey]);
    return sessionStore[cacheKey];
  }

  const endpoint = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${tl}&dt=t&q=${encodeURIComponent(clean)}`;
  const res = await fetch(endpoint);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = await res.json();
  const segments = Array.isArray(data?.[0]) ? data[0] : [];
  const translated = segments
    .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
    .join('')
    .trim();

  if (!translated) {
    return clean;
  }

  memoryCache.set(cacheKey, translated);
  saveSessionCache(cacheKey, translated);
  return translated;
}

export async function autoTranslateToEn(text, fallback = '') {
  const clean = String(text || '').trim();
  if (!clean) return fallback;
  if (!hasArabicText(clean)) return clean;
  try {
    const translated = await translateText(clean, 'en');
    return translated || fallback;
  } catch {
    return fallback;
  }
}
