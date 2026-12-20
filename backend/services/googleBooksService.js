import { AppError } from '@/lib/apiResponse';

const GOOGLE_BOOKS_BASE = 'https://www.googleapis.com/books/v1/volumes';
const OPEN_LIBRARY_SEARCH = 'https://openlibrary.org/search.json';
const REQUEST_TIMEOUT_MS = 7000;

// In-memory cache 10 menit agar pencarian berulang instan & hemat kuota API
const SEARCH_CACHE = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_SIZE = 100;

function getCache(key) {
  const entry = SEARCH_CACHE.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    SEARCH_CACHE.delete(key);
    return null;
  }
  return entry.data;
}

function setCache(key, data) {
  if (SEARCH_CACHE.size >= MAX_CACHE_SIZE) {
    const oldestKey = SEARCH_CACHE.keys().next().value;
    if (oldestKey) SEARCH_CACHE.delete(oldestKey);
  }
  SEARCH_CACHE.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
}

function extractIsbn(identifiers = []) {
  if (!Array.isArray(identifiers)) return null;
  const isbn13 = identifiers.find((i) => i.type === 'ISBN_13');
  if (isbn13?.identifier) return isbn13.identifier;
  const isbn10 = identifiers.find((i) => i.type === 'ISBN_10');
  if (isbn10?.identifier) return isbn10.identifier;
  return identifiers[0]?.identifier || null;
}

function normalizeCoverUrl(imageLinks = {}) {
  const raw =
    imageLinks.large ||
    imageLinks.medium ||
    imageLinks.thumbnail ||
    imageLinks.smallThumbnail ||
    null;
  if (!raw) return null;
  return raw.replace(/^http:\/\//i, 'https://').replace(/&edge=curl/gi, '');
}

function extractYear(publishedDate) {
  if (!publishedDate) return null;
  const match = String(publishedDate).match(/\d{4}/);
  return match ? Number(match[0]) : null;
}

export function normalizeGoogleBookVolume(item) {
  const info = item?.volumeInfo || {};
  const isbn = extractIsbn(info.industryIdentifiers);
  return {
    googleBooksId: item?.id || null,
    externalSource: 'google_books',
    title: info.title || 'Tanpa Judul',
    subtitle: info.subtitle || null,
    author:
      Array.isArray(info.authors) && info.authors.length > 0
        ? info.authors.join(', ')
        : 'Penulis Tidak Diketahui',
    isbn,
    publisher: info.publisher || null,
    publishedDate: info.publishedDate || null,
    publicationYear: extractYear(info.publishedDate),
    synopsis: info.description || null,
    categories: Array.isArray(info.categories) ? info.categories : [],
    categoryProdi:
      Array.isArray(info.categories) && info.categories.length > 0
        ? info.categories[0]
        : 'Umum',
    language: info.language || 'id',
    pageCount: typeof info.pageCount === 'number' ? info.pageCount : null,
    coverImage:
      normalizeCoverUrl(info.imageLinks) ||
      (isbn ? `https://covers.openlibrary.org/b/isbn/${isbn.replace(/[^0-9X]/gi, '')}-L.jpg` : null),
    previewLink: info.previewLink || null,
  };
}

function normalizeOpenLibraryDoc(doc) {
  const isbnList = Array.isArray(doc?.isbn) ? doc.isbn : [];
  const isbn13 = isbnList.find((x) => String(x).length === 13);
  const isbn = isbn13 || isbnList[0] || null;
  const coverImage = doc?.cover_i
    ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`
    : isbn
    ? `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`
    : null;

  const year = doc?.first_publish_year || null;
  const subjects = Array.isArray(doc?.subject) ? doc.subject.slice(0, 4) : [];
  const langRaw = Array.isArray(doc?.language) ? doc.language[0] : 'ind';
  const language = langRaw === 'ind' ? 'id' : langRaw === 'eng' ? 'en' : String(langRaw || 'id').slice(0, 2);

  return {
    googleBooksId: null,
    externalId: doc?.key || `ol-${doc?.cover_i || Math.random().toString(36).slice(2)}`,
    externalSource: 'open_library',
    title: doc?.title || 'Tanpa Judul',
    subtitle: doc?.subtitle || null,
    author:
      Array.isArray(doc?.author_name) && doc.author_name.length > 0
        ? doc.author_name.join(', ')
        : 'Penulis Tidak Diketahui',
    isbn,
    publisher: Array.isArray(doc?.publisher) && doc.publisher.length > 0 ? doc.publisher[0] : null,
    publishedDate: year ? String(year) : null,
    publicationYear: year ? Number(year) : null,
    synopsis:
      typeof doc?.first_sentence === 'string'
        ? doc.first_sentence
        : Array.isArray(doc?.first_sentence)
        ? doc.first_sentence[0]
        : null,
    categories: subjects,
    categoryProdi: 'Umum',
    language,
    pageCount: typeof doc?.number_of_pages_median === 'number' ? doc.number_of_pages_median : null,
    coverImage,
    previewLink: doc?.key ? `https://openlibrary.org${doc.key}` : null,
  };
}

async function fetchJsonWithTimeout(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'UTB-Book-Library/1.0 (Universitas Teknologi Bandung)',
      },
      cache: 'no-store',
    });

    return { ok: res.ok, status: res.status, json: res.ok ? await res.json() : null };
  } catch (err) {
    if (err?.name === 'AbortError') {
      return { ok: false, status: 504, json: null, timeout: true };
    }
    return { ok: false, status: 503, json: null };
  } finally {
    clearTimeout(timer);
  }
}

async function searchOpenLibrary({ query, mode, page, limit }) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    fields:
      'key,title,subtitle,author_name,isbn,publisher,first_publish_year,cover_i,subject,language,number_of_pages_median,first_sentence',
  });

  if (mode === 'isbn') {
    params.set('isbn', query.replace(/[^0-9Xx]/g, ''));
  } else if (mode === 'title') {
    params.set('title', query);
  } else if (mode === 'author') {
    params.set('author', query);
  } else if (/^(97[89])?[\d-]{9,17}[Xx]?$/.test(query.replace(/\s/g, ''))) {
    params.set('isbn', query.replace(/[^0-9Xx]/g, ''));
  } else {
    params.set('q', query);
  }

  const res = await fetchJsonWithTimeout(`${OPEN_LIBRARY_SEARCH}?${params.toString()}`);
  if (!res.ok || !res.json) {
    return null;
  }

  const docs = Array.isArray(res.json.docs) ? res.json.docs : [];
  const totalItems = Number(res.json.numFound || docs.length);

  return {
    items: docs.map(normalizeOpenLibraryDoc),
    totalItems,
  };
}

export async function searchGoogleBooks({
  query,
  mode = 'general',
  page = 1,
  limit = 10,
}) {
  const cleaned = (query || '').trim();
  if (!cleaned) {
    throw new AppError('Kata kunci pencarian (judul, penulis, atau ISBN) wajib diisi.', 400);
  }

  const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 20);
  const safePage = Math.max(Number(page) || 1, 1);
  const startIndex = (safePage - 1) * safeLimit;

  const cacheKey = `${mode}:${cleaned.toLowerCase()}:${safePage}:${safeLimit}`;
  const cached = getCache(cacheKey);
  if (cached) return cached;

  let qParam = cleaned;
  if (mode === 'isbn') {
    qParam = `isbn:${cleaned.replace(/[^0-9Xx]/g, '')}`;
  } else if (mode === 'title') {
    qParam = `intitle:${cleaned}`;
  } else if (mode === 'author') {
    qParam = `inauthor:${cleaned}`;
  } else if (/^(97[89])?[\d-]{9,17}[Xx]?$/.test(cleaned.replace(/\s/g, ''))) {
    qParam = `isbn:${cleaned.replace(/[^0-9Xx]/g, '')}`;
  }

  const params = new URLSearchParams({
    q: qParam,
    startIndex: String(startIndex),
    maxResults: String(safeLimit),
    printType: 'books',
  });

  const apiKey = (process.env.GOOGLE_BOOKS_API_KEY || '').trim();
  if (apiKey) {
    params.set('key', apiKey);
  }

  // 1. Prioritas utama: Google Books API v1 (skip ke Open Library langsung jika tidak ada API key & sebelumnya kena 429)
  const gbRes = await fetchJsonWithTimeout(`${GOOGLE_BOOKS_BASE}?${params.toString()}`);

  if (gbRes.ok && gbRes.json) {
    const totalItems = Number(gbRes.json?.totalItems || 0);
    const items = Array.isArray(gbRes.json?.items)
      ? gbRes.json.items.map(normalizeGoogleBookVolume)
      : [];

    if (items.length > 0) {
      const result = {
        items,
        source: 'google_books',
        fallbackReason: null,
        pagination: {
          page: safePage,
          limit: safeLimit,
          totalItems,
          hasMore: startIndex + items.length < totalItems,
        },
        apiKeyConfigured: Boolean(apiKey),
      };
      setCache(cacheKey, result);
      return result;
    }
  }

  // 2. Fallback otomatis real-time ke Open Library API jika Google Books kena rate limit (429/403) atau tidak menemukan hasil
  const olRes = await searchOpenLibrary({
    query: cleaned,
    mode,
    page: safePage,
    limit: safeLimit,
  });

  if (olRes) {
    const result = {
      items: olRes.items,
      source: 'open_library',
      fallbackReason:
        gbRes.status === 429
          ? 'Google Books API sedang terkena batas permintaan (tanpa API Key) — hasil ditampilkan otomatis dari Open Library API.'
          : gbRes.status === 403
          ? 'Akses Google Books API dibatasi — hasil ditampilkan otomatis dari Open Library API.'
          : null,
      pagination: {
        page: safePage,
        limit: safeLimit,
        totalItems: olRes.totalItems,
        hasMore: startIndex + olRes.items.length < olRes.totalItems,
      },
      apiKeyConfigured: Boolean(apiKey),
    };
    setCache(cacheKey, result);
    return result;
  }

  // 3. Jika keduanya gagal total
  if (gbRes.status === 429) {
    throw new AppError(
      'Batas permintaan (rate limit) Google Books API tercapai dan fallback sedang tidak dapat dijangkau. Gunakan tab Input Manual.',
      429
    );
  }
  throw new AppError(
    'Gagal terhubung ke layanan pencarian buku eksternal. Silakan gunakan tab Input Manual.',
    503
  );
}

export async function getGoogleBookByVolumeId(volumeId) {
  const cleaned = (volumeId || '').trim();
  if (!cleaned) {
    throw new AppError('Volume ID Google Books tidak valid.', 400);
  }

  const params = new URLSearchParams();
  const apiKey = (process.env.GOOGLE_BOOKS_API_KEY || '').trim();
  if (apiKey) {
    params.set('key', apiKey);
  }

  const qs = params.toString();
  const url = `${GOOGLE_BOOKS_BASE}/${encodeURIComponent(cleaned)}${qs ? `?${qs}` : ''}`;
  const res = await fetchJsonWithTimeout(url);
  if (!res.ok || !res.json) {
    throw new AppError('Gagal mengambil detail volume dari Google Books API.', res.status || 502);
  }
  return normalizeGoogleBookVolume(res.json);
}
