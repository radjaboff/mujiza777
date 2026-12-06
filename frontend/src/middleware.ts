import { NextRequest, NextResponse } from 'next/server';
import createMiddleware from 'next-intl/middleware';
import { locales, defaultLocale } from './i18n';

const intlMiddleware = createMiddleware({
  locales,
  defaultLocale,
  localePrefix: 'always',
});

const BYPASS_PREFIXES = ['/api', '/_next', '/_vercel', '/uploads'];

function isStaticOrSystemPath(pathname: string): boolean {
  if (BYPASS_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return true;
  }
  return /\.[^/]+$/.test(pathname);
}

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isStaticOrSystemPath(pathname)) {
    return NextResponse.next();
  }

  const host = (request.headers.get('host') || '').split(':')[0].toLowerCase();

  // 1. Admin subdomeni: admin.mujiza777.uz -> /admin/*
  if (host.startsWith('admin.')) {
    if (pathname === '/') {
      return NextResponse.rewrite(new URL('/admin', request.url));
    }
    if (pathname === '/login') {
      return NextResponse.rewrite(new URL('/admin/login', request.url));
    }
    if (!pathname.startsWith('/admin')) {
      return NextResponse.rewrite(new URL(`/admin${pathname}`, request.url));
    }
    return NextResponse.next();
  }

  // 2. Kassa subdomeni: kassa.mujiza777.uz -> /kassa/*
  if (host.startsWith('kassa.')) {
    if (pathname === '/') {
      return NextResponse.rewrite(new URL('/kassa', request.url));
    }
    if (pathname === '/login') {
      return NextResponse.rewrite(new URL('/kassa/login', request.url));
    }
    if (!pathname.startsWith('/kassa')) {
      return NextResponse.redirect(new URL('/kassa', request.url));
    }
    return NextResponse.next();
  }

  // 3. Monitor subdomeni: monitor.mujiza777.uz -> /monitor/*
  if (host.startsWith('monitor.')) {
    if (pathname === '/') {
      return NextResponse.rewrite(new URL('/monitor', request.url));
    }
    if (pathname === '/login') {
      return NextResponse.rewrite(new URL('/monitor/login', request.url));
    }
    if (!pathname.startsWith('/monitor')) {
      return NextResponse.redirect(new URL('/monitor', request.url));
    }
    return NextResponse.next();
  }

  // Mahalliy test (localhost) yoki asosiy domen uchun ichki panel yo'llari i18n'ga kirmaydi
  if (
    pathname.startsWith('/admin') ||
    pathname.startsWith('/kassa') ||
    pathname.startsWith('/monitor') ||
    pathname.startsWith('/kiosk')
  ) {
    return NextResponse.next();
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|uploads|.*\\..*).*)'],
};
