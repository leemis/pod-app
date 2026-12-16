import { MakeRequest } from "@/lib/shared/make-request";
import { SongError } from "@/lib/shared/errors";
import { makeSong } from "@/lib/songs/make-song";
import { resolveVisitor } from "@/lib/songs/visitor";
import { refuseCrossSite, respondError } from "../_respond";

// POST /api/songs: make a song from notes and a genre. Answers 201 with { code }.
// The staged stream of progress arrives with STR-5.
export const maxDuration = 300;

export async function POST(request: Request): Promise<Response> {
  const refused = refuseCrossSite(request);
  if (refused) return refused;
  try {
    const body = MakeRequest.safeParse(await request.json().catch(() => undefined));
    if (!body.success) throw new SongError("bad_request");
    const visitor = resolveVisitor(request.headers.get("cookie"));
    const song = await makeSong({ notes: body.data.notes, genre: body.data.genre, visitorId: visitor.id });
    const headers = new Headers();
    if (visitor.setCookie) headers.set("set-cookie", visitor.setCookie);
    return Response.json({ code: song.code }, { status: 201, headers });
  } catch (error) {
    return respondError(error);
  }
}
