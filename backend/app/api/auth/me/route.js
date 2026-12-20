import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';
import { generateQrDataUrl } from '@/lib/qr';
import { getBusinessRules } from '@/services/settingsService';
import { getTodayCancelCount } from '@/services/bookingService';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function GET(request) {
  try {
    const { error, user } = await requireAuth(request);
    if (error) return fail(error.message, error.status, undefined, request);

    const [rules, activeLoansCount, activeBookingsCount, unpaidFines, unreadNotifications, memberQrDataUrl] =
      await Promise.all([
        getBusinessRules(),
        prisma.loan.count({
          where: { userId: user.id, status: { in: ['aktif', 'terlambat'] } },
        }),
        prisma.booking.count({
          where: { userId: user.id, status: 'aktif' },
        }),
        prisma.fine.aggregate({
          where: { isPaid: false, loan: { userId: user.id } },
          _sum: { totalAmount: true },
          _count: true,
        }),
        prisma.notification.count({
          where: { userId: user.id, isRead: false },
        }),
        generateQrDataUrl(user.nim),
      ]);

    return ok(
      {
        user: {
          ...user,
          todayCancelCount: getTodayCancelCount(user),
        },
        memberQrDataUrl,
        summary: {
          activeLoansCount,
          activeBookingsCount,
          quotaUsed: activeLoansCount + activeBookingsCount,
          quotaMax: rules.max_active_books,
          maxDailyCancellations: rules.max_daily_cancellations,
          unpaidFinesCount: unpaidFines._count || 0,
          unpaidFinesTotal: unpaidFines._sum.totalAmount || 0,
          unreadNotifications,
        },
      },
      'Berhasil memuat profil pengguna.',
      200,
      undefined,
      request
    );
  } catch (err) {
    return handleRouteError(err, request);
  }
}
