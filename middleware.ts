import { NextResponse, type NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname === '/maintenance') {
    return NextResponse.next();
  }

  return NextResponse.redirect(new URL('/maintenance', request.url), 303);
}

export const config = {
  matcher: ['/((?!_next/|favicon\\.ico$|og-image\\.jpg$).*)'],
};
