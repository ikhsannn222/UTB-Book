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

export async function GET(request) {
  try {
    const categories = await prisma.category.findMany({
      include: {
        _count: { select: { books: true } },
      },
      orderBy: { name: 'asc' },
    });

    return ok(categories, 'Daftar kategori berhasil dimuat.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}

export async function POST(request) {
  try {
    const { error } = await requireAuth(request, ['admin', 'petugas']);
    if (error) return fail(error.message, error.status, undefined, request);

    const body = await request.json();
    const parsed = categorySchema.parse(body);

    const created = await prisma.category.create({
      data: {
        name: parsed.name,
        slug: slugify(parsed.name),
        description: parsed.description || null,
        colorAccent: parsed.colorAccent || '#14534B',
      },
    });

    return ok(created, 'Kategori berhasil ditambahkan.', 201, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}
