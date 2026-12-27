/** What a server may answer with in place of doing it, as to the forms of this library. */
export interface Refused {
  ok: false;
  /** Why. Without it the form says it in words of its own. */
  message?: string | undefined;
  /** What is wrong with single fields, by their names. */
  errors?: Record<string, string> | undefined;
  /** The person called it off, such as at the question who is there. Then nothing is said. */
  canceled?: boolean | undefined;
}

/** What has come of it: the answer, or what is to be said, at the fields or under the form. */
export type Heard<Answer> =
  | { ok: true; answer: Answer }
  | { ok: false; fields: Record<string, string> | null; note: string | null };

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
    const { errors, message, canceled } = answer;
    return { ok: false, fields: some(errors), note: message || (canceled ? null : otherwise) };
  } catch (reason) {
    const { fields, errors } = (reason ?? {}) as Rejected;
    // The browser's own words, such as "Failed to fetch", are for developers.
    const isOurs =
      reason instanceof Error && !(reason instanceof TypeError || reason instanceof DOMException);
    return {
      ok: false,
      fields: some(fields ?? errors),
      note: (isOurs && reason.message) || otherwise,
    };
  }
}

interface Rejected {
  fields?: Record<string, string>;
  errors?: Record<string, string>;
}

const some = (fields: Record<string, string> | undefined) =>
  fields && Object.keys(fields).length > 0 ? fields : null;

const isRefused = (answer: unknown): answer is Refused =>
  typeof answer === "object" && answer !== null && (answer as Refused).ok === false;
