import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { getAuthUser, requireAuth } from '@/lib/auth';
import { bookSchema } from '@/modules/validators';
import { expireOverdueBookings } from '@/services/bookingService';
import { checkReviewEligibility } from '@/services/reviewService';
import { getBusinessRules } from '@/services/settingsService';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function GET(request, context) {
  try {
    await expireOverdueBookings();
    const { id } = await context.params;
    const bookId = Number(id);
    if (Number.isNaN(bookId)) {
      return fail('ID buku tidak valid.', 400, undefined, request);
    }

    const currentUser = await getAuthUser(request);

    const book = await prisma.book.findUnique({
      where: { id: bookId },
      include: {
        category: true,
        copies: {
          orderBy: { inventoryCode: 'asc' },
        },
        reviews: {
          where:
            currentUser && ['admin', 'petugas'].includes(currentUser.role)
              ? {}
              : { isHidden: false },
          include: {
            user: { select: { id: true, nim: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
        waitlists: {
          where: { status: 'waiting' },
          orderBy: { createdAt: 'asc' },
          select: { id: true, userId: true, createdAt: true },
        },
      },
    });

    if (!book) {
      return fail('Buku tidak ditemukan.', 404, undefined, request);
    }

    const visibleReviews = book.reviews.filter((r) => !r.isHidden);
    const reviewCount = visibleReviews.length;
    const averageRating =
      reviewCount > 0
        ? Number((visibleReviews.reduce((acc, r) => acc + r.rating, 0) / reviewCount).toFixed(1))
        : 0;

    let userContext = null;
    if (currentUser && currentUser.role === 'mahasiswa') {
      const [rules, eligibility, activeBooking, activeLoan, activeLoansCount, activeBookingsCount] =
        await Promise.all([
          getBusinessRules(),
          checkReviewEligibility({ userId: currentUser.id, bookId }),
          prisma.booking.findFirst({
            where: { userId: currentUser.id, status: 'aktif', bookCopy: { bookId } },
            include: { bookCopy: true },
          }),
          prisma.loan.findFirst({
            where: {
              userId: currentUser.id,
              status: { in: ['aktif', 'terlambat'] },
              bookCopy: { bookId },
            },
            include: { bookCopy: true },
          }),
          prisma.loan.count({
            where: { userId: currentUser.id, status: { in: ['aktif', 'terlambat'] } },
          }),
          prisma.booking.count({
            where: { userId: currentUser.id, status: 'aktif' },
          }),
        ]);

      const waitlistIdx = book.waitlists.findIndex((w) => w.userId === currentUser.id);
      userContext = {
        canReview: eligibility.canReview,
        reviewBlockReason: eligibility.reason,
        myReview: eligibility.existingReview,
        activeBooking,
        activeLoan,
        isBlocked: currentUser.isBlocked,
        quotaUsed: activeLoansCount + activeBookingsCount,
        quotaMax: rules.max_active_books,
        quotaRemaining: Math.max(rules.max_active_books - (activeLoansCount + activeBookingsCount), 0),
        activeLoansCount,
        activeBookingsCount,
        inWaitingList: waitlistIdx !== -1,
        waitingListPosition: waitlistIdx !== -1 ? waitlistIdx + 1 : null,
        waitingListId: waitlistIdx !== -1 ? book.waitlists[waitlistIdx].id : null,
      };
    }

    const total = book.copies.length;
    const available = book.copies.filter((c) => c.status === 'tersedia').length;
    const isNewCollection =
      Date.now() - new Date(book.createdAt).getTime() <= 30 * 24 * 60 * 60 * 1000;

    return ok(
      {
        ...book,
        isNewCollection,
        stock: {
          total,
          available,
          booked: book.copies.filter((c) => c.status === 'dibooking').length,
          loaned: book.copies.filter((c) => c.status === 'dipinjam').length,
          damagedOrLost: book.copies.filter((c) => c.status === 'rusak_hilang').length,
        },
        averageRating,
        reviewCount,
        waitlistCount: book.waitlists.length,
        userContext,
      },
      'Detail buku berhasil dimuat.',
      200,
      undefined,
      request
    );
  } catch (err) {
    return handleRouteError(err, request);
  }
}

export async function PUT(request, context) {
  try {
    const { error } = await requireAuth(request, ['admin', 'petugas']);
    if (error) return fail(error.message, error.status, undefined, request);

    const { id } = await context.params;
    const bookId = Number(id);
    const body = await request.json();
    const parsed = bookSchema.partial().parse(body);

    const existing = await prisma.book.findUnique({ where: { id: bookId } });
    if (!existing) return fail('Buku tidak ditemukan.', 404, undefined, request);

    let categoryId = parsed.categoryId !== undefined ? parsed.categoryId : existing.categoryId;
    if (parsed.categoryProdi && !parsed.categoryId) {
      const cat = await prisma.category.findFirst({ where: { name: parsed.categoryProdi } });
      if (cat) categoryId = cat.id;
    }

    const updated = await prisma.book.update({
      where: { id: bookId },
      data: {
        title: parsed.title ?? existing.title,
        author: parsed.author ?? existing.author,
        publisher: parsed.publisher !== undefined ? parsed.publisher : existing.publisher,
        publicationYear:
          parsed.publicationYear !== undefined ? parsed.publicationYear : existing.publicationYear,
        publishedDate:
          parsed.publishedDate !== undefined ? parsed.publishedDate : existing.publishedDate,
        isbn: parsed.isbn !== undefined ? parsed.isbn : existing.isbn,
        language: parsed.language !== undefined ? parsed.language : existing.language,
        pageCount: parsed.pageCount !== undefined ? parsed.pageCount : existing.pageCount,
        categoryId,
        categoryProdi: parsed.categoryProdi ?? existing.categoryProdi,
        tags: parsed.tags !== undefined ? parsed.tags : existing.tags,
        rackLocation: parsed.rackLocation ?? existing.rackLocation,
        synopsis: parsed.synopsis !== undefined ? parsed.synopsis : existing.synopsis,
        coverImage: parsed.coverImage !== undefined ? parsed.coverImage : existing.coverImage,
      },
      include: { copies: true, category: true },
    });

    return ok(updated, 'Data buku berhasil diperbarui.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}

export async function DELETE(request, context) {
  try {
    const { error } = await requireAuth(request, ['admin']);
    if (error) return fail(error.message, error.status, undefined, request);

    const { id } = await context.params;
    const bookId = Number(id);

    const activeRefs = await prisma.bookCopy.count({
      where: {
        bookId,
        status: { in: ['dibooking', 'dipinjam'] },
      },
    });

    if (activeRefs > 0) {
      return fail(
        'Buku tidak dapat dihapus karena masih memiliki eksemplar yang sedang dipinjam atau dibooking.',
        409,
        undefined,
        request
      );
    }

    await prisma.book.delete({ where: { id: bookId } });
    return ok(null, 'Buku beserta seluruh eksemplarnya berhasil dihapus.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}
