/** Why a server didn't do it. Without a `message` the page says it in words of its own. */
export class Refusal extends Error {
  /** What is wrong with single settings, by name. */
  readonly fields: Readonly<Record<string, string>>;
  /** Whether the server said no. Otherwise no answer came, and nobody knows what it has done. */
  readonly isAnswer: boolean;
  /** The person called it off, such as at the question who is there. */
  readonly isCalledOff: boolean;
  /** Too many tries: it works again later. */
  readonly isTooEarly: boolean;

  constructor(answer: Answer, isAnswer: boolean) {
    super(typeof answer.message === "string" ? answer.message : "");
    this.fields = answer.errors ?? answer.fields ?? {};
    this.isAnswer = isAnswer;
    this.isCalledOff = answer.canceled === true;
    this.isTooEarly = answer.retryAfter !== undefined;
  }
}

interface Answer {
  ok?: unknown;
  message?: string;
  errors?: Record<string, string>;
  fields?: Record<string, string>;
  retryAfter?: number;
  canceled?: boolean;
}

/**
 * Waits for the answer, and throws a Refusal when it is no. A server says no by a promise that is rejected,
 * or as to the forms of this library, with `{ ok: false }`: to take that for a yes would be a lie.
 */
export async function heard(work: () => unknown): Promise<void> {
  let answer: unknown;
  try {
    answer = await work();
  } catch (reason) {
    // The browser's own words, such as "Failed to fetch", are for developers.
    const isOurs = !(reason instanceof TypeError || reason instanceof DOMException);
    throw new Refusal(isOurs && reason ? (reason as Answer) : {}, false);
  }
  if (typeof answer !== "object" || answer === null) return;
  if ((answer as Answer).ok === false) throw new Refusal(answer as Answer, true);
}
