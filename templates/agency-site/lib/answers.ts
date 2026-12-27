/*
 * What the pages take from the answers of a server. Whatever comes, only words are read from it, and nothing that says
 * no may ever look like a yes.
 */

export interface Reply {
  href?: string;
  errors?: Record<string, string>;
  message?: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** What stands in an answer. It may have no JSON, or something else in it. */
export async function replyOf(answer: Response): Promise<Reply> {
  const body: unknown = await answer.json().catch(() => undefined);
  if (!isRecord(body)) return {};
  const { href, errors, message } = body;
  const own = Object.entries(isRecord(errors) ? errors : {}).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string" && entry[1] !== "",
  );
  return {
    ...(typeof href === "string" && href && { href }),
    ...(own.length > 0 && { errors: Object.fromEntries(own) }),
    ...(typeof message === "string" && message && { message }),
  };
}

/** A no with its reasons. Without any the forms would take it for a yes, so then `mute` is said. */
export const refusalOf = ({ errors, message }: Reply, mute: string) => ({
  ...(errors && { errors }),
  ...((message || !errors) && { message: message ?? mute }),
});

const MOMENT = /^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/;

/** The free times in an answer. One without its zone would be another hour for everybody. */
export function timesIn(body: unknown): string[] {
  const isTime = (one: unknown) =>
    typeof one === "string" && MOMENT.test(one) && !Number.isNaN(Date.parse(one));
  if (!Array.isArray(body) || !body.every(isTime))
    throw new Error("The server answers with something else than a list of moments");
  return body;
}
