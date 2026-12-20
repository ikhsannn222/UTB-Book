import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';
import { searchGoogleBooks } from '@/services/googleBooksService';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function GET(request) {
  try {
    const { error } = await requireAuth(request, ['admin', 'petugas']);
    if (error) return fail(error.message, error.status, undefined, request);

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || '';
    const mode = searchParams.get('mode') || 'general';
    const page = Number(searchParams.get('page') || 1);
    const limit = Number(searchParams.get('limit') || 10);

    const result = await searchGoogleBooks({ query, mode, page, limit });
    return ok(result, 'Pencarian Google Books API berhasil.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}
