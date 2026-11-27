import { NextResponse, type NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const ADMIN_ONLY_PREFIXES = ['/staff', '/settings'];
const PUBLIC_PATHS = ['/login'];

function getJwtKey(): Uint8Array | null {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret || secret.length < 32) {
    return null;
  }
  return new TextEncoder().encode(secret);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api/v1') ||
    pathname.startsWith('/images') ||
    pathname.startsWith('/catalogo') ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next();
  }

  const accessToken = request.cookies.get('aj_access_token')?.value;
  const key = getJwtKey();

  let verifiedPayload: {
    sub: string;
    role: string;
    mcp: boolean;
  } | null = null;

  if (accessToken && key) {
    try {
      const { payload } = await jwtVerify(accessToken, key, {
        algorithms: ['HS256'],
      });
      if (
        typeof payload.sub === 'string' &&
        typeof payload.role === 'string' &&
        typeof payload.mcp === 'boolean'
      ) {
        verifiedPayload = {
          sub: payload.sub,
          role: payload.role,
          mcp: payload.mcp,
        };
      }
    } catch {
      verifiedPayload = null;
    }
  }

  if (PUBLIC_PATHS.includes(pathname)) {
    if (verifiedPayload) {
      const home = verifiedPayload.role === 'SELLER' ? '/pos' : '/inventory';
      const target = verifiedPayload.mcp ? '/change-password' : home;
      return NextResponse.redirect(new URL(target, request.url));
    }
    return NextResponse.next();
  }

  if (!verifiedPayload) {
    const loginUrl = new URL('/login', request.url);
    if (pathname !== '/') {
      loginUrl.searchParams.set('redirect_to', pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  if (verifiedPayload.mcp && pathname !== '/change-password') {
    return NextResponse.redirect(new URL('/change-password', request.url));
  }

  const defaultHome =
    verifiedPayload.role === 'SELLER' ? '/pos' : '/inventory';

  if (pathname === '/') {
    return NextResponse.redirect(new URL(defaultHome, request.url));
  }

  if (!verifiedPayload.mcp && pathname === '/change-password') {
    return NextResponse.redirect(new URL(defaultHome, request.url));
  }

  if (
    verifiedPayload.role !== 'ADMIN' &&
    ADMIN_ONLY_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  ) {
    return NextResponse.redirect(new URL(defaultHome, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
