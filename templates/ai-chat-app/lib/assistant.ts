import { pretend } from "./pretend";
import type { Asked, Piece } from "./types";

/**
 * THE ONE PLACE to put your assistant in. It gets a question with the conversation before it, and gives the answer
 * piece by piece, as it comes. This runs on your server alone (app/api/chat/route.ts calls it), so a key that you read
 * from `process.env` here never reaches a browser. Never give its name `NEXT_PUBLIC_` at its beginning.
 *
 * `signal` says that nobody waits for the answer any more: somebody has pressed Stop, or has gone. Hand it on, or your
 * provider writes on, at your cost.
 *
 * With a provider that streams, it may look like this. What its lines hold is theirs to say:
 *
 *   const response = await fetch("https://provider.example/v1/answers", {
 *     method: "POST",
 *     headers: { authorization: `Bearer ${process.env.ASSISTANT_KEY}`, "content-type": "application/json" },
 *     body: JSON.stringify({ model: "their-name-for-it", stream: true, messages: asked.messages }),
 *     signal,
 *   });
 *   if (response.status === 429) return yield { kind: "error", why: "limit", wait: 30 };
 *   if (!response.ok || !response.body) return yield { kind: "error", why: "failed" };
 *   for await (const words of wordsIn(response.body)) yield { kind: "text", text: words };
 *   yield { kind: "end", why: "done" };
 *
 * The pieces that there are, and what of `asked` you may need, stand in lib/types.ts.
 */
export async function* assistant(asked: Asked, signal: AbortSignal): AsyncGenerator<Piece> {
  yield* pretend(asked, signal);
}
