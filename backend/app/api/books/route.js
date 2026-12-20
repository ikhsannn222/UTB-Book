import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';
import { bookSchema } from '@/modules/validators';
import { buildInventoryCode, generateQrHash } from '@/lib/qr';
import { expireOverdueBookings } from '@/services/bookingService';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export async function GET(request) {
  try {
    // Pastikan stok booking kedaluwarsa sudah terlepas
    await expireOverdueBookings();

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get('search') || '').trim();
    const category = (searchParams.get('category') || '').trim();
    const author = (searchParams.get('author') || '').trim();
    const tag = (searchParams.get('tag') || '').trim();
    const availability = (searchParams.get('availability') || '').trim(); // available | unavailable
    const sort = (searchParams.get('sort') || 'newest').trim(); // newest | popular | rating | title
    const page = Math.max(Number(searchParams.get('page') || 1), 1);
    const limit = Math.min(Math.max(Number(searchParams.get('limit') || 12), 1), 100);

    const where = {};
    const andConditions = [];

    if (search) {
      andConditions.push({
        OR: [
          { title: { contains: search } },
          { author: { contains: search } },
          { isbn: { contains: search } },
          { tags: { contains: search } },
          { publisher: { contains: search } },
          { categoryProdi: { contains: search } },
        ],
      });
    }

    if (category) {
      andConditions.push({
        OR: [
          { categoryProdi: { equals: category } },
          { category: { slug: category } },
          { category: { name: category } },
        ],
      });
    }

    if (author) {
      andConditions.push({ author: { contains: author } });
    }

    if (tag) {
      andConditions.push({ tags: { contains: tag.replace(/^#/, '') } });
    }

    if (availability === 'available') {
      andConditions.push({
        copies: { some: { status: 'tersedia' } },
      });
    } else if (availability === 'unavailable') {
      andConditions.push({
        copies: { none: { status: 'tersedia' } },
      });
    }

    if (andConditions.length > 0) {
      where.AND = andConditions;
    }

    const books = await prisma.book.findMany({
      where,
      include: {
        category: true,
        copies: {
          select: { id: true, inventoryCode: true, status: true, rackLocation: true },
        },
        reviews: {
          where: { isHidden: false },
          select: { rating: true },
        },
        _count: {
          select: {
            waitlists: { where: { status: 'waiting' } },
          },
        },
      },
      orderBy: sort === 'title' ? { title: 'asc' } : { createdAt: 'desc' },
    });

    // Hitung loan count hanya jika sorting popular (menghemat query DB pada load katalog/admin biasa)
    let copyLoanCount = new Map();
    if (sort === 'popular') {
      const loanCountsRaw = await prisma.loan.groupBy({
        by: ['bookCopyId'],
        _count: { id: true },
      });
      copyLoanCount = new Map(loanCountsRaw.map((l) => [l.bookCopyId, l._count.id]));
    }

    const now = Date.now();
    let enriched = books.map((b) => {
      const totalCopies = b.copies.length;
      const availableCopies = b.copies.filter((c) => c.status === 'tersedia').length;
      const bookedCopies = b.copies.filter((c) => c.status === 'dibooking').length;
      const loanedCopies = b.copies.filter((c) => c.status === 'dipinjam').length;
      const reviewCount = b.reviews.length;
      const averageRating =
        reviewCount > 0
          ? Number((b.reviews.reduce((acc, r) => acc + r.rating, 0) / reviewCount).toFixed(1))
          : 0;
      const borrowCount = b.copies.reduce((acc, c) => acc + (copyLoanCount.get(c.id) || 0), 0);
      const isNewCollection = now - new Date(b.createdAt).getTime() <= THIRTY_DAYS_MS;

      return {
        id: b.id,
        categoryId: b.categoryId,
        category: b.category,
        googleBooksId: b.googleBooksId,
        title: b.title,
        author: b.author,
        publisher: b.publisher,
        publicationYear: b.publicationYear,
        publishedDate: b.publishedDate,
        isbn: b.isbn,
        language: b.language,
        pageCount: b.pageCount,
        categoryProdi: b.categoryProdi,
        tags: b.tags,
        rackLocation: b.rackLocation,
        synopsis: b.synopsis,
        coverImage: b.coverImage,
        createdAt: b.createdAt,
        isNewCollection,
        stock: {
          total: totalCopies,
          available: availableCopies,
          booked: bookedCopies,
          loaned: loanedCopies,
        },
        averageRating,
        reviewCount,
        borrowCount,
        waitlistCount: b._count.waitlists,
        copies: b.copies,
      };
    });

    if (sort === 'popular') {
      enriched.sort((a, b) => b.borrowCount - a.borrowCount || b.averageRating - a.averageRating);
    } else if (sort === 'rating') {
      enriched.sort((a, b) => b.averageRating - a.averageRating || b.reviewCount - a.reviewCount);
    }

    const total = enriched.length;
    const totalPages = Math.max(Math.ceil(total / limit), 1);
    const start = (page - 1) * limit;
    const paginated = enriched.slice(start, start + limit);

    return ok(
      paginated,
      'Daftar katalog buku berhasil dimuat.',
      200,
      { page, limit, total, totalPages },
      request
    );
  } catch (err) {
    return handleRouteError(err, request);
  }
}

export async function POST(request) {
  try {
    const { error } = await requireAuth(request, ['admin', 'petugas']);
    if (error) return fail(error.message, error.status, undefined, request);

    const body = await request.json();
    const parsed = bookSchema.parse(body);

    // Cek duplikasi ISBN atau Google Books ID
    if (parsed.isbn) {
      const dupIsbn = await prisma.book.findUnique({ where: { isbn: parsed.isbn } });
      if (dupIsbn) {
        return fail(
          `Buku dengan ISBN "${parsed.isbn}" sudah ada di katalog (${dupIsbn.title}). Tambahkan eksemplar baru pada buku tersebut jika ingin menambah stok.`,
          409,
          { isbn: 'ISBN sudah terdaftar' },
          request
        );
      }
    }

    if (parsed.googleBooksId) {
      const dupGb = await prisma.book.findUnique({ where: { googleBooksId: parsed.googleBooksId } });
      if (dupGb) {
        return fail(
          `Buku dari Google Books ini sudah ada di katalog UTB (${dupGb.title}).`,
          409,
          undefined,
          request
        );
      }
    }

    // Resolve categoryId jika cocok dengan nama kategori
    let categoryId = parsed.categoryId || null;
    if (!categoryId && parsed.categoryProdi) {
      const matchedCat = await prisma.category.findFirst({
        where: { name: parsed.categoryProdi },
      });
      if (matchedCat) categoryId = matchedCat.id;
    }

    const createdBook = await prisma.$transaction(async (tx) => {
      const book = await tx.book.create({
        data: {
          title: parsed.title,
          author: parsed.author,
          publisher: parsed.publisher || null,
          publicationYear: parsed.publicationYear || null,
          publishedDate: parsed.publishedDate || (parsed.publicationYear ? String(parsed.publicationYear) : null),
          isbn: parsed.isbn || null,
          googleBooksId: parsed.googleBooksId || null,
          language: parsed.language || 'id',
          pageCount: parsed.pageCount || null,
          categoryId,
          categoryProdi: parsed.categoryProdi,
          tags: parsed.tags || null,
          rackLocation: parsed.rackLocation,
          synopsis: parsed.synopsis || null,
          coverImage: parsed.coverImage || null,
        },
      });

      const copyCount = Math.max(Number(parsed.initialCopies || 0), 0);
      const createdCopies = [];
      for (let i = 1; i <= copyCount; i++) {
        const inventoryCode = buildInventoryCode(book.id, i);
        const cp = await tx.bookCopy.create({
          data: {
            bookId: book.id,
            inventoryCode,
            qrCodeHash: generateQrHash(inventoryCode),
            rackLocation: book.rackLocation,
            status: 'tersedia',
          },
        });
        createdCopies.push(cp);
      }

      return { ...book, copies: createdCopies };
    });

    return ok(
      createdBook,
      `Buku "${createdBook.title}" berhasil disimpan beserta ${createdBook.copies.length} eksemplar dan kode QR unik.`,
      201,
      undefined,
      request
    );
  } catch (err) {
    return handleRouteError(err, request);
  }
}
