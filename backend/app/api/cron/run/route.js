import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { getAuthUser } from '@/lib/auth';
import { runAllScheduledJobs } from '@/services/schedulerService';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function POST(request) {
  try {
    const headerSecret = request.headers.get('x-cron-secret');
    const expectedSecret = process.env.CRON_SECRET || 'utb-book-cron-secret-2026';

    let authorized = Boolean(headerSecret && headerSecret === expectedSecret);
    if (!authorized) {
      const user = await getAuthUser(request);
      if (user && ['admin', 'petugas'].includes(user.role)) {
        authorized = true;
      }
    }

    if (!authorized) {
      return fail('Tidak memiliki izin untuk menjalankan proses scheduler.', 401, undefined, request);
    }

    const result = await runAllScheduledJobs();
    return ok(
      result,
      `Scheduler berhasil dijalankan (${result.expiredBookings} booking hangus, ${result.remindersSent} pengingat dikirim, ${result.overdueProcessed} peminjaman telat diperbarui).`,
      200,
      undefined,
      request
    );
  } catch (err) {
    return handleRouteError(err, request);
  }
}
