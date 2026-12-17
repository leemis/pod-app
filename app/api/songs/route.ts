import { MakeRequest } from "@/lib/shared/make-request";
import { SongError } from "@/lib/shared/errors";
import { STREAM_TYPE, encodeEvent, type StreamEvent } from "@/lib/shared/stream-events";
import { makeSong, type MakeInput } from "@/lib/songs/make-song";
import { resolveVisitor } from "@/lib/songs/visitor";
import { errorEvent, refuseCrossSite, respondError } from "../_respond";

// POST /api/songs: make a song from notes and a genre.
// With Accept: application/x-ndjson (the make page) it streams one JSON line per stage, then a
// last line with { code } or { error: { code } } (REQ-7). Otherwise it answers 201 with { code }.
// When the maker leaves, the request's signal or the stream's cancel stops the make unsaved.
export const maxDuration = 300;

function streamMake(input: MakeInput, request: Request, headers: Headers): Response {
  const cancelled = new AbortController();
  const left = AbortSignal.any([request.signal, cancelled.signal]);

  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (event: StreamEvent) => {
        if (!cancelled.signal.aborted) controller.enqueue(encodeEvent(event));
      };
      void makeSong(input, { onStage: (stage) => send({ stage }), signal: left })
        .then(
          (song) => send({ code: song.code }),
          (error: unknown) => send(errorEvent(error)),
        )
        .finally(() => {
          if (!cancelled.signal.aborted) controller.close();
        });
    },
    cancel() {
      cancelled.abort();
    },
  });

  headers.set("content-type", `${STREAM_TYPE}; charset=utf-8`);
  headers.set("cache-control", "no-store");
  return new Response(body, { status: 200, headers });
}

export async function POST(request: Request): Promise<Response> {
  const refused = refuseCrossSite(request);
  if (refused) return refused;
  try {
    const body = MakeRequest.safeParse(await request.json().catch(() => undefined));
    if (!body.success) throw new SongError("bad_request");
    const visitor = resolveVisitor(request.headers.get("cookie"));
    const input = { notes: body.data.notes, genre: body.data.genre, visitorId: visitor.id };
    const headers = new Headers();
    if (visitor.setCookie) headers.set("set-cookie", visitor.setCookie);

    if ((request.headers.get("accept") ?? "").includes(STREAM_TYPE)) return streamMake(input, request, headers);

    const song = await makeSong(input, { signal: request.signal });
    return Response.json({ code: song.code }, { status: 201, headers });
  } catch (error) {
    return respondError(error);
  }
}
