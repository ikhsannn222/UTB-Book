import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';
import { lookupMemberForCirculation } from '@/services/loanService';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function GET(request) {
  try {
    const { error } = await requireAuth(request, ['admin', 'petugas']);
    if (error) return fail(error.message, error.status, undefined, request);

    const { searchParams } = new URL(request.url);
    const nim = searchParams.get('nim') || '';
    if (!nim.trim()) {
      return fail('Parameter NIM wajib diisi.', 400, undefined, request);
    }

    const data = await lookupMemberForCirculation(nim);
    return ok(data, 'Profil anggota ditemukan.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}
