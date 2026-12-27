import { addressOf } from "@/content/site";
import { piecesIn } from "./pieces";
import type { Asked, Piece } from "./types";

/** Asks the server, and gives the answer piece by piece. It throws when there is no way to the server. */
export async function* ask(asked: Asked, signal: AbortSignal): AsyncGenerator<Piece> {
  // A site of plain files has no server to ask, so the stand-in runs in the page there.
  if (process.env.NEXT_PUBLIC_WITHOUT_SERVER) {
    const [{ pretend }, { streamOf }] = await Promise.all([
      import("./pretend"),
      import("./pieces"),
    ]);
    const stop = new AbortController();
    signal.addEventListener("abort", () => stop.abort(), { once: true });
    if (signal.aborted) stop.abort();
    yield* piecesIn(streamOf(pretend(asked, stop.signal), stop));
    return;
  }
  const response = await fetch(addressOf("/api/chat"), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(asked),
    signal,
  });
  if (response.ok && response.body) {
    yield* piecesIn(response.body);
    return;
  }
  const wait = Number(response.headers.get("retry-after")) || undefined;
  if (response.status === 429) yield { kind: "error", why: "limit", wait: wait ?? 30 };
  else {
    const text = (await response.text().catch(() => "")).slice(0, 500);
    yield {
      kind: "error",
      why: "failed",
      says: [`${response.status} ${response.statusText}`.trim(), text].filter(Boolean).join("\n"),
    };
  }
}
