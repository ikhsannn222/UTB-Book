import { z } from 'zod';

export const registerSchema = z.object({
  nim: z
    .string()
    .trim()
    .min(5, 'NIM minimal 5 karakter')
    .max(30, 'NIM maksimal 30 karakter')
    .regex(/^[A-Za-z0-9-]+$/, 'NIM hanya boleh berisi huruf, angka, atau tanda hubung'),
  name: z.string().trim().min(3, 'Nama lengkap minimal 3 karakter').max(150),
  email: z
    .string()
    .trim()
    .email('Format email tidak valid')
    .max(150),
  whatsappNumber: z
    .string()
    .trim()
    .min(9, 'Nomor WhatsApp minimal 9 digit')
    .max(20, 'Nomor WhatsApp maksimal 20 digit')
    .regex(/^[0-9+\-\s]+$/, 'Format nomor WhatsApp tidak valid'),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter').max(100),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'NIM atau Email wajib diisi'),
  password: z.string().min(1, 'Kata sandi wajib diisi'),
});

export const createUserSchema = z.object({
  nim: z.string().trim().min(3, 'NIM / ID minimal 3 karakter').max(50),
  name: z.string().trim().min(3, 'Nama minimal 3 karakter').max(150),
  email: z.string().trim().email('Email tidak valid').max(150),
  whatsappNumber: z.string().trim().min(9, 'Nomor WhatsApp wajib diisi').max(25),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter').max(100),
  role: z.enum(['admin', 'petugas', 'mahasiswa']).default('petugas'),
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(3).max(150).optional(),
  email: z.string().trim().email().max(150).optional(),
  whatsappNumber: z.string().trim().min(9).max(25).optional(),
  password: z.string().min(6).max(100).optional().or(z.literal('')),
  role: z.enum(['admin', 'petugas', 'mahasiswa']).optional(),
  isBlocked: z.boolean().optional(),
  dailyCancelCount: z.number().int().min(0).optional(),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Nama kategori minimal 2 karakter').max(100),
  description: z.string().trim().max(500).optional().nullable(),
  colorAccent: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Warna harus format hex (#14534B)')
    .optional(),
});

export const bookSchema = z.object({
  title: z.string().trim().min(1, 'Judul buku wajib diisi').max(255),
  author: z.string().trim().min(1, 'Penulis wajib diisi').max(255),
  publisher: z.string().trim().max(200).optional().nullable(),
  publicationYear: z
    .union([z.number().int().min(1400).max(2100), z.string(), z.null()])
    .optional()
    .transform((v) => {
      if (v === '' || v === null || v === undefined) return null;
      const n = Number(v);
      return Number.isNaN(n) ? null : n;
    }),
  publishedDate: z.string().trim().max(40).optional().nullable(),
  isbn: z
    .string()
    .trim()
    .max(50)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v)),
  googleBooksId: z
    .string()
    .trim()
    .max(100)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v)),
  language: z.string().trim().max(20).optional().nullable(),
  pageCount: z
    .union([z.number().int().min(1), z.string(), z.null()])
    .optional()
    .transform((v) => {
      if (v === '' || v === null || v === undefined) return null;
      const n = Number(v);
      return Number.isNaN(n) ? null : n;
    }),
  categoryId: z
    .union([z.number().int(), z.string(), z.null()])
    .optional()
    .transform((v) => {
      if (v === '' || v === null || v === undefined) return null;
      const n = Number(v);
      return Number.isNaN(n) ? null : n;
    }),
  categoryProdi: z.string().trim().min(1, 'Kategori / Prodi wajib diisi').max(120),
  tags: z.string().trim().max(255).optional().nullable(),
  rackLocation: z.string().trim().min(1, 'Lokasi rak wajib diisi').max(80),
  synopsis: z.string().trim().optional().nullable(),
  coverImage: z.string().trim().max(500).optional().nullable(),
  initialCopies: z
    .union([z.number().int().min(0).max(100), z.string()])
    .optional()
    .transform((v) => (v === undefined || v === '' ? 1 : Number(v))),
});

export const createCopySchema = z.object({
  bookId: z.coerce.number().int().positive('Buku wajib dipilih'),
  count: z.coerce.number().int().min(1).max(50).default(1),
  inventoryCode: z.string().trim().max(80).optional().nullable(),
  rackLocation: z.string().trim().max(80).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
});

export const updateCopySchema = z.object({
  inventoryCode: z.string().trim().min(3).max(80).optional(),
  rackLocation: z.string().trim().max(80).optional().nullable(),
  status: z.enum(['tersedia', 'dibooking', 'dipinjam', 'rusak_hilang']).optional(),
  notes: z.string().trim().max(500).optional().nullable(),
});

export const createBookingSchema = z.object({
  bookId: z.coerce.number().int().positive('ID buku wajib valid'),
});

export const createLoanSchema = z.object({
  nim: z.string().trim().min(3, 'NIM / QR Anggota wajib diisi'),
  qrCode: z.string().trim().min(3, 'Kode QR / Inventaris buku wajib diisi'),
});

export const createReturnSchema = z.object({
  qrCode: z.string().trim().min(3, 'Kode QR / Inventaris buku wajib diisi'),
  condition: z.enum(['bagus', 'rusak_ringan', 'rusak_berat', 'hilang']),
  payImmediately: z.boolean().optional().default(false),
  damageFineAmount: z.coerce.number().int().min(0).optional().default(0),
  replacementNote: z.string().trim().max(500).optional().nullable(),
});

export const payFineSchema = z.object({
  replacementVerified: z.boolean().optional().default(true),
  replacementNote: z.string().trim().max(500).optional().nullable(),
  restoreCopyStatus: z.boolean().optional().default(true),
});

export const reviewSchema = z.object({
  bookId: z.coerce.number().int().positive('Buku wajib valid'),
  rating: z.coerce.number().int().min(1, 'Rating minimal 1 bintang').max(5, 'Rating maksimal 5 bintang'),
  comment: z
    .string()
    .trim()
    .min(5, 'Ulasan minimal 5 karakter')
    .max(2000, 'Ulasan maksimal 2000 karakter'),
});

export const bookRequestSchema = z.object({
  title: z.string().trim().min(2, 'Judul buku wajib diisi').max(255),
  author: z.string().trim().min(2, 'Nama penulis wajib diisi').max(200),
  publisher: z.string().trim().max(200).optional().nullable(),
  reasonCourse: z.string().trim().max(1000).optional().nullable(),
});

export const updateBookRequestSchema = z.object({
  status: z.enum(['diajukan', 'ditinjau', 'disetujui', 'ditolak', 'tersedia']),
  adminNotes: z.string().trim().max(500).optional().nullable(),
});

export const waitingListSchema = z.object({
  bookId: z.coerce.number().int().positive('Buku wajib valid'),
});
