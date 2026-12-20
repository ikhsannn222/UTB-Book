import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function DELETE(request, context) {
  try {
    const { error, user } = await requireAuth(request);
    if (error) return fail(error.message, error.status, undefined, request);

    const { id } = await context.params;
    const item = await prisma.waitingList.findUnique({ where: { id: Number(id) } });
    if (!item) return fail('Data waiting list tidak ditemukan.', 404, undefined, request);

    if (user.role === 'mahasiswa' && item.userId !== user.id) {
      return fail('Anda tidak berhak menghapus antrean milik mahasiswa lain.', 403, undefined, request);
    }

    await prisma.waitingList.update({
      where: { id: Number(id) },
      data: { status: 'cancelled' },
    });

    return ok(null, 'Anda telah keluar dari daftar tunggu.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}
