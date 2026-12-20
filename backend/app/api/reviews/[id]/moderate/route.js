import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function PATCH(request, context) {
  try {
    const { error } = await requireAuth(request, ['admin', 'petugas']);
    if (error) return fail(error.message, error.status, undefined, request);

    const { id } = await context.params;
    const body = await request.json();
    const isHidden = Boolean(body.isHidden);

    const updated = await prisma.review.update({
      where: { id: Number(id) },
      data: { isHidden },
      include: {
        user: { select: { id: true, nim: true, name: true } },
        book: { select: { id: true, title: true } },
      },
    });

    return ok(
      updated,
      isHidden ? 'Ulasan disembunyikan dari publik.' : 'Ulasan ditampilkan kembali ke publik.',
      200,
      undefined,
      request
    );
  } catch (err) {
    return handleRouteError(err, request);
  }
}
