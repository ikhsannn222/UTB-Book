import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function GET(request) {
  try {
    const { error, user } = await requireAuth(request);
    if (error) return fail(error.message, error.status, undefined, request);

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status'); // paid | unpaid
    const search = (searchParams.get('search') || '').trim();

    const where = {};
    if (user.role === 'mahasiswa') {
      where.loan = { userId: user.id };
    }
    if (status === 'paid') where.isPaid = true;
    if (status === 'unpaid') where.isPaid = false;

    if (search) {
      where.loan = {
        ...(where.loan || {}),
        OR: [
          { user: { name: { contains: search } } },
          { user: { nim: { contains: search } } },
          { bookCopy: { inventoryCode: { contains: search } } },
          { bookCopy: { book: { title: { contains: search } } } },
        ],
      };
    }

    const fines = await prisma.fine.findMany({
      where,
      include: {
        loan: {
          include: {
            user: { select: { id: true, nim: true, name: true, email: true, whatsappNumber: true, isBlocked: true } },
            bookCopy: {
              include: {
                book: { select: { id: true, title: true, author: true } },
              },
            },
          },
        },
        confirmedByPetugas: { select: { id: true, nim: true, name: true } },
      },
      orderBy: [{ isPaid: 'asc' }, { createdAt: 'desc' }],
    });

    const summary = {
      totalCount: fines.length,
      unpaidCount: fines.filter((f) => !f.isPaid).length,
      paidCount: fines.filter((f) => f.isPaid).length,
      totalUnpaidAmount: fines.filter((f) => !f.isPaid).reduce((a, b) => a + b.totalAmount, 0),
      totalPaidAmount: fines.filter((f) => f.isPaid).reduce((a, b) => a + b.totalAmount, 0),
    };

    return ok(fines, 'Daftar denda berhasil dimuat.', 200, { summary }, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}
