import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { signToken, attachAuthCookie } from '@/lib/auth';
import { registerSchema } from '@/modules/validators';
import { generateQrDataUrl } from '@/lib/qr';
import { createNotification } from '@/services/notificationService';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function POST(request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.parse(body);

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ nim: parsed.nim }, { email: parsed.email.toLowerCase() }],
      },
    });

    if (existing) {
      if (existing.nim === parsed.nim) {
        return fail('NIM sudah terdaftar. Silakan login atau gunakan NIM yang benar.', 409, { nim: 'NIM sudah terdaftar' }, request);
      }
      return fail('Email sudah terdaftar pada akun lain.', 409, { email: 'Email sudah terdaftar' }, request);
    }

    const hashedPassword = await bcrypt.hash(parsed.password, 10);

    const user = await prisma.user.create({
      data: {
        nim: parsed.nim,
        name: parsed.name,
        email: parsed.email.toLowerCase(),
        whatsappNumber: parsed.whatsappNumber,
        password: hashedPassword,
        role: 'mahasiswa',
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
        dailyCancelCount: true,
        createdAt: true,
      },
    });

    await createNotification({
      userId: user.id,
      type: 'system',
      title: 'Selamat Datang di UTB-Book!',
      message: `Akun perpustakaan digital Anda (NIM: ${user.nim}) telah aktif. QR Anggota digital Anda sudah siap digunakan di meja sirkulasi Perpustakaan UTB.`,
    });

    const token = await signToken({ userId: user.id, role: user.role, nim: user.nim });
    const memberQrDataUrl = await generateQrDataUrl(user.nim);

    const response = ok(
      { user, memberQrDataUrl },
      'Registrasi berhasil! QR Anggota Anda telah dibuat otomatis.',
      201,
      undefined,
      request
    );
    return attachAuthCookie(response, token, user.role);
  } catch (err) {
    return handleRouteError(err, request);
  }
}
