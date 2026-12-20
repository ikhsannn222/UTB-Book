import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';
import { bookRequestSchema } from '@/modules/validators';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function GET(request) {
  try {
    const { error, user } = await requireAuth(request);
    if (error) return fail(error.message, error.status, undefined, request);

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    const where = {};
    if (user.role === 'mahasiswa') where.userId = user.id;
    if (status) where.status = status;

    const requests = await prisma.bookRequest.findMany({
      where,
      include: {
        user: { select: { id: true, nim: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return ok(requests, 'Daftar rekomendasi buku berhasil dimuat.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}

export async function POST(request) {
  try {
    const { error, user } = await requireAuth(request, ['mahasiswa']);
    if (error) return fail(error.message, error.status, undefined, request);

    const body = await request.json();
    const parsed = bookRequestSchema.parse(body);

    const created = await prisma.bookRequest.create({
      data: {
        userId: user.id,
        title: parsed.title,
        author: parsed.author,
        publisher: parsed.publisher || null,
        reasonCourse: parsed.reasonCourse || null,
        status: 'diajukan',
      },
      include: {
        user: { select: { id: true, nim: true, name: true } },
      },
    });

    return ok(
      created,
      'Usulan rekomendasi buku berhasil dikirim ke petugas perpustakaan.',
      201,
      undefined,
      request
    );
  } catch (err) {
    return handleRouteError(err, request);
  }
}
