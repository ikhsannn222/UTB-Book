import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function GET(request) {
  try {
    const { error } = await requireAuth(request, ['admin', 'petugas']);
    if (error) return fail(error.message, error.status, undefined, request);

    const { searchParams } = new URL(request.url);
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    const dateFilter = {};
    if (from) dateFilter.gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      dateFilter.lte = end;
    }

    const hasDate = Object.keys(dateFilter).length > 0;

    const [loans, bookings, fines, copiesByStatus] = await Promise.all([
      prisma.loan.findMany({
        where: hasDate ? { loanDate: dateFilter } : {},
        include: {
          user: { select: { nim: true, name: true } },
          bookCopy: { include: { book: { select: { title: true, categoryProdi: true } } } },
          fine: true,
        },
        orderBy: { loanDate: 'desc' },
      }),
      prisma.booking.findMany({
        where: hasDate ? { bookedAt: dateFilter } : {},
        select: { status: true },
      }),
      prisma.fine.findMany({
        where: hasDate ? { createdAt: dateFilter } : {},
        include: {
          loan: {
            include: {
              user: { select: { nim: true, name: true } },
              bookCopy: { include: { book: { select: { title: true } } } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.bookCopy.groupBy({
        by: ['status'],
        _count: { id: true },
      }),
    ]);

    const conditionSummary = { bagus: 0, rusak_ringan: 0, rusak_berat: 0, hilang: 0 };
    for (const l of loans) {
      if (l.returnCondition && conditionSummary[l.returnCondition] !== undefined) {
        conditionSummary[l.returnCondition] += 1;
      }
    }

    const bookingSummary = { aktif: 0, selesai: 0, batal: 0, hangus: 0 };
    for (const b of bookings) {
      if (bookingSummary[b.status] !== undefined) bookingSummary[b.status] += 1;
    }

    return ok(
      {
        summary: {
          totalLoans: loans.length,
          returnedLoans: loans.filter((l) => l.status === 'kembali').length,
          overdueLoans: loans.filter((l) => l.status === 'terlambat').length,
          totalBookings: bookings.length,
          bookingSummary,
          conditionSummary,
          totalFinesPaid: fines.filter((f) => f.isPaid).reduce((a, b) => a + b.totalAmount, 0),
          totalFinesUnpaid: fines.filter((f) => !f.isPaid).reduce((a, b) => a + b.totalAmount, 0),
          copiesByStatus: copiesByStatus.map((c) => ({ status: c.status, count: c._count.id })),
        },
        loans,
        fines,
      },
      'Laporan perpustakaan berhasil dimuat.',
      200,
      undefined,
      request
    );
  } catch (err) {
    return handleRouteError(err, request);
  }
}
