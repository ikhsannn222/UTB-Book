import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function GET(request, context) {
  try {
    const { error, user } = await requireAuth(request);
    if (error) return fail(error.message, error.status, undefined, request);

    const { id } = await context.params;
    const booking = await prisma.booking.findUnique({
      where: { id: Number(id) },
      include: {
        user: { select: { id: true, nim: true, name: true, email: true } },
        bookCopy: { include: { book: true } },
      },
    });

    if (!booking) return fail('Booking tidak ditemukan.', 404, undefined, request);
    if (user.role === 'mahasiswa' && booking.userId !== user.id) {
      return fail('Anda tidak memiliki akses ke tiket booking ini.', 403, undefined, request);
    }

    return ok(booking, 'Detail booking berhasil dimuat.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}
