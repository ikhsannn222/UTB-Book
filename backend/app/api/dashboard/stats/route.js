import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';
import { expireOverdueBookings } from '@/services/bookingService';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function GET(request) {
  try {
    const { error } = await requireAuth(request, ['admin', 'petugas']);
    if (error) return fail(error.message, error.status, undefined, request);

    await expireOverdueBookings();

    const [
      totalTitles,
      totalCopies,
      availableCopies,
      totalStudents,
      blockedStudents,
      activeLoans,
      overdueLoans,
      activeBookings,
      waitingListActive,
      pendingRequests,
      unpaidFinesAgg,
      paidFinesAgg,
      allLoansForChart,
      recentLoans,
      recentBookings,
    ] = await Promise.all([
      prisma.book.count(),
      prisma.bookCopy.count(),
      prisma.bookCopy.count({ where: { status: 'tersedia' } }),
      prisma.user.count({ where: { role: 'mahasiswa' } }),
      prisma.user.count({ where: { role: 'mahasiswa', isBlocked: true } }),
      prisma.loan.count({ where: { status: { in: ['aktif', 'terlambat'] } } }),
      prisma.loan.count({ where: { status: 'terlambat' } }),
      prisma.booking.count({ where: { status: 'aktif' } }),
      prisma.waitingList.count({ where: { status: 'waiting' } }),
      prisma.bookRequest.count({ where: { status: { in: ['diajukan', 'ditinjau'] } } }),
      prisma.fine.aggregate({ where: { isPaid: false }, _sum: { totalAmount: true }, _count: true }),
      prisma.fine.aggregate({ where: { isPaid: true }, _sum: { totalAmount: true }, _count: true }),
      prisma.loan.findMany({
        select: { id: true, loanDate: true, status: true, bookCopy: { select: { bookId: true } } },
        orderBy: { loanDate: 'asc' },
      }),
      prisma.loan.findMany({
        take: 6,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { nim: true, name: true } },
          bookCopy: { include: { book: { select: { title: true } } } },
        },
      }),
      prisma.booking.findMany({
        take: 5,
        orderBy: { bookedAt: 'desc' },
        include: {
          user: { select: { nim: true, name: true } },
          bookCopy: { include: { book: { select: { title: true } } } },
        },
      }),
    ]);

    // Grafik peminjaman 6 bulan terakhir (berdasarkan data real DB)
    const now = new Date();
    const monthlyMap = new Map();
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthlyMap.set(key, {
        month: `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`,
        peminjaman: 0,
        dikembalikan: 0,
      });
    }

    const bookLoanFreq = new Map();
    for (const loan of allLoansForChart) {
      const d = new Date(loan.loanDate);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (monthlyMap.has(key)) {
        const entry = monthlyMap.get(key);
        entry.peminjaman += 1;
        if (loan.status === 'kembali') entry.dikembalikan += 1;
      }
      const bId = loan.bookCopy.bookId;
      bookLoanFreq.set(bId, (bookLoanFreq.get(bId) || 0) + 1);
    }

    // Buku populer dari frekuensi peminjaman DB
    const topBookIds = [...bookLoanFreq.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id]) => id);

    const popularBooksRaw = await prisma.book.findMany({
      where: topBookIds.length > 0 ? { id: { in: topBookIds } } : {},
      take: 5,
      include: {
        copies: { select: { status: true } },
        reviews: { where: { isHidden: false }, select: { rating: true } },
      },
    });

    const popularBooks = popularBooksRaw
      .map((b) => ({
        id: b.id,
        title: b.title,
        author: b.author,
        categoryProdi: b.categoryProdi,
        coverImage: b.coverImage,
        borrowCount: bookLoanFreq.get(b.id) || 0,
        availableCopies: b.copies.filter((c) => c.status === 'tersedia').length,
        totalCopies: b.copies.length,
        averageRating:
          b.reviews.length > 0
            ? Number((b.reviews.reduce((s, r) => s + r.rating, 0) / b.reviews.length).toFixed(1))
            : 0,
      }))
      .sort((a, b) => b.borrowCount - a.borrowCount);

    // Distribusi kategori untuk chart
    const categories = await prisma.category.findMany({
      include: { _count: { select: { books: true } } },
    });

    return ok(
      {
        kpi: {
          totalTitles,
          totalCopies,
          availableCopies,
          totalStudents,
          blockedStudents,
          activeLoans,
          overdueLoans,
          activeBookings,
          waitingListActive,
          pendingRequests,
          unpaidFinesTotal: unpaidFinesAgg._sum.totalAmount || 0,
          unpaidFinesCount: unpaidFinesAgg._count || 0,
          paidFinesTotal: paidFinesAgg._sum.totalAmount || 0,
          totalFinesAll:
            (unpaidFinesAgg._sum.totalAmount || 0) + (paidFinesAgg._sum.totalAmount || 0),
        },
        monthlyLoans: [...monthlyMap.values()],
        categoryDistribution: categories.map((c) => ({
          name: c.name,
          books: c._count.books,
          color: c.colorAccent,
        })),
        popularBooks,
        recentLoans,
        recentBookings,
      },
      'Statistik dashboard berhasil dimuat.',
      200,
      undefined,
      request
    );
  } catch (err) {
    return handleRouteError(err, request);
  }
}
