// Daftar kata terlarang moderasi komentar UTB-Book (sesuai PDF Rancangan Lengkap hal. 21-25)

export const BLACKLIST_WORDS = [
  // 1. Kata kasar & umpatan umum (Bahasa Indonesia & Daerah)
  'anjing', 'anjir', 'anjay', 'babi', 'monyet', 'kunyuk', 'bajingan', 'bangsat',
  'keparat', 'brengsek', 'sialan', 'kampret', 'setan', 'iblis', 'jancok', 'jancuk',
  'cuk', 'cok', 'asu', 'perek', 'lonte', 'pecun', 'pelacur', 'sundal', 'jablay',
  'bencong', 'banci', 'homo', 'lesbi', 'tolol', 'goblok', 'goblog', 'bego', 'bodoh',
  'idiot', 'dungu', 'bloon', 'oon', 'sarap', 'gila', 'sintig', 'sinting', 'cacat', 'autis',
  // 2. Kata-kata vulgar & pornografi
  'kontol', 'memek', 'jembut', 'peju', 'ngewe', 'ngentot', 'entot', 'coli', 'colmek',
  'bokep', 'porno', 'mesum', 'bugil', 'telanjang', 'toket', 'tetek', 'payudara',
  'pantat', 'itil', 'peler', 'zakar', 'vagina', 'penis', 'masturbasi', 'sange',
  'horny', 'bispak', 'bo',
  // 3. Kata kasar Bahasa Inggris
  'fuck', 'fucking', 'shit', 'bitch', 'asshole', 'bastard', 'dick', 'pussy',
  'slut', 'whore', 'motherfucker', 'wtf', 'stfu',
  // 4. Spam, judi online, pinjol & promosi ilegal
  'slot', 'gacor', 'maxwin', 'zeus', 'olympus', 'pragmatic', 'togel', 'judi', 'judol',
  'betting', 'kasino', 'casino', 'bandar', 'depo', 'deposit', 'withdraw', 'wd',
  'scatter', 'jp', 'jackpot', 'pinjol', 'pinjaman online', 'dana cepat', 'cair cepat',
  'gestun', 'open bo', 'vcs', 'jual followers', 'suntik followers', 'klik link',
  'cek bio', 'info loker palsu', 'investasi bodong', 'penipu', 'penipuan',
  // 5. SARA & ujaran kebencian
  'kafir', 'murtad', 'sesat', 'cina', 'pribumi', 'rasis', 'teroris', 'komunis', 'pki',
];

export const BLACKLIST_URL_PATTERNS = [
  'http://',
  'https://',
  'www.',
  '.com',
  '.net',
  '.xyz',
  '.site',
  '.online',
  'bit.ly',
  'tinyurl',
  's.id',
  'wa.me',
  't.me',
];

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Memeriksa komentar terhadap daftar kata terlarang secara case-insensitive.
 * Mengembalikan { blocked: boolean, matchedTerm: string | null }
 */
export function checkBlacklistedComment(text, extraWords = []) {
  if (!text || typeof text !== 'string') {
    return { blocked: false, matchedTerm: null };
  }

  const normalized = text.toLowerCase();

  // Cek pola URL / spam tautan luar (substring match)
  for (const pattern of BLACKLIST_URL_PATTERNS) {
    if (normalized.includes(pattern)) {
      return { blocked: true, matchedTerm: pattern, reason: 'tautan eksternal/spam URL' };
    }
  }

  const allWords = [...BLACKLIST_WORDS, ...extraWords.filter(Boolean).map((w) => w.toLowerCase().trim())];

  for (const word of allWords) {
    if (!word) continue;
    // Gunakan word boundary untuk menghindari false-positive pada kata akademis normal
    // (misal "bo" tidak memblokir kata "buku"/"book", "jp" tidak memblokir kata lain)
    const regex = new RegExp(`(^|[^a-z0-9])${escapeRegex(word)}($|[^a-z0-9])`, 'i');
    if (regex.test(normalized)) {
      return { blocked: true, matchedTerm: word, reason: 'kata terlarang/tidak pantas' };
    }
  }

  return { blocked: false, matchedTerm: null };
}
