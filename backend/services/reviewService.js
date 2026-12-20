import prisma from '@/lib/prisma';
import { AppError } from '@/lib/apiResponse';
import { checkBlacklistedComment } from '@/lib/blacklist';
import { getBusinessRules } from './settingsService';

/**
 * Memeriksa apakah mahasiswa berhak mengulas suatu buku (PDF hal. 12):
 * - Sudah menyelesaikan peminjaman buku tersebut (status = kembali)
 * - Tidak memiliki tanggungan denda aktif yang belum lunas
 */
export async function checkReviewEligibility({ userId, bookId }) {
  const [completedLoan, unpaidFineCount, existingReview] = await Promise.all([
    prisma.loan.findFirst({
      where: {
        userId,
        status: 'kembali',
        bookCopy: { bookId },
      },
    }),
    prisma.fine.count({
      where: {
        isPaid: false,
        loan: { userId },
      },
    }),
    prisma.review.findUnique({
      where: {
        userId_bookId: { userId, bookId },
      },
    }),
  ]);

  if (!completedLoan) {
    return {
      canReview: false,
      reason: 'Fitur ulasan hanya terbuka setelah Anda menyelesaikan peminjaman buku ini.',
      existingReview,
    };
  }

  if (unpaidFineCount > 0) {
    return {
      canReview: false,
      reason: 'Anda masih memiliki tanggungan denda aktif. Lunasi denda terlebih dahulu untuk memberikan ulasan.',
      existingReview,
    };
  }

  return {
    canReview: true,
    reason: null,
    existingReview,
  };
}

/**
 * Membuat atau memperbarui ulasan (maks 1 ulasan per judul per mahasiswa; validasi blacklist otomatis)
 */
export async function submitReview({ userId, bookId, rating, comment }) {
  const rules = await getBusinessRules();
  const extraWords = (rules.extra_blacklist_words || '')
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean);

  // 1. Validasi blacklist kata terlarang secara case-insensitive
  const check = checkBlacklistedComment(comment, extraWords);
  if (check.blocked) {
    throw new AppError(
      `Ulasan ditolak otomatis oleh sistem moderasi karena mengandung ${check.reason} ("${check.matchedTerm}"). Silakan perbaiki kalimat Anda dengan bahasa yang sopan dan akademis.`,
      422
    );
  }

  // 2. Validasi hak ulas mahasiswa
  const eligibility = await checkReviewEligibility({ userId, bookId });
  if (!eligibility.canReview) {
    throw new AppError(eligibility.reason, 403);
  }

  // 3. Upsert: 1 mahasiswa maksimal 1 ulasan per judul buku (dapat diedit oleh penulisnya)
  const saved = await prisma.review.upsert({
    where: {
      userId_bookId: { userId, bookId },
    },
    update: {
      rating,
      comment,
      isHidden: false,
    },
    create: {
      userId,
      bookId,
      rating,
      comment,
      isHidden: false,
    },
    include: {
      user: { select: { id: true, nim: true, name: true } },
      book: { select: { id: true, title: true } },
    },
  });

  return {
    review: saved,
    isUpdated: Boolean(eligibility.existingReview),
  };
}
