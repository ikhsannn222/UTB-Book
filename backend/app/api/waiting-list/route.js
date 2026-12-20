import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';
import { waitingListSchema } from '@/modules/validators';
import { createNotification } from '@/services/notificationService';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function GET(request) {
  try {
    const { error, user } = await requireAuth(request);
    if (error) return fail(error.message, error.status, undefined, request);

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const bookId = searchParams.get('bookId');

    const where = {};
    if (user.role === 'mahasiswa') where.userId = user.id;
    if (status) where.status = status;
    if (bookId) where.bookId = Number(bookId);

    const rows = await prisma.waitingList.findMany({
      where,
      include: {
        user: { select: { id: true, nim: true, name: true, email: true, whatsappNumber: true } },
        book: {
          include: {
            copies: { select: { id: true, status: true } },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    // Hitung posisi antrean yang konsisten berdasarkan createdAt ASC untuk setiap buku
    const bookIds = [...new Set(rows.map((r) => r.bookId))];
    const activeQueues = await prisma.waitingList.findMany({
      where: { bookId: { in: bookIds }, status: 'waiting' },
      orderBy: { createdAt: 'asc' },
      select: { id: true, bookId: true },
    });

    const queuePosMap = new Map();
    const counters = new Map();
    for (const q of activeQueues) {
      const nextPos = (counters.get(q.bookId) || 0) + 1;
      counters.set(q.bookId, nextPos);
      queuePosMap.set(q.id, nextPos);
    }

    const enriched = rows.map((r) => ({
      ...r,
      queuePosition: queuePosMap.get(r.id) || null,
      bookAvailableCount: r.book.copies.filter((c) => c.status === 'tersedia').length,
    }));

    return ok(enriched, 'Daftar waiting list berhasil dimuat.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}

export async function POST(request) {
  try {
    const { error, user } = await requireAuth(request, ['mahasiswa']);
    if (error) return fail(error.message, error.status, undefined, request);

    const body = await request.json();
    const parsed = waitingListSchema.parse(body);

    const book = await prisma.book.findUnique({
      where: { id: parsed.bookId },
      include: { copies: { select: { status: true } } },
    });
    if (!book) return fail('Buku tidak ditemukan.', 404, undefined, request);

    const availableCount = book.copies.filter((c) => c.status === 'tersedia').length;
    if (availableCount > 0) {
      return fail(
        'Stok buku ini masih tersedia di rak! Anda dapat langsung melakukan Booking Buku tanpa perlu masuk Waiting List.',
        400,
        undefined,
        request
      );
    }

    const existing = await prisma.waitingList.findFirst({
      where: {
        userId: user.id,
        bookId: parsed.bookId,
        status: 'waiting',
      },
    });
    if (existing) {
      return fail('Anda sudah terdaftar dalam antrean (Waiting List) untuk buku ini.', 409, undefined, request);
    }

    const created = await prisma.waitingList.create({
      data: {
        userId: user.id,
        bookId: parsed.bookId,
        status: 'waiting',
        isNotified: false,
      },
      include: { book: true },
    });

    const position = await prisma.waitingList.count({
      where: {
        bookId: parsed.bookId,
        status: 'waiting',
        createdAt: { lte: created.createdAt },
      },
    });

    await createNotification({
      userId: user.id,
      type: 'waitlist',
      title: `Masuk Waiting List: ${book.title}`,
      message: `Anda tercatat di urutan antrean ke-${position} untuk buku "${book.title}". Sistem akan segera memberi tahu Anda begitu eksemplar kembali tersedia di rak.`,
    });

    return ok(
      { ...created, queuePosition: position },
      `Berhasil masuk daftar tunggu di urutan ke-${position}!`,
      201,
      undefined,
      request
    );
  } catch (err) {
    return handleRouteError(err, request);
  }
}
