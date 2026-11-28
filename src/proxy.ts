import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

/**
 * Next.js 16 renamed the middleware.ts file convention to proxy.ts
 * (see AGENTS.md / node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md).
 * This keeps the Supabase session cookie refreshed on every matched request.
 */
export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
