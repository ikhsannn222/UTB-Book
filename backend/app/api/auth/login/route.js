import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { ok, fail, handleRouteError, optionsResponse } from '@/lib/apiResponse';
import { signToken, attachAuthCookie } from '@/lib/auth';
import { loginSchema } from '@/modules/validators';
import { generateQrDataUrl } from '@/lib/qr';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function POST(request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.parse(body);

    const identifier = parsed.identifier.trim();
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ nim: identifier }, { email: identifier.toLowerCase() }],
      },
    });

    if (!user) {
      return fail('NIM/Email atau kata sandi salah.', 401, undefined, request);
    }

    const valid = await bcrypt.compare(parsed.password, user.password);
    if (!valid) {
      return fail('NIM/Email atau kata sandi salah.', 401, undefined, request);
    }

    const token = await signToken({ userId: user.id, role: user.role, nim: user.nim });
    const memberQrDataUrl = await generateQrDataUrl(user.nim);

    const safeUser = {
      id: user.id,
      nim: user.nim,
      name: user.name,
      email: user.email,
      whatsappNumber: user.whatsappNumber,
      role: user.role,
      isBlocked: user.isBlocked,
      dailyCancelCount: user.dailyCancelCount,
      lastCancelDate: user.lastCancelDate,
      createdAt: user.createdAt,
    };

    const response = ok(
      { user: safeUser, memberQrDataUrl },
      `Selamat datang kembali, ${user.name}!`,
      200,
      undefined,
      request
    );
    return attachAuthCookie(response, token, user.role);
  } catch (err) {
    return handleRouteError(err, request);
  }
}
