import { NextResponse } from "next/server";
import type { NextFetchEvent, NextRequest } from "next/server";
import { installerId, trackInstall } from "@/lib/installs";
import { REF_COOKIE, cleanRef } from "@/lib/pro";

export const config = {
  matcher: [
    "/r/:path*",
    // affiliate links: only page visits that carry ?ref= reach the proxy
    { source: "/((?!api|_next|r/).*)", has: [{ type: "query", key: "ref" }] },
  ],
};

export function proxy(request: NextRequest, event: NextFetchEvent) {
  const ref = cleanRef(request.nextUrl.searchParams.get("ref"));
  if (ref) {
    const response = NextResponse.next();
    response.cookies.set(REF_COOKIE, ref, { maxAge: 60 * 60 * 24 * 30, sameSite: "lax", path: "/" });
    return response;
  }

  const component = requestedComponent(request.nextUrl.pathname);
  const agent = request.headers.get("user-agent") ?? "";

  // the cli names itself; browsers and crawlers hit the same urls and are not installs
  if (component && agent.toLowerCase().includes("shadcn")) {
    event.waitUntil(report(component, request));
  }

  return NextResponse.next();
}

async function report(component: string, request: NextRequest) {
  await trackInstall({
    component,
    installerId: await installerId(request.headers.get("x-forwarded-for")),
  });
}

// next treats the .json as an optional suffix, so the path can arrive either way
function requestedComponent(pathname: string) {
  const name = pathname.slice("/r/".length).replace(/\.json$/, "");
  if (!name || name.includes("/") || name === "registry") return null;
  return name;
}
