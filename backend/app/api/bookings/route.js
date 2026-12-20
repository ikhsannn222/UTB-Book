import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';
import { createBookingSchema } from '@/modules/validators';
import { createBooking, expireOverdueBookings } from '@/services/bookingService';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function GET(request) {
  try {
    const { error, user } = await requireAuth(request);
    if (error) return fail(error.message, error.status, undefined, request);

    await expireOverdueBookings();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const search = (searchParams.get('search') || '').trim();

    const where = {};
    if (user.role === 'mahasiswa') {
      where.userId = user.id;
    }
    if (status) {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { bookingCode: { contains: search } },
        { user: { name: { contains: search } } },
        { user: { nim: { contains: search } } },
        { bookCopy: { inventoryCode: { contains: search } } },
        { bookCopy: { book: { title: { contains: search } } } },
      ];
    }

    const bookings = await prisma.booking.findMany({
      where,
      include: {
        user: { select: { id: true, nim: true, name: true, email: true, whatsappNumber: true } },
        bookCopy: {
          include: {
            book: { select: { id: true, title: true, author: true, coverImage: true, rackLocation: true } },
          },
        },
      },
      orderBy: { bookedAt: 'desc' },
    });

    return ok(bookings, 'Daftar booking berhasil dimuat.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}

export async function POST(request) {
  try {
    const { error, user } = await requireAuth(request, ['mahasiswa']);
    if (error) return fail(error.message, error.status, undefined, request);

    const body = await request.json();
    const parsed = createBookingSchema.parse(body);

    const booking = await createBooking({
      userId: user.id,
      bookId: parsed.bookId,
    });

    return ok(
      booking,
      'Booking berhasil! Tiket booking aktif selama 24 jam. Segera ambil buku di meja sirkulasi.',
      201,
      undefined,
      request
    );
  } catch (err) {
    return handleRouteError(err, request);
  }
}
