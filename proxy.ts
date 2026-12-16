import { NextResponse, type NextRequest } from "next/server";
import { songExists } from "@/lib/songs/get-song";

// A song link that does not exist answers 404 (REQ-11 AC4). With Cache Components the song page
// streams its shell with a 200 before it reads the song, so the status is decided here, before
// rendering, as Next.js's streaming guide says. The missing song is rewritten to a path no route
// matches, which renders app/not-found.tsx with a 404.
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const code = request.nextUrl.pathname.slice("/s/".length);
  if (await songExists(code)) return NextResponse.next();
  return NextResponse.rewrite(new URL("/s/not-found/missing", request.url));
}

export const config = {
  matcher: "/s/:code",
};
