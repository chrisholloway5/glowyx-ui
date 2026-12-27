interface Words {
  message?: string | undefined;
  errors?: Record<string, string> | undefined;
  retryAfter?: number | undefined;
}

export const silent = "No answer came. Check your connection and try again.";

const inWords = (seconds: number) =>
  seconds < 100 ? `${seconds} seconds` : `${Math.ceil(seconds / 60)} minutes`;

/** What a refusal says to people, of one field or of the whole. */
export function wordsOf({ retryAfter, errors, message }: Words, field = "") {
  if (retryAfter) return `That was one try too many. Try again in ${inWords(retryAfter)}.`;
  return errors?.[field] ?? message ?? silent;
}
