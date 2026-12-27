import type { ErrorDetailsLabels } from "../components/ui/error-details.js";

/*
 * What went wrong as plain text, without what is private. It needs no React, so a server can write the
 * same report into its log.
 */

/** The words of a report. */
export type ErrorReportLabels = Pick<
  ErrorDetailsLabels,
  "code" | "time" | "message" | "trace" | "cause" | "unreadable"
>;

export const reportWords: ErrorReportLabels = {
  code: "Error number",
  time: "Time",
  message: "Message",
  trace: "Trace",
  cause: "Caused by",
  unreadable: "An error that can't be written as text.",
};

/** A text of a trace this long has said all it has to say. It also keeps the searches short. */
const LONGEST = 20_000;
/** How far the chain of causes is followed. */
const CAUSES = 5;
const HIDDEN = "[hidden]";

/**
 * A name with its value: `name=value`, `name: value`, `"name": "value"`, and the same inside a text of
 * JSON. A value in quotes may hold anything, and a text that was cut has no second quote.
 */
const named = (name: string, sign: string, bare: string) =>
  new RegExp(
    String.raw`(?<![\w-])(${name})(\\*["']?[ \t]*${sign}(?![=>:])[ \t]*)(?:"(?:\\.|[^"\\])*"?|'(?:\\.|[^'\\])*'?|(\\+["']).*?(?:\3|$)|${bare})`,
    "gim",
  );
const WORD = String.raw`[^\s&"'<>()#,;{}]+`;

/** What isn't for others: mail addresses, tokens, passwords and long numbers. */
const secrets: readonly [RegExp, string][] = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g, HIDDEN],
  // The password in the address of a page or a database.
  [/(\/\/[^\s/:@]*:)[^\s/@]+@/g, `$1${HIDDEN}@`],
  [
    /(?<![\p{L}\p{N}._%+-])[\p{L}\p{N}._%+-]+(?:@|%40)[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.\p{L}{2,}/gu,
    HIDDEN,
  ],
  [/\b([Bb]earer|BEARER|[Bb]asic|BASIC)\s+(?=\S[\w.~+/-]*[\dA-Z=])[\w.~+/=-]{8,}/g, `$1 ${HIDDEN}`],
  // Headers whose whole line is private.
  [named("(?:proxy-)?authorization|(?:set-)?cookie", "[:=]", ".+"), `$1$2${HIDDEN}`],
  [
    named(
      // "Unexpected token: punc" is a parser's, and says what is wrong.
      String.raw`(?<!unexpected )[\w-]*(?:token|secret|passw(?:or)?d|passphrase|(?:api|access|private)[_-]?key)|pwd`,
      "[:=]",
      WORD,
    ),
    `$1$2${HIDDEN}`,
  ],
  // These are ordinary words too, but not in an address.
  [
    named(String.raw`code|(?:[\w-]*[_-])?(?:session(?:_?id)?|sid|signature|sig|key)`, "=", WORD),
    `$1$2${HIDDEN}`,
  ],
  // A JSON Web Token.
  [/(?<![\w-])eyJ[\w-]+(?:\.[\w-]*){0,2}/g, HIDDEN],
  [/\b(?:[spr]k_(?:live|test)_|gh[pousr]_|github_pat_|glpat-|xox[abpr]-)[\w-]{8,}/g, HIDDEN],
  [/\bA(?:KI|SI)A[A-Z\d]{12,}/g, HIDDEN],
  // Anything long that is made of letters and digits.
  [/(?<![\w-])(?=[A-Za-z_-]*\d)(?=[\d_-]*[A-Za-z])[\w-]{32,}/g, HIDDEN],
  // Card, account and phone numbers: eight digits or more, but no date.
  [/(?<![\d-])(?!\d{4}-\d\d-\d\d(?!\d))\+?\d(?:[ -]?\d){7,}/g, HIDDEN],
  [/\+?\d{0,3}[ -]?\(\d{2,5}\)[ -]?\d{3,}(?:[ -]\d{2,})*/g, HIDDEN],
];

/** Covers mail addresses, tokens, passwords and long numbers. What `hide` does by default. */
export function hideSecrets(text: string): string {
  let clean = text;
  for (const [pattern, by] of secrets) clean = clean.replace(pattern, by);
  return clean;
}

export interface ErrorReportOptions {
  /** What was thrown, which needn't be an Error. */
  error?: unknown | undefined;
  /** The number to name. */
  code?: string | undefined;
  /** When it happened. */
  at?: string | number | Date | undefined;
  /** More that helps, such as the page and the version. */
  facts?: readonly { label: string; value: string }[] | undefined;
  /** Leaves out what is private, from all but the number and the time. Default `hideSecrets`. */
  hide?: ((text: string) => string) | undefined;
  /** The language of the time. */
  locale?: Intl.LocalesArgument | undefined;
  /** The zone of the time, such as "UTC". Default: the reader's. */
  timeZone?: string | undefined;
  /** The words of the report. */
  labels?: Partial<ErrorReportLabels> | undefined;
}

/** Whatever was thrown may fail when it is read, so each look is on its own. */
function read(value: unknown, key: string): unknown {
  try {
    return (value as Record<string, unknown>)[key];
  } catch {
    return undefined;
  }
}

/** The words of whatever was thrown. */
export function textOf(value: unknown, unreadable: string): string {
  try {
    if (value !== null && typeof value === "object") {
      const message = read(value, "message");
      if (typeof message === "string") return message;
      return JSON.stringify(value) ?? unreadable;
    }
    return String(value);
  } catch {
    return unreadable;
  }
}

/** One error in lines: its name and message, and its trace. */
function describe(
  value: unknown,
  labels: ErrorReportLabels,
  head: string,
  hide: (text: string) => string,
): string[] {
  const object = value !== null && typeof value === "object";
  const name = object ? read(value, "name") : undefined;
  const stack = object ? read(value, "stack") : undefined;
  const text = textOf(value, labels.unreadable).slice(0, LONGEST);
  const message = typeof name === "string" && name ? `${name}: ${text}` : text;
  const lines = [`${head}: ${hide(message)}`];
  if (typeof stack === "string" && stack) {
    // Some browsers begin the trace with the message, and it is there already.
    const rest = stack.startsWith(message) ? stack.slice(message.length).replace(/^\n/, "") : stack;
    if (rest) lines.push(`${labels.trace}:`, hide(rest.slice(0, LONGEST)));
  }
  return lines;
}

const clocks = new Map<string, Intl.DateTimeFormat>();

function timeOf(at: string | number | Date, locale?: Intl.LocalesArgument, timeZone?: string) {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return String(at);
  const key = `${String(locale)} ${timeZone}`;
  let clock = clocks.get(key);
  if (!clock) {
    clock = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "long", timeZone });
    clocks.set(key, clock);
  }
  return clock.format(date);
}

/** The report as plain text, to copy or to send. It needs no React. */
export function errorReport({
  error,
  code,
  at,
  facts = [],
  hide = hideSecrets,
  locale,
  timeZone,
  labels: own,
}: ErrorReportOptions): string {
  const labels = { ...reportWords, ...own };
  const lines: string[] = [];
  if (code) lines.push(`${labels.code}: ${code}`);
  if (at !== undefined) lines.push(`${labels.time}: ${timeOf(at, locale, timeZone)}`);
  for (const { label, value } of facts) {
    // With its label, which may say that it is a password.
    lines.push(hide(`${label}: ${String(value).slice(0, LONGEST)}`));
  }
  const seen = new Set<unknown>();
  let next: unknown = error;
  for (let depth = 0; next !== undefined && depth <= CAUSES; depth += 1) {
    if (seen.has(next)) break;
    seen.add(next);
    lines.push(...describe(next, labels, depth ? labels.cause : labels.message, hide));
    next = next !== null && typeof next === "object" ? read(next, "cause") : undefined;
  }
  return lines.join("\n");
}
