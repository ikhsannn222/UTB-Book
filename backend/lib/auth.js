import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import prisma from './prisma';

// Pisahkan cookie Staff & Mahasiswa agar bisa login bersamaan di localhost:3000 dan localhost:5173
export const STAFF_COOKIE_NAME = 'utb_staff_token';
export const STUDENT_COOKIE_NAME = 'utb_student_token';
export const LEGACY_COOKIE_NAME = 'utb_token';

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

export function detectPortalScope(request) {
  const portalHeader = (request?.headers?.get?.('x-utb-portal') || '').toLowerCase();
  if (portalHeader === 'staff' || portalHeader === 'student') {
    return portalHeader;
  }

  const origin = request?.headers?.get?.('origin') || '';
  const referer = request?.headers?.get?.('referer') || '';
  const source = origin || referer;

  if (source.includes(':5173')) return 'student';
  if (source.includes(':3000')) return 'staff';
  return 'auto';
}

async function readCookieValue(request, name) {
  const reqVal = request?.cookies?.get?.(name)?.value;
  if (reqVal) return reqVal;

  try {
    const cookieStore = await cookies();
    return cookieStore.get(name)?.value || null;
  } catch {
    return null;
  }
}

export async function getTokenFromRequest(request) {
  const authHeader = request?.headers?.get?.('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }

  const scope = detectPortalScope(request);

  if (scope === 'staff') {
    const staffToken = await readCookieValue(request, STAFF_COOKIE_NAME);
    if (staffToken) return staffToken;
    // Fallback legacy cookie hanya jika belum migrasi cookie
    return readCookieValue(request, LEGACY_COOKIE_NAME);
  }

  if (scope === 'student') {
    const studentToken = await readCookieValue(request, STUDENT_COOKIE_NAME);
    if (studentToken) return studentToken;
    return readCookieValue(request, LEGACY_COOKIE_NAME);
  }

  // Mode auto (misal script CLI / API client tanpa Origin/header portal)
  const staff = await readCookieValue(request, STAFF_COOKIE_NAME);
  if (staff) return staff;
  const student = await readCookieValue(request, STUDENT_COOKIE_NAME);
  if (student) return student;
  return readCookieValue(request, LEGACY_COOKIE_NAME);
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

export function attachAuthCookie(response, token, role = 'mahasiswa') {
  const cookieName = ['admin', 'petugas'].includes(role)
    ? STAFF_COOKIE_NAME
    : STUDENT_COOKIE_NAME;

  response.cookies.set(cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 hari
  });
  return response;
}

export function clearAuthCookie(response, scope = 'all') {
  const opts = {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  };

  if (scope === 'staff') {
    response.cookies.set(STAFF_COOKIE_NAME, '', opts);
  } else if (scope === 'student') {
    response.cookies.set(STUDENT_COOKIE_NAME, '', opts);
  } else {
    response.cookies.set(STAFF_COOKIE_NAME, '', opts);
    response.cookies.set(STUDENT_COOKIE_NAME, '', opts);
  }
  response.cookies.set(LEGACY_COOKIE_NAME, '', opts);
  return response;
}
