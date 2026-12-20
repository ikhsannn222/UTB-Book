import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';
import { getGoogleBookByVolumeId } from '@/services/googleBooksService';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function GET(request, context) {
  try {
    const { error } = await requireAuth(request, ['admin', 'petugas']);
    if (error) return fail(error.message, error.status, undefined, request);

    const { volumeId } = await context.params;
    const book = await getGoogleBookByVolumeId(volumeId);
    return ok(book, 'Detail volume Google Books berhasil diambil.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}
