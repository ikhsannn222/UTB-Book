import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function PATCH(request) {
  try {
    const { error, user } = await requireAuth(request);
    if (error) return fail(error.message, error.status, undefined, request);

    const body = await request.json().catch(() => ({}));
    if (body.id) {
      await prisma.notification.updateMany({
        where: { id: Number(body.id), userId: user.id },
        data: { isRead: true },
      });
    } else {
      await prisma.notification.updateMany({
        where: { userId: user.id, isRead: false },
        data: { isRead: true },
      });
    }

    return ok(null, 'Notifikasi ditandai sudah dibaca.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}
