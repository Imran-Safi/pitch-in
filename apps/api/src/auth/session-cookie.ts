import type { CookieOptions, Request } from 'express';

export const SESSION_COOKIE = 'session';

export function sessionCookieOptions(secure: boolean): CookieOptions {
  // httpOnly keeps the token away from page scripts; sameSite=lax stops other sites sending it with form posts.
  return { httpOnly: true, sameSite: 'lax', secure, path: '/' };
}

export function readSessionToken(request: Request): string | undefined {
  const value: unknown = request.cookies?.[SESSION_COOKIE];
  return typeof value === 'string' ? value : undefined;
}
