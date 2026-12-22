import { ok, optionsResponse } from '@/lib/apiResponse';
import { clearAuthCookie, detectPortalScope } from '@/lib/auth';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function POST(request) {
  const scope = detectPortalScope(request);
  const response = ok(null, 'Logout berhasil.', 200, undefined, request);
  return clearAuthCookie(response, scope === 'auto' ? 'all' : scope);
}
