import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';
import { updateCopySchema } from '@/modules/validators';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function PUT(request, context) {
  try {
    const { error } = await requireAuth(request, ['admin', 'petugas']);
    if (error) return fail(error.message, error.status, undefined, request);

    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateCopySchema.parse(body);

    const updated = await prisma.bookCopy.update({
      where: { id: Number(id) },
      data: parsed,
      include: { book: { select: { id: true, title: true } } },
    });

    return ok(updated, 'Data eksemplar berhasil diperbarui.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}

export async function DELETE(request, context) {
  try {
    const { error } = await requireAuth(request, ['admin']);
    if (error) return fail(error.message, error.status, undefined, request);

    const { id } = await context.params;
    const copy = await prisma.bookCopy.findUnique({ where: { id: Number(id) } });
    if (!copy) return fail('Eksemplar tidak ditemukan.', 404, undefined, request);

    if (['dipinjam', 'dibooking'].includes(copy.status)) {
      return fail(
        'Eksemplar tidak dapat dihapus karena sedang dipinjam atau dibooking.',
        409,
        undefined,
        request
      );
    }

    await prisma.bookCopy.delete({ where: { id: Number(id) } });
    return ok(null, 'Eksemplar berhasil dihapus.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}
