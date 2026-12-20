import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';
import { createReturnSchema } from '@/modules/validators';
import { processReturn } from '@/services/returnService';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function GET(request) {
  try {
    const { error, user } = await requireAuth(request);
    if (error) return fail(error.message, error.status, undefined, request);

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get('search') || '').trim();
    const condition = searchParams.get('condition');

    const where = { status: 'kembali' };
    if (user.role === 'mahasiswa') where.userId = user.id;
    if (condition) where.returnCondition = condition;
    if (search) {
      where.OR = [
        { user: { name: { contains: search } } },
        { user: { nim: { contains: search } } },
        { bookCopy: { inventoryCode: { contains: search } } },
        { bookCopy: { book: { title: { contains: search } } } },
      ];
    }

    const returns = await prisma.loan.findMany({
      where,
      include: {
        user: { select: { id: true, nim: true, name: true, email: true } },
        bookCopy: {
          include: {
            book: { select: { id: true, title: true, author: true, coverImage: true, categoryProdi: true } },
          },
        },
        fine: {
          include: {
            confirmedByPetugas: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { returnedAt: 'desc' },
    });

    // Untuk mahasiswa, lampirkan info ulasan miliknya per buku agar bisa langsung memberi/edit ulasan di halaman Riwayat Pengembalian (Revisi Wajib #8)
    let myReviewsMap = new Map();
    let hasUnpaidFines = false;
    if (user.role === 'mahasiswa') {
      const [myReviews, unpaidCount] = await Promise.all([
        prisma.review.findMany({ where: { userId: user.id } }),
        prisma.fine.count({ where: { isPaid: false, loan: { userId: user.id } } }),
      ]);
      myReviewsMap = new Map(myReviews.map((r) => [r.bookId, r]));
      hasUnpaidFines = unpaidCount > 0;
    }

    const enriched = returns.map((r) => ({
      ...r,
      myReview: myReviewsMap.get(r.bookCopy.bookId) || null,
      canReviewNow: user.role === 'mahasiswa' ? !hasUnpaidFines : false,
    }));

    return ok(enriched, 'Riwayat pengembalian berhasil dimuat.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}

export async function POST(request) {
  try {
    const { error, user } = await requireAuth(request, ['admin', 'petugas']);
    if (error) return fail(error.message, error.status, undefined, request);

    const body = await request.json();
    const parsed = createReturnSchema.parse(body);

    const result = await processReturn({
      ...parsed,
      petugasId: user.id,
    });

    return ok(
      result,
      'Pengembalian buku berhasil diproses.',
      201,
      undefined,
      request
    );
  } catch (err) {
    return handleRouteError(err, request);
  }
}
