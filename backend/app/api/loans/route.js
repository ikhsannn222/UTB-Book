import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';
import { createLoanSchema } from '@/modules/validators';
import { createLoan } from '@/services/loanService';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function GET(request) {
  try {
    const { error, user } = await requireAuth(request);
    if (error) return fail(error.message, error.status, undefined, request);

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status'); // aktif | terlambat | kembali | open
    const search = (searchParams.get('search') || '').trim();
    const extendedOnly = searchParams.get('extendedOnly') === 'true';

    const where = {};
    if (user.role === 'mahasiswa') {
      where.userId = user.id;
    }
    if (status === 'open') {
      where.status = { in: ['aktif', 'terlambat'] };
    } else if (status) {
      where.status = status;
    }
    if (extendedOnly) {
      where.extensionCount = { gt: 0 };
    }
    if (search) {
      where.OR = [
        { user: { name: { contains: search } } },
        { user: { nim: { contains: search } } },
        { bookCopy: { inventoryCode: { contains: search } } },
        { bookCopy: { book: { title: { contains: search } } } },
      ];
    }

    const loans = await prisma.loan.findMany({
      where,
      include: {
        user: { select: { id: true, nim: true, name: true, email: true, whatsappNumber: true, isBlocked: true } },
        bookCopy: {
          include: {
            book: { select: { id: true, title: true, author: true, coverImage: true, rackLocation: true } },
          },
        },
        verifiedByPetugas: { select: { id: true, nim: true, name: true } },
        fine: true,
      },
      orderBy: { loanDate: 'desc' },
    });

    // Sertakan info apakah buku sedang punya waiting list aktif (untuk status tombol perpanjangan di UI)
    const bookIds = [...new Set(loans.map((l) => l.bookCopy.bookId))];
    const activeWaiters = await prisma.waitingList.findMany({
      where: { bookId: { in: bookIds }, status: 'waiting' },
      select: { bookId: true, userId: true },
    });

    const now = new Date();
    const enriched = loans.map((l) => {
      const hasOtherWaiter = activeWaiters.some(
        (w) => w.bookId === l.bookCopy.bookId && w.userId !== l.userId
      );
      const isPastDue = now > new Date(l.dueDate) && l.status !== 'kembali';
      let canExtend = l.status === 'aktif' && !isPastDue && l.extensionCount < 1 && !hasOtherWaiter;
      let extendBlockReason = null;

      if (l.status === 'kembali') extendBlockReason = 'Sudah dikembalikan';
      else if (l.status === 'terlambat' || isPastDue) extendBlockReason = 'Melewati jatuh tempo';
      else if (l.extensionCount >= 1) extendBlockReason = 'Sudah diperpanjang maksimal 1x';
      else if (hasOtherWaiter) extendBlockReason = 'Ada peminat di Waiting List';

      return {
        ...l,
        hasOtherWaiter,
        isPastDue,
        canExtend,
        extendBlockReason,
      };
    });

    return ok(enriched, 'Daftar peminjaman berhasil dimuat.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}

export async function POST(request) {
  try {
    const { error, user } = await requireAuth(request, ['admin', 'petugas']);
    if (error) return fail(error.message, error.status, undefined, request);

    const body = await request.json();
    const parsed = createLoanSchema.parse(body);

    const loan = await createLoan({
      nim: parsed.nim,
      qrCode: parsed.qrCode,
      petugasId: user.id,
    });

    return ok(
      loan,
      `Transaksi peminjaman buku "${loan.bookCopy.book.title}" berhasil dicatat (jatuh tempo 7 hari).`,
      201,
      undefined,
      request
    );
  } catch (err) {
    return handleRouteError(err, request);
  }
}
