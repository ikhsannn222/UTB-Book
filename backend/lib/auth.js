import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import prisma from './prisma';

export const AUTH_COOKIE_NAME = 'utb_token';

function getSecretKey() {
  const secret =
    process.env.JWT_SECRET ||
    'utb-book-super-secret-jwt-key-2026-universitas-teknologi-bandung';
  return new TextEncoder().encode(secret);
}

export async function signToken(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(process.env.JWT_EXPIRES_IN || '7d')
    .sign(getSecretKey());
}

export async function verifyToken(token) {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload;
  } catch {
    return null;
  }
}

export async function getTokenFromRequest(request) {
  const authHeader = request?.headers?.get?.('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }

  const reqCookie = request?.cookies?.get?.(AUTH_COOKIE_NAME)?.value;
  if (reqCookie) return reqCookie;

  try {
    const cookieStore = await cookies();
    return cookieStore.get(AUTH_COOKIE_NAME)?.value || null;
  } catch {
    return null;
  }
}

export async function getAuthUser(request) {
  const token = await getTokenFromRequest(request);
  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload?.userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: Number(payload.userId) },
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
    },
  });

  return user;
}

export async function requireAuth(request, allowedRoles = []) {
  const user = await getAuthUser(request);
  if (!user) {
    return {
      error: {
        status: 401,
        message: 'Silakan login terlebih dahulu untuk mengakses layanan ini.',
      },
      user: null,
    };
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return {
      error: {
        status: 403,
        message: 'Anda tidak memiliki izin untuk mengakses fitur ini.',
      },
      user: null,
    };
  }

  return { error: null, user };
}

export function attachAuthCookie(response, token) {
  response.cookies.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 hari
  });
  return response;
}

export function clearAuthCookie(response) {
  response.cookies.set(AUTH_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return response;
}
