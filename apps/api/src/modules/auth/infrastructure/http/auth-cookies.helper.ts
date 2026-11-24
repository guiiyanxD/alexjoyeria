import { Response } from 'express';
import { AuthTokenBundle } from '../../application/ports/in/auth.use-cases.port';
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from './jwt-auth.guard';

const ACCESS_MAX_AGE_MS = 15 * 60 * 1000;
const REFRESH_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function setAuthSessionCookies(
  res: Response,
  bundle: AuthTokenBundle,
  secureCookies: boolean,
): void {
  res.cookie(ACCESS_TOKEN_COOKIE, bundle.accessToken, {
    httpOnly: true,
    secure: secureCookies,
    sameSite: 'lax',
    path: '/',
    maxAge: ACCESS_MAX_AGE_MS,
  });

  res.cookie(REFRESH_TOKEN_COOKIE, bundle.refreshToken, {
    httpOnly: true,
    secure: secureCookies,
    sameSite: 'strict',
    path: '/api/v1/auth',
    maxAge: REFRESH_MAX_AGE_MS,
  });
}

export function clearAuthSessionCookies(
  res: Response,
  secureCookies: boolean,
): void {
  res.clearCookie(ACCESS_TOKEN_COOKIE, {
    httpOnly: true,
    secure: secureCookies,
    sameSite: 'lax',
    path: '/',
  });

  res.clearCookie(REFRESH_TOKEN_COOKIE, {
    httpOnly: true,
    secure: secureCookies,
    sameSite: 'strict',
    path: '/api/v1/auth',
  });
}
