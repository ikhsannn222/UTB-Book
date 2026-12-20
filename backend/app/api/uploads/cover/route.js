import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';
import { saveCoverUpload } from '@/lib/upload';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function POST(request) {
  try {
    const { error } = await requireAuth(request, ['admin', 'petugas']);
    if (error) return fail(error.message, error.status, undefined, request);

    const formData = await request.formData();
    const file = formData.get('cover') || formData.get('file');
    const url = await saveCoverUpload(file);

    return ok({ url }, 'Cover buku berhasil diunggah.', 201, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}
