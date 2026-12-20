import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';
import { updateBookRequestSchema } from '@/modules/validators';
import { createNotification } from '@/services/notificationService';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function PATCH(request, context) {
  try {
    const { error } = await requireAuth(request, ['admin', 'petugas']);
    if (error) return fail(error.message, error.status, undefined, request);

    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateBookRequestSchema.parse(body);

    const updated = await prisma.bookRequest.update({
      where: { id: Number(id) },
      data: {
        status: parsed.status,
        adminNotes: parsed.adminNotes ?? undefined,
      },
      include: {
        user: { select: { id: true, nim: true, name: true } },
      },
    });

    const labelMap = {
      diajukan: 'Diajukan',
      ditinjau: 'Sedang Ditinjau',
      disetujui: 'Disetujui untuk Pengadaan',
      ditolak: 'Belum Dapat Dipenuhi',
      tersedia: 'Sudah Tersedia di Perpustakaan',
    };

    await createNotification({
      userId: updated.userId,
      type: 'system',
      title: `Status Usulan Buku: ${labelMap[parsed.status]}`,
      message: `Usulan buku "${updated.title}" karya ${updated.author} kini berstatus ${labelMap[parsed.status]}.${parsed.adminNotes ? ` Catatan petugas: ${parsed.adminNotes}` : ''}`,
    });

    return ok(updated, 'Status rekomendasi buku berhasil diperbarui.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}
