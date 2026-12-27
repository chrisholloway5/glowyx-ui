/** What a server may answer with in place of doing it, as to the forms of this library. */
export interface Refused {
  ok: false;
  /** Why. Without it the section says it in words of its own. */
  message?: string | undefined;
  /** The person called it off, such as at the question who is there. Then nothing is said. */
  canceled?: boolean | undefined;
}

/** What has come of it: the answer, or what is to be said, which is `null` where there is nothing to say. */
export type Heard<Answer> = { ok: true; answer: Answer } | { ok: false; note: string | null };

/**
 * Waits for the answer. A server says no by a promise that is rejected, or with `{ ok: false }`: to take that
 * for a yes would be a lie. `otherwise` is said where nobody has said why.
 */
export async function heard<Answer>(
  work: () => Promise<Answer | Refused>,
  otherwise: string,
): Promise<Heard<Answer>> {
  try {
    const answer = await work();
    if (!isRefused(answer)) return { ok: true, answer };
    return { ok: false, note: answer.message || (answer.canceled ? null : otherwise) };
  } catch (reason) {
    // The browser's own words, such as "Failed to fetch", are for developers.
    const isOurs =
      reason instanceof Error && !(reason instanceof TypeError || reason instanceof DOMException);
    return { ok: false, note: (isOurs && reason.message) || otherwise };
  }
}

export const isRefused = (answer: unknown): answer is Refused =>
  typeof answer === "object" && answer !== null && (answer as Refused).ok === false;
