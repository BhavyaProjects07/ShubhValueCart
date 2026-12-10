import { NextResponse } from 'next/server';
i
export function middleware(request) {
  const token = request.cookies.get('svc_session')?.value;
  const path = request.nextUrl.pathname;

  // Protect Admin and Store routes from unauthenticated users
  if ((path.startsWith('/admin') || path.startsWith('/store')) && !token) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // Allow next handler
  return NextResponse.next();
}

export const config = {
  matcher: [
    // Apply middleware to specific protected routes (frontend only, APIs are protected internally)
    '/admin/:path*',
    '/store/:path*',
  ],
};