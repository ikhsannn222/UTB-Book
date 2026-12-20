import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';
import { lookupBookCopyForCirculation } from '@/services/loanService';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function GET(request) {
  try {
    const { error } = await requireAuth(request, ['admin', 'petugas']);
    if (error) return fail(error.message, error.status, undefined, request);

    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code') || '';
    if (!code.trim()) {
      return fail('Parameter kode QR buku wajib diisi.', 400, undefined, request);
    }

    const copy = await lookupBookCopyForCirculation(code);
    return ok(copy, 'Data eksemplar buku ditemukan.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}
