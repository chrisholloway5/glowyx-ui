import { assistant } from "../../../lib/assistant";
import { limits } from "../../../lib/limits";
import { streamOf } from "../../../lib/pieces";
import { readAsked } from "../../../lib/read-asked";

/** The longest that an answer may take, in seconds, on hosts that ask for it. */
export const maxDuration = 300;

const refuse = (status: number, says: string) => Response.json({ says }, { status });

/**
 * Takes a question and streams the answer. Anybody who can reach this address can ask at your cost: before the app is
 * public, look here whether somebody is signed in, and count how much each asks.
 */
export async function POST(request: Request) {
  const text = await request.text();
  if (text.length > limits.body) return refuse(413, "This is too much at once.");
  let asked: ReturnType<typeof readAsked> = null;
  try {
    asked = readAsked(JSON.parse(text));
  } catch {
    // No JSON, so no question.
  }
  if (!asked) return refuse(400, "This is no question that can be answered.");

  const stop = new AbortController();
  request.signal.addEventListener("abort", () => stop.abort(), { once: true });
  return new Response(streamOf(assistant(asked, stop.signal), stop), {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      // Nothing on the way may keep it, collect it or press it into larger pieces.
      "cache-control": "no-store, no-transform",
      "x-accel-buffering": "no",
    },
  });
}
