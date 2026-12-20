import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';
import { categorySchema } from '@/modules/validators';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export async function PUT(request, context) {
  try {
    const { error } = await requireAuth(request, ['admin', 'petugas']);
    if (error) return fail(error.message, error.status, undefined, request);

    const { id } = await context.params;
    const body = await request.json();
    const parsed = categorySchema.parse(body);

    const updated = await prisma.category.update({
      where: { id: Number(id) },
      data: {
        name: parsed.name,
        slug: slugify(parsed.name),
        description: parsed.description ?? null,
        colorAccent: parsed.colorAccent || '#14534B',
      },
    });

    return ok(updated, 'Kategori berhasil diperbarui.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}

export async function DELETE(request, context) {
  try {
    const { error } = await requireAuth(request, ['admin']);
    if (error) return fail(error.message, error.status, undefined, request);

    const { id } = await context.params;
    await prisma.category.delete({ where: { id: Number(id) } });
    return ok(null, 'Kategori berhasil dihapus.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}
