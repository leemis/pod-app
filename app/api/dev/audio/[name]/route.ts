import { getLocalAudio } from "@/lib/songs/get-song";
import { respondError } from "../../../_respond";

// GET /api/dev/audio/<name>: an MP3 from the local audio store (.tmp/audio/), for development and
// tests. 404 unless the audio store is local. Answers byte ranges so the player can seek.

type Context = { params: Promise<{ name: string }> };

const RANGE = /^bytes=(\d*)-(\d*)$/;

/** The requested byte range [start, end], or null for the whole file or a range that cannot be met. */
function byteRange(header: string | null, size: number): { start: number; end: number } | "unsatisfiable" | null {
  const match = header ? RANGE.exec(header.trim()) : null;
  if (!match || (match[1] === "" && match[2] === "")) return null;
  let start: number;
  let end: number;
  if (match[1] === "") {
    // "bytes=-N": the last N bytes.
    start = Math.max(0, size - Number(match[2]));
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] === "" ? size - 1 : Math.min(Number(match[2]), size - 1);
  }
  if (start >= size || start > end) return "unsatisfiable";
  return { start, end };
}

export async function GET(request: Request, { params }: Context): Promise<Response> {
  try {
    const audio = await getLocalAudio((await params).name);
    const headers = new Headers({ "content-type": "audio/mpeg", "accept-ranges": "bytes", "cache-control": "no-store" });
    const range = byteRange(request.headers.get("range"), audio.length);
    if (range === "unsatisfiable") {
      headers.set("content-range", `bytes */${audio.length}`);
      return new Response(null, { status: 416, headers });
    }
    if (range) {
      headers.set("content-range", `bytes ${range.start}-${range.end}/${audio.length}`);
      headers.set("content-length", String(range.end - range.start + 1));
      return new Response(Buffer.from(audio.subarray(range.start, range.end + 1)), { status: 206, headers });
    }
    headers.set("content-length", String(audio.length));
    return new Response(Buffer.from(audio), { status: 200, headers });
  } catch (error) {
    return respondError(error);
  }
}
