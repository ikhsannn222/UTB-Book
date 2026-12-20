import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';
import { lookupActiveLoanForReturn } from '@/services/returnService';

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
      return fail('Kode QR eksemplar buku wajib diisi.', 400, undefined, request);
    }

    const data = await lookupActiveLoanForReturn(code);
    return ok(data, 'Transaksi peminjaman aktif ditemukan.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}
