import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';
import { createUserSchema } from '@/modules/validators';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function GET(request) {
  try {
    const { error, user } = await requireAuth(request, ['admin', 'petugas']);
    if (error) return fail(error.message, error.status, undefined, request);

    const { searchParams } = new URL(request.url);
    const roleFilter = searchParams.get('role'); // mahasiswa | staff | petugas | admin
    const search = (searchParams.get('search') || '').trim();
    const blocked = searchParams.get('blocked');

    const where = {};

    // Petugas hanya boleh melihat data mahasiswa, tidak boleh mengelola petugas/admin
    if (user.role === 'petugas') {
      where.role = 'mahasiswa';
    } else if (roleFilter === 'staff') {
      where.role = { in: ['admin', 'petugas'] };
    } else if (roleFilter) {
      where.role = roleFilter;
    }

    if (blocked === 'true') where.isBlocked = true;
    if (blocked === 'false') where.isBlocked = false;

    if (search) {
      where.OR = [
        { nim: { contains: search } },
        { name: { contains: search } },
        { email: { contains: search } },
        { whatsappNumber: { contains: search } },
      ];
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        nim: true,
        name: true,
        email: true,
        whatsappNumber: true,
        role: true,
        isBlocked: true,
        dailyCancelCount: true,
        lastCancelDate: true,
        createdAt: true,
        _count: {
          select: {
            loans: { where: { status: { in: ['aktif', 'terlambat'] } } },
            bookings: { where: { status: 'aktif' } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return ok(users, 'Daftar pengguna berhasil dimuat.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}

export async function POST(request) {
  try {
    const { error } = await requireAuth(request, ['admin']);
    if (error) return fail(error.message, error.status, undefined, request);

    const body = await request.json();
    const parsed = createUserSchema.parse(body);

    const hashedPassword = await bcrypt.hash(parsed.password, 10);

    const created = await prisma.user.create({
      data: {
        nim: parsed.nim,
        name: parsed.name,
        email: parsed.email.toLowerCase(),
        whatsappNumber: parsed.whatsappNumber,
        password: hashedPassword,
        role: parsed.role,
        isBlocked: false,
      },
      select: {
        id: true,
        nim: true,
        name: true,
        email: true,
        whatsappNumber: true,
        role: true,
        isBlocked: true,
        createdAt: true,
      },
    });

    return ok(created, 'Akun pengguna berhasil dibuat.', 201, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}
