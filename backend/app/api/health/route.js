import prisma from '@/lib/prisma';
import { ok, handleRouteError, optionsResponse } from '@/lib/apiResponse';

export async function OPTIONS(request) {
  return optionsResponse(request);
}

export async function GET(request) {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return ok(
      { status: 'healthy', database: 'connected', timestamp: new Date().toISOString() },
      'UTB-Book Backend API beroperasi normal.',
      200,
      undefined,
      request
    );
  } catch (err) {
    return handleRouteError(err, request);
  }
}
