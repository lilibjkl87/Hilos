import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { ROLE_COOKIE } from "@/lib/auth-cookie";

export function middleware(request: NextRequest) {
  const role = request.cookies.get(ROLE_COOKIE)?.value;
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin")) {
    if (role !== "ADMIN") {
      const url = request.nextUrl.clone();
      url.pathname = "/cuenta";
      url.searchParams.set("redirect", pathname);
      return NextResponse.redirect(url);
    }
  }

  if (
    pathname.startsWith("/proveedor") &&
    !pathname.startsWith("/proveedor/registro")
  ) {
    if (role !== "PROVIDER") {
      const url = request.nextUrl.clone();
      url.pathname = "/cuenta";
      url.searchParams.set("redirect", pathname);
      return NextResponse.redirect(url);
    }
  }

  if (pathname.startsWith("/cuenta/pedidos")) {
    if (role !== "CUSTOMER") {
      const url = request.nextUrl.clone();
      url.pathname = "/cuenta";
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/proveedor/:path*", "/cuenta/pedidos"],
};
