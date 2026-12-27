import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "ceres_session";
const PROTECTED_PAGES = ["/validades", "/codigos"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE_NAME)?.value);

  const isProtected = PROTECTED_PAGES.some((route) =>
    pathname.startsWith(route),
  );

  if (isProtected && !hasSession) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname === "/login" && hasSession) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/validades/:path*", "/codigos/:path*", "/login"],
};
