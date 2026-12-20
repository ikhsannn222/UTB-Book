import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { requireAuth } from '@/lib/auth';
import { updateUserSchema } from '@/modules/validators';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function PUT(request, context) {
  try {
    const { error, user } = await requireAuth(request);
    if (error) return fail(error.message, error.status, undefined, request);

    const { id } = await context.params;
    const targetId = Number(id);
    const body = await request.json();
    const parsed = updateUserSchema.parse(body);

    const target = await prisma.user.findUnique({ where: { id: targetId } });
    if (!target) return fail('Pengguna tidak ditemukan.', 404, undefined, request);

    // Mahasiswa hanya boleh mengubah profilnya sendiri (nama, WA, password)
    if (user.role === 'mahasiswa') {
      if (target.id !== user.id) {
        return fail('Anda hanya dapat mengubah profil milik sendiri.', 403, undefined, request);
      }
      const data = {};
      if (parsed.name) data.name = parsed.name;
      if (parsed.whatsappNumber) data.whatsappNumber = parsed.whatsappNumber;
      if (parsed.password) data.password = await bcrypt.hash(parsed.password, 10);

      const updated = await prisma.user.update({
        where: { id: targetId },
        data,
        select: {
          id: true,
          nim: true,
          name: true,
          email: true,
          whatsappNumber: true,
          role: true,
          isBlocked: true,
        },
      });
      return ok(updated, 'Profil berhasil diperbarui.', 200, undefined, request);
    }

    // Petugas hanya boleh mengubah status blokir / reset cancel count mahasiswa
    if (user.role === 'petugas') {
      if (target.role !== 'mahasiswa') {
        return fail('Petugas tidak berhak mengubah akun admin atau petugas lain.', 403, undefined, request);
      }
      const data = {};
      if (typeof parsed.isBlocked === 'boolean') data.isBlocked = parsed.isBlocked;
      if (typeof parsed.dailyCancelCount === 'number') data.dailyCancelCount = parsed.dailyCancelCount;

      const updated = await prisma.user.update({
        where: { id: targetId },
        data,
        select: {
          id: true,
          nim: true,
          name: true,
          email: true,
          whatsappNumber: true,
          role: true,
          isBlocked: true,
          dailyCancelCount: true,
        },
      });
      return ok(updated, 'Status akun mahasiswa berhasil diperbarui.', 200, undefined, request);
    }

    // Admin memiliki akses penuh
    const data = {};
    if (parsed.name) data.name = parsed.name;
    if (parsed.email) data.email = parsed.email.toLowerCase();
    if (parsed.whatsappNumber) data.whatsappNumber = parsed.whatsappNumber;
    if (parsed.role) data.role = parsed.role;
    if (typeof parsed.isBlocked === 'boolean') data.isBlocked = parsed.isBlocked;
    if (typeof parsed.dailyCancelCount === 'number') data.dailyCancelCount = parsed.dailyCancelCount;
    if (parsed.password) data.password = await bcrypt.hash(parsed.password, 10);

    const updated = await prisma.user.update({
      where: { id: targetId },
      data,
      select: {
        id: true,
        nim: true,
        name: true,
        email: true,
        whatsappNumber: true,
        role: true,
        isBlocked: true,
        dailyCancelCount: true,
      },
    });

    return ok(updated, 'Data pengguna berhasil diperbarui.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}

export async function DELETE(request, context) {
  try {
    const { error, user } = await requireAuth(request, ['admin']);
    if (error) return fail(error.message, error.status, undefined, request);

    const { id } = await context.params;
    const targetId = Number(id);
    if (targetId === user.id) {
      return fail('Anda tidak dapat menghapus akun yang sedang digunakan.', 400, undefined, request);
    }

    const activeLoans = await prisma.loan.count({
      where: { userId: targetId, status: { in: ['aktif', 'terlambat'] } },
    });
    if (activeLoans > 0) {
      return fail('Pengguna masih memiliki peminjaman buku aktif.', 409, undefined, request);
    }

    await prisma.user.delete({ where: { id: targetId } });
    return ok(null, 'Akun pengguna berhasil dihapus.', 200, undefined, request);
  } catch (err) {
    return handleRouteError(err, request);
  }
}
