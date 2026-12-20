import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';
import { payFineSchema } from '@/modules/validators';
import { confirmFinePayment } from '@/services/fineService';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function POST(request, context) {
  try {
    const { error, user } = await requireAuth(request, ['admin', 'petugas']);
    if (error) return fail(error.message, error.status, undefined, request);

    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));
    const parsed = payFineSchema.parse(body);

    const result = await confirmFinePayment({
      fineId: Number(id),
      petugasId: user.id,
      replacementNote: parsed.replacementNote,
      restoreCopyStatus: parsed.restoreCopyStatus,
    });

    return ok(
      result,
      result.accountUnblocked
        ? 'Pelunasan denda dikonfirmasi dan blokir akun mahasiswa telah dibuka.'
        : 'Pelunasan denda berhasil dikonfirmasi.',
      200,
      undefined,
      request
    );
  } catch (err) {
    return handleRouteError(err, request);
  }
}
