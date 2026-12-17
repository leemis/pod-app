import { checkHealth } from "@/lib/songs/health";
import { respondError } from "../_respond";

// The worked example: route → lib/songs/health.ts → lib/db/songs.ts.
export async function GET(): Promise<Response> {
  try {
    return Response.json(await checkHealth());
  } catch (error) {
    return respondError(error);
  }
}
