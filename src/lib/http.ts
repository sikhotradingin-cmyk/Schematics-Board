/**
 * Route handler helpers.
 *
 * Every API route returns the same envelope and never leaks internal detail.
 * Unknown failures are logged server-side and reported as `INTERNAL_ERROR`.
 */

import { NextResponse } from 'next/server';
import type { ApiErrorCode, ApiResponse } from '@/types';

const NO_STORE = {
  'Cache-Control': 'no-store, max-age=0',
  'Content-Type': 'application/json; charset=utf-8'
} as const;

/** Standard success response. */
export function ok<T>(data: T, status = 200): NextResponse<ApiResponse<T>> {
  return NextResponse.json(
    { ok: true, data },
    { status, headers: NO_STORE }
  );
}

/**
 * Standard failure response. `message` is customer-safe copy; never pass a
 * raw exception message here.
 */
export function fail(
  code: ApiErrorCode,
  message: string,
  status = 400
): NextResponse<ApiResponse<never>> {
  return NextResponse.json(
    { ok: false, error: { code, message } },
    { status, headers: NO_STORE }
  );
}

/** Maps an unexpected error to a logged internal failure. */
export function internalError(scope: string, error: unknown): NextResponse<ApiResponse<never>> {
  const detail = error instanceof Error ? error.message : String(error);
  console.error(`[${scope}] ${detail}`);
  return fail(
    'INTERNAL_ERROR',
    'Something went wrong on our side. Please try again shortly.',
    500
  );
}

/** Rejects requests whose body is not valid JSON. */
export async function readJson(request: Request): Promise<
  { ok: true; value: unknown } | { ok: false }
> {
  try {
    const value: unknown = await request.json();
    return { ok: true, value };
  } catch {
    return { ok: false };
  }
}

/**
 * Best-effort client IP. Platform proxies set these headers; the value is only
 * used for rate limiting and is hashed before storage.
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0];
    if (first && first.trim()) return first.trim();
  }
  const realIp = request.headers.get('x-real-ip');
  if (realIp && realIp.trim()) return realIp.trim();
  return 'unknown';
}

/** Reads a bearer token or a plain header value for webhook signatures. */
export function getHeader(request: Request, name: string): string {
  return request.headers.get(name) ?? '';
}
