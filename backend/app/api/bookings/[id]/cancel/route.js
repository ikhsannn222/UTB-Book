import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';
import { cancelBooking } from '@/services/bookingService';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function POST(request, context) {
  try {
    const { error, user } = await requireAuth(request);
    if (error) return fail(error.message, error.status, undefined, request);

    const { id } = await context.params;
    const updated = await cancelBooking({
      bookingId: Number(id),
      actorUser: user,
    });

    return ok(
      updated,
      'Booking berhasil dibatalkan dan stok buku telah dikembalikan ke status tersedia.',
      200,
      undefined,
      request
    );
  } catch (err) {
    return handleRouteError(err, request);
  }
}
