import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';
import { extendLoan } from '@/services/loanService';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function POST(request, context) {
  try {
    const { error, user } = await requireAuth(request);
    if (error) return fail(error.message, error.status, undefined, request);

    const { id } = await context.params;
    const updated = await extendLoan({
      loanId: Number(id),
      actorUser: user,
    });

    return ok(
      updated,
      'Perpanjangan masa pinjam (+7 hari) berhasil diproses!',
      200,
      undefined,
      request
    );
  } catch (err) {
    return handleRouteError(err, request);
  }
}
