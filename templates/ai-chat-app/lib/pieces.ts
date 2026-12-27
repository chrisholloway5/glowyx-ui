import type { Piece } from "./types";

/*
 * How pieces travel: each as a line of JSON. A line is whole or not there, so a connection that breaks in the middle
 * of one leaves nothing half read.
 */

/** Writes the pieces of an answer into a stream. When nobody reads on, the answer is stopped at its source. */
export function streamOf(pieces: AsyncGenerator<Piece>, stop?: AbortController) {
  const encoder = new TextEncoder();
  const line = (piece: Piece) => encoder.encode(`${JSON.stringify(piece)}\n`);
  let isRead = true;
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { done, value } = await pieces.next();
        if (done) controller.close();
        else controller.enqueue(line(value));
      } catch (error) {
        if (stop?.signal.aborted) {
          // Whoever stopped it may still wait for its end.
          if (isRead) controller.close();
          return;
        }
        // What went wrong is for the log of the server, and no business of whoever asked.
        console.error(error);
        controller.enqueue(line({ kind: "error", why: "failed" }));
        controller.close();
      }
    },
    async cancel() {
      isRead = false;
      stop?.abort();
      await pieces.return(undefined);
    },
  });
}

/** Reads them again, each as soon as it is there. */
export async function* piecesIn(stream: ReadableStream<Uint8Array>): AsyncGenerator<Piece> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let rest = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      rest += decoder.decode(value, { stream: true });
      const lines = rest.split("\n");
      rest = lines.pop() ?? "";
      for (const line of lines) if (line.trim()) yield JSON.parse(line) as Piece;
    }
  } finally {
    // Also when somebody stops reading: the server hears of it by this.
    await reader.cancel().catch(() => {});
  }
}
