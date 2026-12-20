import { ok, optionsResponse } from '@/lib/apiResponse';
import { clearAuthCookie } from '@/lib/auth';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function POST(request) {
  const response = ok(null, 'Logout berhasil.', 200, undefined, request);
  return clearAuthCookie(response);
}
