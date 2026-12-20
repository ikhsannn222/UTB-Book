import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { getAuthUser, requireAuth } from '@/lib/auth';
import { reviewSchema } from '@/modules/validators';
import { submitReview } from '@/services/reviewService';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function GET(request) {
  try {
    const currentUser = await getAuthUser(request);
    const { searchParams } = new URL(request.url);
    const bookId = searchParams.get('bookId');
    const includeHidden =
      searchParams.get('includeHidden') === 'true' &&
      currentUser &&
      ['admin', 'petugas'].includes(currentUser.role);

    const where = {};
    if (bookId) where.bookId = Number(bookId);
    if (!includeHidden) where.isHidden = false;

    const reviews = await prisma.review.findMany({
      where,
      include: {
        user: { select: { id: true, nim: true, name: true } },
        book: { select: { id: true, title: true, author: true, coverImage: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return ok(reviews, 'Daftar ulasan berhasil dimuat.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}

export async function POST(request) {
  try {
    const { error, user } = await requireAuth(request, ['mahasiswa']);
    if (error) return fail(error.message, error.status, undefined, request);

    const body = await request.json();
    const parsed = reviewSchema.parse(body);

    const result = await submitReview({
      userId: user.id,
      bookId: parsed.bookId,
      rating: parsed.rating,
      comment: parsed.comment,
    });

    return ok(
      result.review,
      result.isUpdated
        ? 'Ulasan Anda berhasil diperbarui.'
        : 'Terima kasih! Ulasan dan rating Anda berhasil dipublikasikan.',
      result.isUpdated ? 200 : 201,
      undefined,
      request
    );
  } catch (err) {
    return handleRouteError(err, request);
  }
}
