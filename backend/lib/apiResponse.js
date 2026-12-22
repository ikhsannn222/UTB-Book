import { NextResponse } from 'next/server';

const ALLOWED_ORIGIN = process.env.FRONTEND_URL || 'http://localhost:5173';

export function withCorsHeaders(response, request) {
  const reqOrigin = request?.headers?.get?.('origin');
  const origin =
    reqOrigin &&
    (reqOrigin === ALLOWED_ORIGIN ||
      reqOrigin === 'http://localhost:3000' ||
      reqOrigin === 'http://127.0.0.1:5173' ||
      reqOrigin === 'http://127.0.0.1:3000')
      ? reqOrigin
      : ALLOWED_ORIGIN;

  response.headers.set('Access-Control-Allow-Origin', origin);
  response.headers.set('Access-Control-Allow-Credentials', 'true');
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  response.headers.set(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Requested-With, x-cron-secret, x-utb-portal'
  );
  return response;
}

export function ok(data = null, message = 'Berhasil', status = 200, meta = undefined, request = null) {
  const body = { success: true, message, data };
  if (meta !== undefined) body.meta = meta;
  return withCorsHeaders(NextResponse.json(body, { status }), request);
}

export function fail(message = 'Terjadi kesalahan', status = 400, errors = undefined, request = null) {
  const body = { success: false, message };
  if (errors !== undefined) body.errors = errors;
  return withCorsHeaders(NextResponse.json(body, { status }), request);
}

export function handleRouteError(err, request = null) {
  if (err?.name === 'ZodError') {
    const fieldErrors = {};
    for (const issue of err.issues) {
      const key = issue.path.join('.') || 'general';
      fieldErrors[key] = issue.message;
    }
    return fail(
      err.issues?.[0]?.message || 'Data yang dikirim tidak valid.',
      422,
      fieldErrors,
      request
    );
  }

  if (err?.statusCode) {
    return fail(err.message, err.statusCode, err.errors, request);
  }

  if (err?.code === 'P2002') {
    const target = Array.isArray(err.meta?.target)
      ? err.meta.target.join(', ')
      : err.meta?.target || 'field unik';
    return fail(`Data duplikat ditemukan pada ${target}.`, 409, undefined, request);
  }

  if (err?.code === 'P2025') {
    return fail('Data tidak ditemukan.', 404, undefined, request);
  }

  console.error('[API ERROR]', err);
  return fail(
    process.env.NODE_ENV === 'development'
      ? err?.message || 'Internal Server Error'
      : 'Terjadi kesalahan pada server.',
    500,
    undefined,
    request
  );
}

export class AppError extends Error {
  constructor(message, statusCode = 400, errors = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

export function optionsResponse(request) {
  return withCorsHeaders(new NextResponse(null, { status: 204 }), request);
}
