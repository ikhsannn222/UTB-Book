import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';
import { getAllSettings, upsertSettings } from '@/services/settingsService';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function GET(request) {
  try {
    const { error } = await requireAuth(request, ['admin', 'petugas']);
    if (error) return fail(error.message, error.status, undefined, request);

    const settings = await getAllSettings();
    return ok(
      {
        settings,
        googleBooksApiKeyConfigured: Boolean((process.env.GOOGLE_BOOKS_API_KEY || '').trim()),
      },
      'Pengaturan sistem berhasil dimuat.',
      200,
      undefined,
      request
    );
  } catch (err) {
    return handleRouteError(err, request);
  }
}

export async function PUT(request) {
  try {
    const { error } = await requireAuth(request, ['admin']);
    if (error) return fail(error.message, error.status, undefined, request);

    const body = await request.json();
    const updated = await upsertSettings(body.settings || body);
    return ok(updated, 'Pengaturan sistem berhasil disimpan.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}
