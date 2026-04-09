import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const response = NextResponse.next();
  const workspaceSlug = request.cookies.get("workspace-slug")?.value;

  if (workspaceSlug) {
    response.headers.set("x-workspace-slug", workspaceSlug);
  }

  return response;
}

export const config = {
  matcher: ["/api/:path*", "/dashboard/:path*"]
};
