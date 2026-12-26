import { limits } from "./limits";
import type { Asked } from "./types";

/** The last ones for which there is room, in their order. The very last one goes along in any case. */
function lastOf<T extends { text: string }>(all: readonly T[], most: number, letters: number): T[] {
  let from = all.length;
  let sum = 0;
  while (from > 0 && all.length - from < most) {
    sum += all[from - 1]?.text.length ?? 0;
    if (sum > letters && from < all.length) break;
    from--;
  }
  return all.slice(from);
}

/** Leaves out what is furthest back, until a question is light enough for the server. */
export function fit(asked: Asked): Asked {
  // An answer of which nothing came has no words, and some assistants refuse an empty message.
  const said = asked.messages.filter(({ from, text }) => from === "you" || text.trim() !== "");
  const messages = lastOf(said, limits.messages, limits.allMessages);
  return {
    ...asked,
    // Some assistants refuse a conversation that begins with an answer.
    messages: messages[0]?.from === "assistant" ? messages.slice(1) : messages,
    files: lastOf(asked.files, limits.files, limits.allFiles),
  };
}
