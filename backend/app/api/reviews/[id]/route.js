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
    const existing = await prisma.review.findUnique({ where: { id: Number(id) } });
    if (!existing) return fail('Ulasan tidak ditemukan.', 404, undefined, request);

    if (user.role === 'mahasiswa' && existing.userId !== user.id) {
      return fail('Anda tidak berhak menghapus ulasan milik orang lain.', 403, undefined, request);
    }

    await prisma.review.delete({ where: { id: Number(id) } });
    return ok(null, 'Ulasan berhasil dihapus.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}
