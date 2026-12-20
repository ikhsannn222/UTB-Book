import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function GET(request) {
  try {
    const { error, user } = await requireAuth(request);
    if (error) return fail(error.message, error.status, undefined, request);

    const { searchParams } = new URL(request.url);
    const includeRead = searchParams.get('includeRead') === 'true';

    // Default hanya tampilkan notifikasi yang belum dibaca agar bersih setelah "Tandai dibaca"
    const notifications = await prisma.notification.findMany({
      where: {
        userId: user.id,
        ...(includeRead ? {} : { isRead: false }),
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });

    const unreadCount = includeRead
      ? notifications.filter((n) => !n.isRead).length
      : notifications.length;

    return ok({ notifications, unreadCount }, 'Notifikasi berhasil dimuat.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}
