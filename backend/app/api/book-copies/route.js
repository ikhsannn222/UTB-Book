import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';
import { createCopySchema } from '@/modules/validators';
import { buildInventoryCode, generateQrHash } from '@/lib/qr';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function GET(request) {
  try {
    const { error } = await requireAuth(request, ['admin', 'petugas']);
    if (error) return fail(error.message, error.status, undefined, request);

    const { searchParams } = new URL(request.url);
    const bookId = searchParams.get('bookId');
    const status = searchParams.get('status');
    const search = (searchParams.get('search') || '').trim();

    const where = {};
    if (bookId) where.bookId = Number(bookId);
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { inventoryCode: { contains: search } },
        { qrCodeHash: { contains: search } },
        { book: { title: { contains: search } } },
      ];
    }

    const copies = await prisma.bookCopy.findMany({
      where,
      include: {
        book: { select: { id: true, title: true, author: true, rackLocation: true, isbn: true, coverImage: true } },
        loans: {
          orderBy: { loanDate: 'desc' },
          take: 1,
          include: { user: { select: { id: true, nim: true, name: true } } },
        },
        bookings: {
          where: { status: 'aktif' },
          take: 1,
          include: { user: { select: { id: true, nim: true, name: true } } },
        },
      },
      orderBy: [{ bookId: 'asc' }, { inventoryCode: 'asc' }],
    });

    return ok(copies, 'Daftar eksemplar buku berhasil dimuat.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}

export async function POST(request) {
  try {
    const { error } = await requireAuth(request, ['admin', 'petugas']);
    if (error) return fail(error.message, error.status, undefined, request);

    const body = await request.json();
    const parsed = createCopySchema.parse(body);

    const book = await prisma.book.findUnique({
      where: { id: parsed.bookId },
      include: { copies: { select: { inventoryCode: true } } },
    });

    if (!book) return fail('Buku tidak ditemukan.', 404, undefined, request);

    // Hitung nomor urut terakhir untuk kode UTB-BKxx-xxx
    let maxSeq = 0;
    for (const c of book.copies) {
      const m = c.inventoryCode.match(/-(\d+)$/);
      if (m) maxSeq = Math.max(maxSeq, Number(m[1]));
    }

    const created = [];
    for (let i = 1; i <= parsed.count; i++) {
      const code =
        parsed.count === 1 && parsed.inventoryCode
          ? parsed.inventoryCode.trim().toUpperCase()
          : buildInventoryCode(book.id, maxSeq + i);

      const cp = await prisma.bookCopy.create({
        data: {
          bookId: book.id,
          inventoryCode: code,
          qrCodeHash: generateQrHash(code),
          rackLocation: parsed.rackLocation || book.rackLocation,
          status: 'tersedia',
          notes: parsed.notes || null,
        },
        include: { book: { select: { id: true, title: true } } },
      });
      created.push(cp);
    }

    return ok(
      created,
      `${created.length} eksemplar baru berhasil dibuat dengan kode QR unik.`,
      201,
      undefined,
      request
    );
  } catch (err) {
    return handleRouteError(err, request);
  }
}
